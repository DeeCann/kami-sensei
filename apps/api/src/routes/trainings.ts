import { TrainingStatus } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const trainingsRouter = Router();

// Legacy endpoint (kept for backwards compatibility)
trainingsRouter.get("/", async (_req, res, next) => {
  try {
    const [courses, sessions] = await Promise.all([
      prisma.course.findMany({
        where: { active: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.trainingSession.findMany({
        where: { status: { not: "CANCELLED" } },
        orderBy: { startDate: "asc" },
        include: {
          course: {
            select: {
              id: true,
              slug: true,
              title: true,
            },
          },
        },
      }),
    ]);

    res.json({
      data: {
        courses,
        sessions,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Public catalog of published online trainings managed in /admin
trainingsRouter.get("/catalog", async (req, res, next) => {
  try {
    const categorySlug =
      typeof req.query.category === "string" && req.query.category.trim()
        ? req.query.category.trim()
        : undefined;
    const formatParam =
      typeof req.query.format === "string" &&
      ["VIDEO", "PDF", "MIXED"].includes(req.query.format.toUpperCase())
        ? (req.query.format.toUpperCase() as "VIDEO" | "PDF" | "MIXED")
        : undefined;

    const [categories, trainings] = await Promise.all([
      prisma.trainingCategory.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          description: true,
          _count: {
            select: {
              trainings: {
                where: { status: TrainingStatus.PUBLISHED },
              },
            },
          },
        },
      }),
      prisma.onlineTraining.findMany({
        where: {
          status: TrainingStatus.PUBLISHED,
          ...(formatParam ? { format: formatParam } : {}),
          ...(categorySlug ? { category: { slug: categorySlug } } : {}),
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        select: {
          id: true,
          slug: true,
          title: true,
          shortDescription: true,
          description: true,
          coverImage: true,
          pricePln: true,
          format: true,
          sortOrder: true,
          createdAt: true,
          category: {
            select: {
              id: true,
              slug: true,
              name: true,
            },
          },
          episodes: {
            where: { published: true },
            select: {
              id: true,
              durationSeconds: true,
              isFreePreview: true,
            },
          },
          _count: {
            select: {
              materials: true,
            },
          },
        },
      }),
    ]);

    const items = trainings.map((t) => {
      const totalDurationSeconds = t.episodes.reduce(
        (sum, ep) => sum + (ep.durationSeconds || 0),
        0
      );
      const hasFreePreview = t.episodes.some((ep) => ep.isFreePreview);
      return {
        id: t.id,
        slug: t.slug,
        title: t.title,
        shortDescription: t.shortDescription,
        description: t.description,
        coverImage: t.coverImage,
        pricePln: t.pricePln,
        format: t.format,
        category: t.category,
        episodeCount: t.episodes.length,
        materialCount: t._count.materials,
        totalDurationSeconds,
        hasFreePreview,
      };
    });

    res.json({
      data: {
        categories: categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          description: c.description,
          publishedCount: c._count.trainings,
        })),
        trainings: items,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Public detail page for a single published online training (never leaks paid URLs)
trainingsRouter.get("/catalog/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug?.trim();
    if (!slug) {
      res.status(400).json({ error: "Missing training slug" });
      return;
    }

    const training = await prisma.onlineTraining.findFirst({
      where: {
        slug,
        status: TrainingStatus.PUBLISHED,
      },
      select: {
        id: true,
        slug: true,
        title: true,
        shortDescription: true,
        description: true,
        coverImage: true,
        pricePln: true,
        format: true,
        category: {
          select: {
            id: true,
            slug: true,
            name: true,
          },
        },
        episodes: {
          where: { published: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            title: true,
            description: true,
            durationSeconds: true,
            sortOrder: true,
            isFreePreview: true,
            sourceType: true,
            videoUrl: true,
          },
        },
        materials: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            title: true,
            description: true,
            fileName: true,
            fileSizeBytes: true,
            sortOrder: true,
          },
        },
      },
    });

    if (!training) {
      res.status(404).json({ error: "Training not found" });
      return;
    }

    const totalDurationSeconds = training.episodes.reduce(
      (sum, ep) => sum + (ep.durationSeconds || 0),
      0
    );

    res.json({
      data: {
        id: training.id,
        slug: training.slug,
        title: training.title,
        shortDescription: training.shortDescription,
        description: training.description,
        coverImage: training.coverImage,
        pricePln: training.pricePln,
        format: training.format,
        category: training.category,
        totalDurationSeconds,
        episodeCount: training.episodes.length,
        materialCount: training.materials.length,
        hasFreePreview: training.episodes.some((ep) => ep.isFreePreview),
        episodes: training.episodes.map((ep) => ({
          id: ep.id,
          title: ep.title,
          description: ep.description,
          durationSeconds: ep.durationSeconds,
          sortOrder: ep.sortOrder,
          isFreePreview: ep.isFreePreview,
          // Only expose video URL for explicitly marked free preview episodes
          previewSourceType: ep.isFreePreview ? ep.sourceType : null,
          previewVideoUrl: ep.isFreePreview ? ep.videoUrl : null,
        })),
        materials: training.materials,
      },
    });
  } catch (error) {
    next(error);
  }
});
