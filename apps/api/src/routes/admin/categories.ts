import { Router } from "express";
import { Prisma, UserRole } from "@prisma/client";
import { z } from "zod";
import { requireRole } from "../../lib/auth.js";
import { prisma } from "../../lib/prisma.js";
import { slugify } from "../../lib/slug.js";

export const adminCategoriesRouter = Router();

adminCategoriesRouter.use(requireRole(UserRole.ADMIN, UserRole.EDITOR));

const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Nazwa kategorii musi mieć min. 2 znaki").max(120),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  active: z.boolean().optional(),
});

const updateCategorySchema = createCategorySchema.partial();

adminCategoriesRouter.get("/", async (_req, res, next) => {
  try {
    const categories = await prisma.trainingCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        _count: {
          select: { trainings: true },
        },
      },
    });
    res.json({ data: categories });
  } catch (error) {
    next(error);
  }
});

adminCategoriesRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji" });
      return;
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.name);
    const existingSlug = await prisma.trainingCategory.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const maxOrder = await prisma.trainingCategory.aggregate({ _max: { sortOrder: true } });
    const sortOrder = parsed.data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1;

    const category = await prisma.trainingCategory.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description ?? null,
        sortOrder,
        active: parsed.data.active ?? true,
      },
      include: { _count: { select: { trainings: true } } },
    });

    res.status(201).json({ data: category });
  } catch (error) {
    next(error);
  }
});

adminCategoriesRouter.patch("/:id", async (req, res, next) => {
  try {
    const parsed = updateCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji" });
      return;
    }

    const data: Prisma.TrainingCategoryUpdateInput = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.slug !== undefined && parsed.data.slug.length > 0) {
      data.slug = slugify(parsed.data.slug);
    }
    if (parsed.data.description !== undefined) data.description = parsed.data.description;
    if (parsed.data.sortOrder !== undefined) data.sortOrder = parsed.data.sortOrder;
    if (parsed.data.active !== undefined) data.active = parsed.data.active;

    const category = await prisma.trainingCategory.update({
      where: { id: req.params.id },
      data,
      include: { _count: { select: { trainings: true } } },
    });

    res.json({ data: category });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Kategoria o takim adresie (slug) już istnieje" });
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono kategorii" });
      return;
    }
    next(error);
  }
});

adminCategoriesRouter.delete("/:id", async (req, res, next) => {
  try {
    const trainingCount = await prisma.onlineTraining.count({
      where: { categoryId: req.params.id },
    });

    if (trainingCount > 0) {
      res.status(409).json({
        error: `Nie można usunąć kategorii — zawiera ${trainingCount} szkoleń. Najpierw przenieś lub usuń szkolenia.`,
      });
      return;
    }

    await prisma.trainingCategory.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono kategorii" });
      return;
    }
    next(error);
  }
});
