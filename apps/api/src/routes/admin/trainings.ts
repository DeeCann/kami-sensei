import { Router } from "express";
import {
  Prisma,
  TrainingFormat,
  TrainingStatus,
  UserRole,
  VideoSourceType,
} from "@prisma/client";
import { z } from "zod";
import { requireRole } from "../../lib/auth.js";
import { prisma } from "../../lib/prisma.js";
import { slugify } from "../../lib/slug.js";

export const adminTrainingsRouter = Router();

adminTrainingsRouter.use(requireRole(UserRole.ADMIN, UserRole.EDITOR));

const createTrainingSchema = z.object({
  categoryId: z.string().min(1, "Wybierz kategorię szkolenia"),
  title: z.string().trim().min(2, "Tytuł szkolenia musi mieć min. 2 znaki").max(180),
  slug: z.string().trim().max(120).optional(),
  shortDescription: z.string().trim().max(500).optional().nullable(),
  description: z.string().trim().max(10000).optional().nullable(),
  coverImage: z.string().trim().max(1000).optional().nullable(),
  pricePln: z.coerce.number().int().min(0).default(0),
  format: z.nativeEnum(TrainingFormat).default(TrainingFormat.VIDEO),
  status: z.nativeEnum(TrainingStatus).default(TrainingStatus.DRAFT),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

const updateTrainingSchema = createTrainingSchema.partial();

const episodeSchema = z.object({
  title: z.string().trim().min(2, "Podaj tytuł odcinka").max(200),
  description: z.string().trim().max(5000).optional().nullable(),
  durationSeconds: z.coerce.number().int().min(0).default(0),
  sourceType: z.nativeEnum(VideoSourceType).default(VideoSourceType.EMBED),
  videoUrl: z.string().trim().min(1, "Podaj link do wideo lub wgraj plik").max(2000),
  sortOrder: z.coerce.number().int().min(1).optional(),
  isFreePreview: z.boolean().default(false),
  published: z.boolean().default(true),
});

const updateEpisodeSchema = episodeSchema.partial();

const materialSchema = z.object({
  title: z.string().trim().min(2, "Podaj tytuł materiału PDF").max(200),
  description: z.string().trim().max(3000).optional().nullable(),
  fileUrl: z.string().trim().min(1, "Wgraj plik PDF lub podaj adres URL").max(2000),
  fileName: z.string().trim().max(300).optional().nullable(),
  fileSizeBytes: z.coerce.number().int().min(0).optional().nullable(),
  sortOrder: z.coerce.number().int().min(1).optional(),
});

const updateMaterialSchema = materialSchema.partial();

const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

// List all online trainings (filterable by categoryId, status, search)
adminTrainingsRouter.get("/", async (req, res, next) => {
  try {
    const categoryId = typeof req.query.categoryId === "string" && req.query.categoryId ? req.query.categoryId : undefined;
    const status = typeof req.query.status === "string" && req.query.status ? (req.query.status as TrainingStatus) : undefined;
    const search = typeof req.query.search === "string" && req.query.search.trim() ? req.query.search.trim() : undefined;

    const trainings = await prisma.onlineTraining.findMany({
      where: {
        categoryId,
        status,
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { shortDescription: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
        episodes: { select: { durationSeconds: true } },
        _count: {
          select: { episodes: true, materials: true, enrollments: true },
        },
      },
    });

    const data = trainings.map(({ episodes, ...rest }) => ({
      ...rest,
      totalDurationSeconds: episodes.reduce((acc, ep) => acc + ep.durationSeconds, 0),
    }));

    res.json({ data });
  } catch (error) {
    next(error);
  }
});

// Get single online training with all episodes & PDF materials
adminTrainingsRouter.get("/:id", async (req, res, next) => {
  try {
    const training = await prisma.onlineTraining.findUnique({
      where: { id: req.params.id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        episodes: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
        materials: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
        _count: { select: { enrollments: true } },
      },
    });

    if (!training) {
      res.status(404).json({ error: "Nie znaleziono szkolenia" });
      return;
    }

    res.json({ data: training });
  } catch (error) {
    next(error);
  }
});

// Create online training
adminTrainingsRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createTrainingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji" });
      return;
    }

    const category = await prisma.trainingCategory.findUnique({
      where: { id: parsed.data.categoryId },
    });
    if (!category) {
      res.status(400).json({ error: "Wybrana kategoria nie istnieje" });
      return;
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.title);
    const existingSlug = await prisma.onlineTraining.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const maxOrder = await prisma.onlineTraining.aggregate({
      where: { categoryId: parsed.data.categoryId },
      _max: { sortOrder: true },
    });

    const training = await prisma.onlineTraining.create({
      data: {
        categoryId: parsed.data.categoryId,
        title: parsed.data.title,
        slug,
        shortDescription: parsed.data.shortDescription || null,
        description: parsed.data.description || null,
        coverImage: parsed.data.coverImage || null,
        pricePln: parsed.data.pricePln,
        format: parsed.data.format,
        status: parsed.data.status,
        sortOrder: parsed.data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { episodes: true, materials: true, enrollments: true } },
      },
    });

    res.status(201).json({ data: training });
  } catch (error) {
    next(error);
  }
});

