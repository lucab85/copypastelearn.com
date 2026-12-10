/**
 * Search-result wording and extra questions for course pages.
 *
 * A course's title and description live in the database and are written for
 * the page itself. Search results need something else: the words people type
 * ("postiz self-hosted", "kubernetes on mac") and a description that fits in
 * 160 characters instead of being cut mid-word. An entry here overrides only
 * the <title> and the meta description, and adds a "Questions about this
 * course" section (also sent as FAQ structured data). The H1, the course card
 * and the share card keep the database title.
 *
 * Every statement must come from the course itself (its outline, outcomes and
 * prerequisites). No lesson counts, durations or prices: the page prints
 * those from live data.
 */
export interface CourseSeo {
  /** <title>, without the brand suffix (added when it fits in 60 characters). */
  title?: string;
  /** Meta description, 120 to 160 characters. */
  description?: string;
  faq?: readonly { question: string; answer: string }[];
}

const CLAUDE_CODE_DIFFERENCE =
  "Both teach the Plan, Implement, Test, Review, Commit loop with Claude Code. The Masterclass does it in ten modules. The Bootcamp is the longer course: thirteen modules, with separate modules for the GitHub MCP server and for Hooks, a ten-skill reusable library and a 20-question quiz.";

export const COURSE_SEO: Readonly<Record<string, CourseSeo>> = {
  "self-host-postiz": {
    title: "Self-Host Postiz with Docker Compose: Video Course",
    description:
      "Self-host Postiz, the open-source social media scheduler, with Docker Compose: Temporal, Postgres, Redis, pinned images and Tailscale. First lesson free.",
    faq: [
      {
        question: "What is Postiz?",
        answer:
          "Postiz is an open-source social media scheduler. In this course you run it on your own machine with Docker Compose, together with the services it needs: Temporal, Postgres and Redis.",
      },
      {
        question: "What do I need to self-host Postiz?",
        answer:
          "Docker with the Compose plugin and about four gigabytes of free memory for the containers. The course uses Colima on a Mac, installed with Homebrew.",
      },
      {
        question: "How does the course keep a self-hosted Postiz safe?",
        answer:
          "Secrets are generated into a file outside Git with mode 600, ports stay on localhost, images are pinned by SHA256 digest so an upgrade can be rolled back, and you reach the service from your phone through Tailscale.",
      },
    ],
  },
  "kubernetes-on-your-mac": {
    title: "Kubernetes on Mac with kind: Multi-Node Cluster Course",
    description:
      "Run Kubernetes on a Mac with kind: a three-node cluster on Apple Silicon, Helm, the Gateway API, storage and a Makefile to rebuild it. First lesson free.",
    faq: [
      {
        question: "How do I run Kubernetes on a Mac?",
        answer:
          "This course uses kind, which runs the Kubernetes nodes as containers. You need Docker with Colima set to four CPU cores and eight gigabytes of memory, and kind, kubectl and Helm installed with Homebrew.",
      },
      {
        question: "Can one Mac run a multi-node Kubernetes cluster?",
        answer:
          "Yes. After a first single-node cluster, the course defines a three-node cluster in a kind configuration file on an Apple Silicon Mac.",
      },
      {
        question: "What do I do with the cluster in this course?",
        answer:
          "You install applications with Helm, reach them from the Mac with port-forwarding or the Gateway API, manage storage and resource limits, and tear the cluster down and rebuild it in minutes with a Makefile.",
      },
    ],
  },
  "claude-code-bootcamp": {
    title: "Claude Code Bootcamp Course: Ship Real Software with AI",
    description:
      "Claude Code Bootcamp: thirteen hands-on modules on prompting, CLAUDE.md, Best-of-N, testing, Git workflows, Skills, Hooks and MCP. First lesson free.",
    faq: [
      {
        question:
          "What is the difference between the Claude Code Bootcamp and the Claude Code Masterclass?",
        answer: CLAUDE_CODE_DIFFERENCE,
      },
      {
        question: "What do I need before I start the Claude Code Bootcamp?",
        answer:
          "Basic programming in any language, Git basics, Claude Code installed and signed in (Pro, Max, Team, Enterprise or Console), and Python 3.11 or later and Node.js 20 or later on your PATH. It runs on macOS, Linux and Windows through WSL2.",
      },
    ],
  },
  "claude-code-masterclass": {
    title: "Claude Code Masterclass Course: Ship Real Code with AI",
    description:
      "Claude Code Masterclass: ten modules on prompting like a tech lead, CLAUDE.md, Best-of-N, testing, safe Git workflows, skills and hooks. First lesson free.",
    faq: [
      {
        question:
          "What is the difference between the Claude Code Masterclass and the Claude Code Bootcamp?",
        answer: CLAUDE_CODE_DIFFERENCE,
      },
      {
        question: "What do I need before I start the Claude Code Masterclass?",
        answer:
          "Basic programming in any language, Git basics (clone, branch, commit, push), Claude Code with a Pro, Max, Ultra, Team or Enterprise plan or an Anthropic Console account (the free claude.ai plan does not include Claude Code), and a local development environment on macOS, Linux or WSL2.",
      },
      {
        question: "Is the Claude Code Masterclass affiliated with Anthropic?",
        answer:
          "No. This course is independent. It is not affiliated with, sponsored by or endorsed by Anthropic. Claude and Claude Code are trademarks of Anthropic.",
      },
    ],
  },
};

export function courseSeo(slug: string): CourseSeo | null {
  return COURSE_SEO[slug] ?? null;
}
