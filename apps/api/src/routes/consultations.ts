import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const consultationsRouter = Router();

const createConsultationSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  name: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().max(2000).optional(),
  source: z.string().trim().max(80).optional(),
});

consultationsRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createConsultationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const created = await prisma.consultationRequest.create({
      data: {
        email: parsed.data.email,
        name: parsed.data.name,
        phone: parsed.data.phone,
        message: parsed.data.message,
        source: parsed.data.source ?? "home-consultation",
      },
      select: {
        id: true,
        email: true,
        status: true,
        createdAt: true,
      },
    });

    res.status(201).json({ data: created });
  } catch (error) {
    next(error);
  }
});
