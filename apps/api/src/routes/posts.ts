import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const postsRouter = Router();

postsRouter.get("/", async (req, res, next) => {
  try {
    const limitParam = Number(req.query.limit);
    const take = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 20;

    const posts = await prisma.post.findMany({
      where: { published: true },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take,
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        category: true,
        iconName: true,
        coverImage: true,
        readTimeMinutes: true,
        publishedAt: true,
      },
    });

    res.json({ data: posts });
  } catch (error) {
    next(error);
  }
});

postsRouter.get("/:slug", async (req, res, next) => {
  try {
    const post = await prisma.post.findFirst({
      where: {
        slug: req.params.slug,
        published: true,
      },
    });

    if (!post) {
      res.status(404).json({ error: "Article not found" });
      return;
    }

    res.json({ data: post });
  } catch (error) {
    next(error);
  }
});
