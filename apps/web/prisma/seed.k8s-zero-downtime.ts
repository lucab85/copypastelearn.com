/**
 * Seeds only "Deploy Without Downtime on Kubernetes" (DRAFT). Idempotent. Run with:
 *   pnpm --filter @copypastelearn/web exec tsx prisma/seed.k8s-zero-downtime.ts
 *
 * Prereq: DATABASE_URL set (Postgres). pnpm db:seed runs this course too, with every other course.
 */

import { PrismaClient } from "@prisma/client";
import { seedK8sZeroDowntimeCourse } from "./seeds/k8s-zero-downtime-course";

const prisma = new PrismaClient();

seedK8sZeroDowntimeCourse(prisma)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
