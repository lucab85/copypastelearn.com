/**
 * Topic-matched offer for a blog post: the course whose subject the post is
 * about (with a deep link to its free first lesson) and, where one exists, the
 * matching ebook in the shop.
 *
 * The blog is rendered from Markdown files without a database call, so the
 * few facts needed here (course title, slug of the first lesson, product
 * title) are kept in this file. They were read from the live course pages on
 * 2026-11-28. When a course or its first lesson is renamed, update the entry;
 * `freeLesson: null` falls back to the course page.
 *
 * No prices here on purpose: the course page, /pricing and the product page
 * are the only places that state a price.
 */

export interface OfferCourse {
  slug: string;
  title: string;
  /** Slug of the first published lesson (the free one), or null if unknown. */
  freeLesson: string | null;
}

export interface OfferProduct {
  slug: string;
  title: string;
}

export interface BlogOffer {
  course: OfferCourse | null;
  product: OfferProduct | null;
}

const COURSES = {
  selinux: {
    slug: "selinux-system-admins",
    title: "SELinux for System Admins",
    freeLesson: "introduction-to-selinux",
  },
  // Dec 9, 2026: the Claude Code Bootcamp course was unpublished (owner's decision); Claude Code posts now offer
  // the Masterclass, the owner's own course (its free lesson keeps the same slug).
  claudeCode: {
    slug: "claude-code-masterclass",
    title: "Claude Code Masterclass: Ship Real Code with AI",
    freeLesson: "setup-ai-first-mindset",
  },
  openclaw: {
    slug: "openclaw-agent",
    title: "OpenClaw: Your First AI Agent",
    freeLesson: "outcome-architecture",
  },
  mcp: {
    slug: "build-and-secure-an-mcp-server",
    title: "Build and Secure an MCP Server",
    freeLesson: "what-is-mcp-and-your-first-server",
  },
  mlflow: {
    slug: "mlflow-kubernetes-mlops",
    title: "MLflow on Kubernetes: ML at Scale",
    freeLesson: "why-kubernetes-mlflow",
  },
  terraform: {
    slug: "terraform-beginners",
    title: "Terraform: Code, Deploy, and Scale",
    freeLesson: "understanding-iac-terraform",
  },
  ansible: {
    slug: "ansible-quickstart",
    title: "Ansible Automation in 30 Minutes",
    freeLesson: "introduction-to-ansible",
  },
  docker: {
    slug: "docker-fundamentals",
    title: "Docker Fundamentals",
    freeLesson: "what-are-containers",
  },
  nodejs: {
    slug: "nodejs-rest-apis",
    title: "Node.js REST APIs",
    freeLesson: "express-typescript-setup",
  },
  monitoring: {
    slug: "monitor-homelab-opentelemetry",
    title: "Know what your homelab is doing (OpenTelemetry on a Mac)",
    freeLesson: "what-to-watch-on-a-home-server",
  },
  tenancy: {
    slug: "multi-tenant-kubernetes-capsule-vcluster",
    title: "Multi-Tenant Kubernetes with Capsule and vCluster",
    freeLesson: "tenants-and-owners-with-capsule",
  },
  featureFlags: {
    slug: "openfeature-feature-flags-java",
    title: "Feature Flags Without Lock-In: OpenFeature in Java",
    freeLesson: "a-flag-is-configuration-with-a-lifecycle",
  },
  localAi: {
    slug: "local-ai-on-apple-silicon",
    title: "Local AI on Apple Silicon (Ollama)",
    freeLesson: "install-ollama-and-run-your-first-model",
  },
  talos: {
    slug: "talos-linux-on-your-mac",
    title: "Talos Linux on Your Mac",
    freeLesson: "a-talos-cluster-in-docker",
  },
  kubernetes: {
    slug: "kubernetes-on-your-mac",
    title: "Kubernetes on your Mac",
    freeLesson: "your-first-cluster-with-kind",
  },
} as const satisfies Record<string, OfferCourse>;

const PRODUCTS = {
  cisHardening: {
    slug: "rhel9-cis-hardening-playbook",
    title: "RHEL 9 CIS Hardening Playbook",
  },
  claudeCodePdf: {
    slug: "claude-code-bootcamp",
    title: "Claude Code Bootcamp (PDF ebook)",
  },
  terraformModules: {
    slug: "terraform-modules-library",
    title: "Terraform Modules Library",
  },
  ansiblePlaybook: {
    slug: "ansible-automation-playbook",
    title: "Ansible Automation Playbook",
  },
  kubernetesRecipes: {
    slug: "kubernetes-recipes",
    title: "Kubernetes Recipes",
  },
} as const satisfies Record<string, OfferProduct>;

