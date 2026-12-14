import "dotenv/config";
import { PrismaClient, SessionStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Kami Sensei database...");

  // 1. Journal posts (matching the initial UX Pilot design)
  const posts = [
    {
      slug: "how-often-should-you-wash-your-scalp",
      title: "How often should you wash your scalp?",
      excerpt: "Understanding sebum rhythm, gentle botanical cleansing, and why every scalp has its own cadence.",
      content:
        "In Japanese scalp care, washing is not a chore to rush through — it is a moment of attentive observation. The right frequency depends on your scalp's natural lipid barrier, climate, and lifestyle rather than rigid rules.",
      category: "Trichology",
      iconName: "leaf",
      readTimeMinutes: 4,
      published: true,
      publishedAt: new Date("2026-03-10T10:00:00Z"),
    },
    {
      slug: "evening-kansa-massage-step-by-step",
      title: "The evening kansa massage, step by step",
      excerpt: "A slow, grounding evening practice to release tension along the hairline, crown, and neck.",
      content:
        "Before sleep, five quiet minutes of warm oil and gentle circular pressure along the scalp meridians helps stimulate microcirculation and calm the nervous system.",
      category: "Rituals",
      iconName: "moon",
      readTimeMinutes: 6,
      published: true,
      publishedAt: new Date("2026-03-18T10:00:00Z"),
    },
    {
      slug: "why-japanese-women-rinse-their-hair-with-rice",
      title: "Why Japanese women rinse their hair with rice",
      excerpt: "The story behind fermented rice water (yu-su-ru), inositol, and centuries of quiet resilience.",
      content:
        "For generations, fermented rice water has been prized in Japan for smoothing the hair cuticle and lending elasticity without heavy silicones.",
      category: "Ingredients",
      iconName: "sprout",
      readTimeMinutes: 5,
      published: true,
      publishedAt: new Date("2026-03-25T10:00:00Z"),
    },
  ];

  for (const post of posts) {
    await prisma.post.upsert({
      where: { slug: post.slug },
      update: {},
      create: post,
    });
  }

  // 2. Courses & Upcoming Training Sessions
  const courses = [
    {
      slug: "trichology-in-practice",
      badge: "Foundations",
      title: "Trichology in Practice",
      description: "Scalp anatomy, trichoscopy and recognising the most common conditions.",
      priceEur: 340,
      featured: false,
      iconName: "microscope",
      highlights: [
        "2 days · 16 hours",
        "In person, groups of up to 8",
        "Kami Sensei certificate",
      ],
      sortOrder: 1,
    },
    {
      slug: "natural-shampoos-and-conditioners",
      badge: "Products",
      title: "Natural Shampoos & Conditioners",
      description:
        "Choosing and using natural cosmetics for each scalp and hair type, and reading ingredient lists.",
      priceEur: 180,
      featured: false,
      iconName: "droplet",
      highlights: [
        "1 day · 8 hours",
        "Hands-on workshop with product samples",
        "Kami Sensei certificate",
      ],
      sortOrder: 2,
    },
    {
      slug: "japanese-kansa-ritual",
      badge: "Advanced",
      title: "The Japanese Kansa Ritual",
      description:
        "The complete scalp massage and care path, taught in the method of the masters of Kyoto.",
      priceEur: 900,
      featured: true,
      iconName: "hand",
      highlights: [
        "5 days · 40 hours",
        "Mentoring and practice with models",
        "Kami Sensei master diploma",
      ],
      sortOrder: 3,
    },
  ];

  const courseRecords = new Map<string, string>();
  for (const course of courses) {
    const record = await prisma.course.upsert({
      where: { slug: course.slug },
      update: {},
      create: course,
    });
    courseRecords.set(course.slug, record.id);
  }

  const existingSessions = await prisma.trainingSession.count();
  if (existingSessions === 0) {
    await prisma.trainingSession.createMany({
      data: [
        {
          courseId: courseRecords.get("trichology-in-practice")!,
          dateLabel: "Apr 12–13",
          startDate: new Date("2027-04-12T09:00:00Z"),
          endDate: new Date("2027-04-13T17:00:00Z"),
          city: "Warsaw",
          capacity: 8,
          seatsTaken: 3,
          status: SessionStatus.AVAILABLE,
          statusLabel: "Places available",
        },
        {
          courseId: courseRecords.get("natural-shampoos-and-conditioners")!,
          dateLabel: "May 10",
          startDate: new Date("2027-05-10T09:00:00Z"),
          endDate: new Date("2027-05-10T17:00:00Z"),
          city: "Kraków",
          capacity: 8,
          seatsTaken: 5,
          status: SessionStatus.LIMITED,
          statusLabel: "Last 3 places",
        },
        {
          courseId: courseRecords.get("japanese-kansa-ritual")!,
          dateLabel: "Jun 2–6",
          startDate: new Date("2027-06-02T09:00:00Z"),
          endDate: new Date("2027-06-06T17:00:00Z"),
          city: "Warsaw",
          capacity: 6,
          seatsTaken: 2,
          status: SessionStatus.AVAILABLE,
          statusLabel: "Places available",
        },
      ],
    });
  }

  // 3. Default site settings
  await prisma.siteSetting.upsert({
    where: { key: "booking" },
    update: {},
    create: {
      key: "booking",
      value: {
        booksyUrl: "https://booksy.com",
        contactEmail: "hello@kamisensei.pl",
      },
    },
  });

  console.log("Seeding complete.");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
