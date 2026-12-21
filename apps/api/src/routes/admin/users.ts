import bcrypt from "bcryptjs";
import { Router } from "express";
import { Prisma, UserRole } from "@prisma/client";
import { z } from "zod";
import { requireRole } from "../../lib/auth.js";
import { prisma } from "../../lib/prisma.js";

export const adminUsersRouter = Router();

adminUsersRouter.use(requireRole(UserRole.ADMIN));

const createUserSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail"),
  name: z.string().trim().min(2, "Imię i nazwisko musi mieć min. 2 znaki").max(120),
  password: z.string().min(8, "Hasło musi mieć min. 8 znaków").max(100),
  role: z.nativeEnum(UserRole).default(UserRole.STUDENT),
  active: z.boolean().default(true),
});

const updateUserSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail").optional(),
  name: z.string().trim().min(2).max(120).optional(),
  password: z.string().min(8, "Nowe hasło musi mieć min. 8 znaków").max(100).optional().or(z.literal("")),
  role: z.nativeEnum(UserRole).optional(),
  active: z.boolean().optional(),
});

const syncEnrollmentsSchema = z.object({
  trainingIds: z.array(z.string().min(1)),
});

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  active: true,
  lastLoginAt: true,
  createdAt: true,
  enrollments: {
    orderBy: { createdAt: "desc" as const },
    select: {
      id: true,
      trainingId: true,
      grantedBy: true,
      createdAt: true,
      training: {
        select: {
          id: true,
          title: true,
          category: { select: { name: true } },
        },
      },
    },
  },
};

adminUsersRouter.get("/", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" && req.query.search.trim() ? req.query.search.trim() : undefined;
    const role = typeof req.query.role === "string" && req.query.role ? (req.query.role as UserRole) : undefined;

    const users = await prisma.user.findMany({
      where: {
        role,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
      select: userSelect,
    });

    res.json({ data: users });
  } catch (error) {
    next(error);
  }
});

adminUsersRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji" });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name,
        passwordHash,
        role: parsed.data.role,
        active: parsed.data.active,
      },
      select: userSelect,
    });

    res.status(201).json({ data: user });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Użytkownik o takim adresie e-mail już istnieje" });
      return;
    }
    next(error);
  }
});

adminUsersRouter.patch("/:id", async (req, res, next) => {
  try {
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Błąd walidacji" });
      return;
    }

    const isSelf = req.user?.id === req.params.id;
    if (isSelf && parsed.data.active === false) {
      res.status(400).json({ error: "Nie możesz zablokować własnego konta" });
      return;
    }
    if (isSelf && parsed.data.role && parsed.data.role !== UserRole.ADMIN) {
      res.status(400).json({ error: "Nie możesz odebrać sobie roli administratora" });
      return;
    }

    const data: Prisma.UserUpdateInput = {};
    if (parsed.data.email !== undefined) data.email = parsed.data.email.toLowerCase();
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.role !== undefined) data.role = parsed.data.role;
    if (parsed.data.active !== undefined) data.active = parsed.data.active;
    if (parsed.data.password && parsed.data.password.length >= 8) {
      data.passwordHash = await bcrypt.hash(parsed.data.password, 12);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: userSelect,
    });

    res.json({ data: user });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Ten adres e-mail jest już zajęty" });
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono użytkownika" });
      return;
    }
    next(error);
  }
});

adminUsersRouter.delete("/:id", async (req, res, next) => {
  try {
    if (req.user?.id === req.params.id) {
      res.status(400).json({ error: "Nie możesz usunąć własnego konta" });
      return;
    }

    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Nie znaleziono użytkownika" });
      return;
    }
    next(error);
  }
});

adminUsersRouter.put("/:id/enrollments", async (req, res, next) => {
  try {
    const parsed = syncEnrollmentsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Nieprawidłowa lista szkoleń" });
      return;
    }

    const uniqueIds = Array.from(new Set(parsed.data.trainingIds));
    const userId = req.params.id;
    const grantedBy = req.user?.email ?? "admin";

    await prisma.$transaction(async (tx) => {
      await tx.courseEnrollment.deleteMany({
        where: {
          userId,
          trainingId: { notIn: uniqueIds },
        },
      });

      for (const trainingId of uniqueIds) {
        await tx.courseEnrollment.upsert({
          where: { userId_trainingId: { userId, trainingId } },
          update: {},
          create: {
            userId,
            trainingId,
            grantedBy,
          },
        });
      }
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: userSelect,
    });

    res.json({ data: user });
  } catch (error) {
    next(error);
  }
});