// Update online training
adminTrainingsRouter.patch("/:id", async (req, res, next) => {
  try {
    const parsed = updateTrainingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji" });
      return;
    }

    const data: Prisma.OnlineTrainingUncheckedUpdateInput = {};
    if (parsed.data.categoryId !== undefined) data.categoryId = parsed.data.categoryId;
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.slug !== undefined && parsed.data.slug.length > 0) {
      data.slug = slugify(parsed.data.slug);
    }
    if (parsed.data.shortDescription !== undefined) data.shortDescription = parsed.data.shortDescription || null;
    if (parsed.data.description !== undefined) data.description = parsed.data.description || null;
    if (parsed.data.coverImage !== undefined) data.coverImage = parsed.data.coverImage || null;
    if (parsed.data.pricePln !== undefined) data.pricePln = parsed.data.pricePln;
    if (parsed.data.format !== undefined) data.format = parsed.data.format;
    if (parsed.data.status !== undefined) data.status = parsed.data.status;
    if (parsed.data.sortOrder !== undefined) data.sortOrder = parsed.data.sortOrder;

    const training = await prisma.onlineTraining.update({
      where: { id: req.params.id },
      data,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        episodes: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
        materials: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
        _count: { select: { enrollments: true } },
      },
    });

    res.json({ data: training });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Szkolenie o takim adresie (slug) już istnieje" });
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono szkolenia" });
      return;
    }
    next(error);
  }
});

// Delete online training
adminTrainingsRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.onlineTraining.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono szkolenia" });
      return;
    }
    next(error);
  }
});

// --- EPISODES ---

adminTrainingsRouter.post("/:id/episodes", async (req, res, next) => {
  try {
    const parsed = episodeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji odcinka" });
      return;
    }

    const maxOrder = await prisma.trainingEpisode.aggregate({
      where: { trainingId: req.params.id },
      _max: { sortOrder: true },
    });

    const episode = await prisma.trainingEpisode.create({
      data: {
        trainingId: req.params.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        durationSeconds: parsed.data.durationSeconds,
        sourceType: parsed.data.sourceType,
        videoUrl: parsed.data.videoUrl,
        sortOrder: parsed.data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
        isFreePreview: parsed.data.isFreePreview,
        published: parsed.data.published,
      },
    });

    res.status(201).json({ data: episode });
  } catch (error) {
    next(error);
  }
});

