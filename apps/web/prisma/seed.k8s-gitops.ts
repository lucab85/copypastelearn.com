/**
 * Seeds only "GitOps on Your Mac: Helm, Kustomize and Argo CD" (DRAFT). Idempotent. Run with:
 *   pnpm --filter @copypastelearn/web exec tsx prisma/seed.k8s-gitops.ts
 *
 * Prereq: DATABASE_URL set (Postgres). pnpm db:seed runs this course too, with every other course.
 */

import { PrismaClient } from "@prisma/client";
import { seedK8sGitopsCourse } from "./seeds/k8s-gitops-course";

const prisma = new PrismaClient();

seedK8sGitopsCourse(prisma)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
