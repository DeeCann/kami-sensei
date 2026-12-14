import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const trainingsRouter = Router();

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
