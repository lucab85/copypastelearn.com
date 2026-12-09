/**
 * Seeds only "Kubernetes Traffic: Gateway API, Rate Limiting and Network Policies" (DRAFT). Idempotent. Run with:
 *   pnpm --filter @copypastelearn/web exec tsx prisma/seed.k8s-traffic.ts
 *
 * Prereq: DATABASE_URL set (Postgres). pnpm db:seed runs this course too, with every other course.
 */

import { PrismaClient } from "@prisma/client";
import { seedK8sTrafficCourse } from "./seeds/k8s-traffic-course";

const prisma = new PrismaClient();

seedK8sTrafficCourse(prisma)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
