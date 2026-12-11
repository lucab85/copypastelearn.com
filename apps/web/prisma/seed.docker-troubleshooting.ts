/**
 * Seeds only "Docker Troubleshooting: Break It, Read It, Fix It" (DRAFT). Idempotent. Run with:
 *   pnpm --filter @copypastelearn/web exec tsx prisma/seed.docker-troubleshooting.ts
 *
 * Prereq: DATABASE_URL set (Postgres). pnpm db:seed runs this course too, with every other course.
 */

import { PrismaClient } from "@prisma/client";
import { seedDockerTroubleshootingCourse } from "./seeds/docker-troubleshooting-course";

const prisma = new PrismaClient();

seedDockerTroubleshootingCourse(prisma)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
