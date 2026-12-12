/**
 * Seeds only "Ship Containers With Fewer CVEs: Scan, SBOM, Sign" (DRAFT). Idempotent. Run with:
 *   pnpm --filter @copypastelearn/web exec tsx prisma/seed.scan-sbom-sign.ts
 *
 * Prereq: DATABASE_URL set (Postgres). pnpm db:seed runs this course too, with every other course.
 */

import { PrismaClient } from "@prisma/client";
import { seedScanSbomSignCourse } from "./seeds/scan-sbom-sign-course";

const prisma = new PrismaClient();

seedScanSbomSignCourse(prisma)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