interface Rule {
  /** Lower-case words or phrases; one hit in the slug, tags or title matches. */
  keywords: readonly string[];
  course: OfferCourse | null;
  product: OfferProduct | null;
}

/**
 * First match wins, so the order runs from the narrowest subject to the
 * broadest. "kubernetes" comes late because most posts carry that tag next to
 * a more specific one. The RHEL and hardening rules are last: "RHEL" is often
 * only the platform of a post about Ansible, Docker or Kubernetes.
 */
const RULES: readonly Rule[] = [
  { keywords: ["selinux"], course: COURSES.selinux, product: PRODUCTS.cisHardening },
  { keywords: ["claude", "claude code"], course: COURSES.claudeCode, product: PRODUCTS.claudeCodePdf },
  { keywords: ["openclaw"], course: COURSES.openclaw, product: null },
  { keywords: ["mcp", "model context protocol"], course: COURSES.mcp, product: null },
  { keywords: ["mlflow", "mlops", "kserve"], course: COURSES.mlflow, product: null },
  { keywords: ["capsule", "vcluster", "multi-tenancy", "multi-tenant"], course: COURSES.tenancy, product: null },
  { keywords: ["openfeature", "feature flags", "feature-flags"], course: COURSES.featureFlags, product: null },
  { keywords: ["ollama"], course: COURSES.localAi, product: null },
  { keywords: ["talos"], course: COURSES.talos, product: null },
  {
    keywords: ["terraform", "opentofu", "terragrunt", "hcl"],
    course: COURSES.terraform,
    product: PRODUCTS.terraformModules,
  },
  { keywords: ["ansible"], course: COURSES.ansible, product: PRODUCTS.ansiblePlaybook },
  {
    keywords: ["grafana", "prometheus", "opentelemetry", "otel", "observability"],
    course: COURSES.monitoring,
    product: null,
  },
  { keywords: ["docker", "podman", "dockerfile", "docker compose"], course: COURSES.docker, product: null },
  { keywords: ["node.js", "nodejs", "express"], course: COURSES.nodejs, product: null },
  {
    keywords: ["kubernetes", "k8s", "kubectl", "helm"],
    course: COURSES.kubernetes,
    product: PRODUCTS.kubernetesRecipes,
  },
  {
    keywords: ["rhel", "rocky", "almalinux"],
    course: COURSES.selinux,
    product: PRODUCTS.cisHardening,
  },
  // Server hardening without a matching course: the playbook only.
  { keywords: ["hardening", "cis"], course: null, product: PRODUCTS.cisHardening },
];

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

/**
 * The offer for a post, or null when no course covers its subject (the page
 * then keeps the general "Browse Courses" box).
 *
 * Matching uses whole words of the slug, the tags and the title, so "cis"
 * does not match "decisions" and "express" does not match "expression".
 */
export function offerForPost(post: {
  slug: string;
  title: string;
  tags: readonly string[];
}): BlogOffer | null {
  const tokens = [
    ...words(post.slug.replace(/-/g, " ")),
    ...post.tags.flatMap((t) => words(t)),
    ...words(post.title),
  ];
  const tokenSet = new Set(tokens);
  const phrases = [
    post.slug.replace(/-/g, " "),
    ...post.tags.map((t) => t.toLowerCase()),
    post.title.toLowerCase(),
  ];

  for (const rule of RULES) {
    const hit = rule.keywords.some((k) =>
      /[\s-]/.test(k)
        ? phrases.some((p) => p.includes(k))
        : tokenSet.has(k)
    );
    if (hit) return { course: rule.course, product: rule.product };
  }
  return null;
}

/** Deep link to the free first lesson, or the course page when unknown. */
export function freeLessonHref(course: OfferCourse): string {
  return course.freeLesson
    ? `/courses/${course.slug}/lessons/${course.freeLesson}`
    : `/courses/${course.slug}`;
}

/** Every course and product this file can link to (for tests and link checks). */
export const OFFER_COURSES: readonly OfferCourse[] = Object.values(COURSES);
export const OFFER_PRODUCTS: readonly OfferProduct[] = Object.values(PRODUCTS);
