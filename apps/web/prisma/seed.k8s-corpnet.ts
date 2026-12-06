/**
 * Seeds only "Kubernetes Behind a Corporate Network: Custom CAs, Private Registries and OIDC Sign-In" (DRAFT). Idempotent:
 *   pnpm --filter @copypastelearn/web exec tsx prisma/seed.k8s-corpnet.ts
 *
 * Prereq: DATABASE_URL set (Postgres). pnpm db:seed runs this course too, with every other course.
 */

import { PrismaClient } from "@prisma/client";
import { seedK8sCorpnetCourse } from "./seeds/k8s-corpnet-course";

const prisma = new PrismaClient();

seedK8sCorpnetCourse(prisma)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
