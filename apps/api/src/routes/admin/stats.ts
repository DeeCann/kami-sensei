import { Router } from "express";
import { UserRole } from "@prisma/client";
import { requireRole } from "../../lib/auth.js";
import { prisma } from "../../lib/prisma.js";

export const adminStatsRouter = Router();

adminStatsRouter.use(requireRole(UserRole.ADMIN, UserRole.EDITOR));

adminStatsRouter.get("/", async (_req, res, next) => {
  try {
    const [
      categoriesCount,
      trainingsCount,
      publishedTrainingsCount,
      episodesCount,
      materialsCount,
      usersCount,
      enrollmentsCount,
      recentTrainings,
    ] = await Promise.all([
      prisma.trainingCategory.count(),
      prisma.onlineTraining.count(),
      prisma.onlineTraining.count({ where: { status: "PUBLISHED" } }),
      prisma.trainingEpisode.count(),
      prisma.trainingMaterial.count(),
      prisma.user.count(),
      prisma.courseEnrollment.count(),
      prisma.onlineTraining.findMany({
        take: 6,
        orderBy: { updatedAt: "desc" },
        include: {
          category: { select: { id: true, name: true } },
          _count: { select: { episodes: true, materials: true, enrollments: true } },
        },
      }),
    ]);

    res.json({
      data: {
        counts: {
          categories: categoriesCount,
          trainings: trainingsCount,
          publishedTrainings: publishedTrainingsCount,
          episodes: episodesCount,
          materials: materialsCount,
          users: usersCount,
          enrollments: enrollmentsCount,
        },
        recentTrainings,
      },
    });
  } catch (error) {
    next(error);
  }
});