adminTrainingsRouter.post("/:id/episodes/reorder", async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Nieprawidłowa lista kolejności" });
      return;
    }

    await prisma.$transaction(
      parsed.data.ids.map((episodeId, index) =>
        prisma.trainingEpisode.updateMany({
          where: { id: episodeId, trainingId: req.params.id },
          data: { sortOrder: index + 1 },
        }),
      ),
    );

    const episodes = await prisma.trainingEpisode.findMany({
      where: { trainingId: req.params.id },
      orderBy: { sortOrder: "asc" },
    });

    res.json({ data: episodes });
  } catch (error) {
    next(error);
  }
});

adminTrainingsRouter.patch("/episodes/:episodeId", async (req, res, next) => {
  try {
    const parsed = updateEpisodeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji odcinka" });
      return;
    }

    const episode = await prisma.trainingEpisode.update({
      where: { id: req.params.episodeId },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description || null } : {}),
        ...(parsed.data.durationSeconds !== undefined ? { durationSeconds: parsed.data.durationSeconds } : {}),
        ...(parsed.data.sourceType !== undefined ? { sourceType: parsed.data.sourceType } : {}),
        ...(parsed.data.videoUrl !== undefined ? { videoUrl: parsed.data.videoUrl } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
        ...(parsed.data.isFreePreview !== undefined ? { isFreePreview: parsed.data.isFreePreview } : {}),
        ...(parsed.data.published !== undefined ? { published: parsed.data.published } : {}),
      },
    });

    res.json({ data: episode });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono odcinka" });
      return;
    }
    next(error);
  }
});

adminTrainingsRouter.delete("/episodes/:episodeId", async (req, res, next) => {
  try {
    await prisma.trainingEpisode.delete({ where: { id: req.params.episodeId } });
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono odcinka" });
      return;
    }
    next(error);
  }
});

// --- PDF MATERIALS ---

adminTrainingsRouter.post("/:id/materials", async (req, res, next) => {
  try {
    const parsed = materialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji materiału" });
      return;
    }

    const maxOrder = await prisma.trainingMaterial.aggregate({
      where: { trainingId: req.params.id },
      _max: { sortOrder: true },
    });

    const material = await prisma.trainingMaterial.create({
      data: {
        trainingId: req.params.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        fileUrl: parsed.data.fileUrl,
        fileName: parsed.data.fileName || null,
        fileSizeBytes: parsed.data.fileSizeBytes ?? null,
        sortOrder: parsed.data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    res.status(201).json({ data: material });
  } catch (error) {
    next(error);
  }
});

adminTrainingsRouter.post("/:id/materials/reorder", async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Nieprawidłowa lista kolejności" });
      return;
    }

    await prisma.$transaction(
      parsed.data.ids.map((materialId, index) =>
        prisma.trainingMaterial.updateMany({
          where: { id: materialId, trainingId: req.params.id },
          data: { sortOrder: index + 1 },
        }),
      ),
    );

    const materials = await prisma.trainingMaterial.findMany({
      where: { trainingId: req.params.id },
      orderBy: { sortOrder: "asc" },
    });

    res.json({ data: materials });
  } catch (error) {
    next(error);
  }
});

adminTrainingsRouter.patch("/materials/:materialId", async (req, res, next) => {
  try {
    const parsed = updateMaterialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji materiału" });
      return;
    }

    const material = await prisma.trainingMaterial.update({
      where: { id: req.params.materialId },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description || null } : {}),
        ...(parsed.data.fileUrl !== undefined ? { fileUrl: parsed.data.fileUrl } : {}),
        ...(parsed.data.fileName !== undefined ? { fileName: parsed.data.fileName || null } : {}),
        ...(parsed.data.fileSizeBytes !== undefined ? { fileSizeBytes: parsed.data.fileSizeBytes ?? null } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
      },
    });

    res.json({ data: material });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono materiału" });
      return;
    }
    next(error);
  }
});

adminTrainingsRouter.delete("/materials/:materialId", async (req, res, next) => {
  try {
    await prisma.trainingMaterial.delete({ where: { id: req.params.materialId } });
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono materiału" });
      return;
    }
    next(error);
  }
});
