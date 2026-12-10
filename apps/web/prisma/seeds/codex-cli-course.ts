/**
 * Codex CLI for Engineers (DRAFT).
 *
 * Seven lessons. Generated from the verified course (screenshare-recorder, lessons/codex-cli): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const CODEX_CLI_COURSE_SLUG = "codex-cli-for-engineers";

export const codexCliLessons = [
  {
    title: "Sign in anywhere",
    slug: "sign-in-anywhere",
    description: "Read the login status, start a device-code login on a machine with no browser, and check three things before you type the code anywhere. Then store an API key and sign out, see the two documented fallbacks for when device code login is not available, and learn where Codex keeps the stored login. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "codex --version\ncodex login status\ncodex login --help | grep -E -A1 \"device-auth|with-api-key\"\ncodex login --device-auth\ncodex login status\nprintenv OPENAI_API_KEY | codex login --with-api-key\ncodex login status\nstat -f '%Sp %N' ~/.codex/auth.json\ncodex logout\ncodex login status\ngrep -A7 \"No device code\" CHEATSHEET.md\ncodex login status",
      },
    ],
    resources: [
      {
        title: "Lab files: stockroom-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/stockroom-starter.zip",
      },
      {
        title: "Codex documentation: authentication",
        url: "https://learn.chatgpt.com/docs/auth",
      },
      {
        title: "Codex documentation: environment variables",
        url: "https://learn.chatgpt.com/docs/config-file/environment-variables",
      },
      {
        title: "Codex on GitHub",
        url: "https://github.com/openai/codex",
      },
      {
        title: "Luca Berton: Codex device code auth, and where to enable it",
        url: "https://lucaberton.com/blog/codex-device-code-auth-chatgpt-security-2026/",
      },
    ],
  },
  {
    title: "A first task in a safe workspace",
    slug: "a-first-task-in-a-safe-workspace",
    description: "Make a baseline commit, then watch the sandbox refuse a write outside the project, a write inside the git folder and a network call, with no model involved. Answer the trust question, give Codex a first small task with the workspace-write sandbox and approvals on request, and check the result yourself with git and the tests.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab stage 01\ngit -C ~/stockroom log --oneline\nls ~/stockroom\ncodex sandbox -P :workspace -- touch notes.txt && ls notes.txt\ncodex sandbox -P :workspace -- touch ../outside.txt\ncodex sandbox -P :workspace -- touch .git/hook\ncodex sandbox -P :workspace -- curl -sS -m 5 https://example.com\ncodex sandbox -P :read-only -- touch notes2.txt\nrm notes.txt\ncodex --sandbox workspace-write --ask-for-approval on-request\ngit status --short\npython3 -m unittest discover -s tests 2>&1 | tail -3\npython3 -m stockroom --db data/seed.json low\n~/stockroom-starter/bin/lab verify",
      },
      {
        label: "Prompt sent to Codex",
        language: "text",
        code: "Add a low command to the CLI: python3 -m stockroom low [--threshold N] lists every item with fewer than N units (default 5), one per line. Put the logic in stockroom/inventory.py, add unit tests in tests/, and run the tests. Do not commit.",
      },
    ],
    resources: [
      {
        title: "Lab files: stockroom-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/stockroom-starter.zip",
      },
      {
        title: "Codex documentation: approvals and security",
        url: "https://learn.chatgpt.com/docs/agent-approvals-security",
      },
      {
        title: "Codex documentation: basic configuration",
        url: "https://learn.chatgpt.com/docs/config-file/config-basic",
      },
    ],
  },
  {
    title: "AGENTS.md: project rules Codex follows",
    slug: "agents-md-project-rules-codex-follows",
    description: "Write the rules of the repository in AGENTS.md, see with a debug command that Codex loads them, and give a task whose prompt names none of the rules. Git, the README, a docstring check and the tests show that the change followed them.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "AGENTS.md",
        language: "markdown",
        code: "# Stockroom: rules for coding agents\n\n## Commands\n- Run the tests: `python3 -m unittest discover -s tests`\n- Try the CLI: `python3 -m stockroom --db data/seed.json list`\n\n## Rules\n- Standard library only. Do not add dependencies.\n- Every function has a docstring that says what it returns.\n- Logic goes in `stockroom/inventory.py`; `stockroom/cli.py` only parses and prints.\n- Every CLI command has a row in the command table of `README.md`.\n- Every change comes with a unit test in `tests/`.\n- Never edit `data/seed.json`: the tests and the examples depend on it.\n\n## Before you say a task is done\n- Run the tests and report the last line of the output.\n- Do not commit. A person reviews the diff first.",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "codex debug prompt-input | jq -r '.[].content[]?.text' | grep -A3 \"^# AGENTS.md\"\nwc -c AGENTS.md\ncodex --sandbox workspace-write --ask-for-approval on-request\ngit status --short\ngrep -n \"rename\" README.md\npython3 ~/stockroom-starter/bin/lab docstrings stockroom\npython3 -m unittest discover -s tests 2>&1 | tail -3\n~/stockroom-starter/bin/lab verify",
      },
      {
        label: "Prompt sent to Codex",
        language: "text",
        code: "Add a rename command: python3 -m stockroom rename OLD NEW renames an item and keeps its quantity. It must fail with a clear message when OLD does not exist or when NEW already exists.",
      },
    ],
    resources: [
      {
        title: "Lab files: stockroom-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/stockroom-starter.zip",
      },
      {
        title: "Codex documentation: AGENTS.md",
        url: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
      },
      {
        title: "AGENTS.md, the open format",
        url: "https://agents.md/",
      },
    ],
  },
  {
    title: "Configuration and profiles",
    slug: "configuration-and-profiles",
    description: "Set your defaults in config.toml, add a profile for reviews and one for hard problems, and check which sandbox your defaults and the review profile give before you rely on them, including what a misspelled profile name does. Then run a read-only review that changes no file.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "config.toml",
        language: "toml",
        code: "# ~/.codex/config.toml: the defaults of every session\nmodel = \"gpt-6.1-sol\"\nmodel_reasoning_effort = \"low\"\napproval_policy = \"on-request\"\nsandbox_mode = \"workspace-write\"",
      },
      {
        label: "review.config.toml",
        language: "toml",
        code: "# ~/.codex/review.config.toml: codex --profile review\nmodel_reasoning_effort = \"high\"\nsandbox_mode = \"read-only\"\napproval_policy = \"never\"",
      },
      {
        label: "deep.config.toml",
        language: "toml",
        code: "# ~/.codex/deep.config.toml: codex --profile deep\nmodel = \"gpt-6.2-sol\"\nmodel_reasoning_effort = \"high\"",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "ls *.toml\ncodex debug prompt-input | grep -o \"sandbox_mode. is .[a-z-]*\" | head -1\ncodex -p review debug prompt-input | grep -o \"sandbox_mode. is .[a-z-]*\" | head -1\ncodex -p reveiw debug prompt-input | grep -o \"sandbox_mode. is .[a-z-]*\" | head -1\ncodex --profile review\ngit status --short | wc -l\n~/stockroom-starter/bin/lab verify",
      },
      {
        label: "Prompt sent to Codex",
        language: "text",
        code: "Review stockroom/inventory.py and stockroom/cli.py for bugs and missing edge cases. List at most five findings, most serious first, each with the file and the function. Do not change any file.",
      },
    ],
    resources: [
      {
        title: "Lab files: stockroom-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/stockroom-starter.zip",
      },
      {
        title: "Codex documentation: basic configuration",
        url: "https://learn.chatgpt.com/docs/config-file/config-basic",
      },
      {
        title: "Codex documentation: configuration reference",
        url: "https://learn.chatgpt.com/docs/config-file/config-reference",
      },
    ],
  },
  {
    title: "MCP servers in Codex",
    slug: "mcp-servers-in-codex",
    description: "Add a local MCP server with one command, read how Codex stores it in config.toml and in which scope, and let Codex build a ticket that only the server knows.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "codex mcp list\ncodex mcp add tickets -- python3 \"$PWD/mcp/tickets_server.py\"\ncodex mcp get tickets\ngrep -A2 mcp_servers ~/.codex/config.toml\ncodex mcp get tickets --json | jq -c '{name, enabled, enabled_tools}'\ncodex --sandbox workspace-write --ask-for-approval on-request\npython3 -m stockroom --db data/seed.json count\ngrep -n \"count\" README.md\npython3 -m unittest discover -s tests 2>&1 | tail -3\n~/stockroom-starter/bin/lab verify",
      },
      {
        label: "Prompt sent to Codex",
        language: "text",
        code: "Use the tickets MCP server: read ticket SR-7 and implement exactly what it asks, following AGENTS.md. Do not commit.",
      },
    ],
    resources: [
      {
        title: "Lab files: stockroom-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/stockroom-starter.zip",
      },
      {
        title: "Codex documentation: MCP servers",
        url: "https://learn.chatgpt.com/docs/extend/mcp",
      },
      {
        title: "Model Context Protocol",
        url: "https://modelcontextprotocol.io/",
      },
    ],
  },
  {
    title: "Unattended runs",
    slug: "unattended-runs",
    description: "Run a prompt file with codex exec in a workspace sandbox, with no interface and no person to ask. Read the JSON Lines record and its token usage, see where the spend limit is set on the API platform, and how the same run looks as a step of a GitHub workflow.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat .github/codex/prompts/report.md\ncodex exec --help | grep -E \"^ +(-s, --sandbox|--json|-o, --output|--ephemeral)\"\nmkdir -p ~/runs && P=.github/codex/prompts/report.md\ncodex exec -s workspace-write --json -o ~/runs/last.txt - < $P > ~/runs/run.jsonl\njq -r .type ~/runs/run.jsonl | sort | uniq -c\njq -c 'select(.type==\"turn.completed\").usage' ~/runs/run.jsonl\ngit status --short\ncat REPORT.md\ntail -7 .github/workflows/codex-report.yml\n~/stockroom-starter/bin/lab verify",
      },
    ],
    resources: [
      {
        title: "Lab files: stockroom-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/stockroom-starter.zip",
      },
      {
        title: "Codex documentation: non-interactive mode",
        url: "https://learn.chatgpt.com/docs/non-interactive-mode",
      },
      {
        title: "Codex documentation: the GitHub action",
        url: "https://learn.chatgpt.com/docs/github-action",
      },
      {
        title: "codex-action on GitHub",
        url: "https://github.com/openai/codex-action",
      },
      {
        title: "OpenAI API documentation: spend limits",
        url: "https://developers.openai.com/api/docs/guides/spend-limits",
      },
    ],
  },
  {
    title: "Codex and Claude Code in one repository",
    slug: "codex-and-claude-code-in-one-repository",
    description: "Make CLAUDE.md import AGENTS.md so the rules are written once, write the same two guardrails as a Codex rules file and as Claude Code permission rules, and check both sides without calling a model. Then decide which agent to use for which job.",
    sortOrder: 6,
    codeSnippets: [
      {
        label: "CLAUDE.md",
        language: "markdown",
        code: "@AGENTS.md\n\n## Claude Code\n- The rules above are shared with Codex. Change them in AGENTS.md, not here.",
      },
      {
        label: "stockroom.rules",
        language: "text",
        code: "# .codex/rules/stockroom.rules: what Codex may run outside its sandbox\nprefix_rule(\n    pattern = [\"git\", \"push\"],\n    decision = \"forbidden\",\n    justification = \"Pushing is a person's step in this repository.\",\n    match = [\"git push origin main\"],\n    not_match = [\"git status\"],\n)\nprefix_rule(\n    pattern = [\"git\", \"commit\"],\n    decision = \"prompt\",\n    justification = \"Ask before every commit.\",\n)",
      },
      {
        label: "settings.json",
        language: "json",
        code: "{\n  \"permissions\": {\n    \"ask\": [\n      \"Bash(git commit *)\"\n    ],\n    \"deny\": [\n      \"Bash(git push *)\",\n      \"Edit(./data/seed.json)\"\n    ]\n  }\n}",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "head -5 AGENTS.md\ncodex debug prompt-input | jq -r \".[].content[]?.text\" | grep -A3 \"^# AGENTS.md\"\nmkdir -p .codex/rules .claude\ncodex execpolicy check -r .codex/rules/stockroom.rules -- git push origin main | jq -r .decision\ncodex execpolicy check -r .codex/rules/stockroom.rules -- git commit -m x | jq -r .decision\ncodex execpolicy check -r .codex/rules/stockroom.rules -- git status | jq -r .decision\njq -r '.permissions | .deny[], .ask[]' .claude/settings.json\n~/stockroom-starter/bin/lab verify",
      },
    ],
    resources: [
      {
        title: "Lab files: stockroom-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/stockroom-starter.zip",
      },
      {
        title: "Codex documentation: rules",
        url: "https://learn.chatgpt.com/docs/agent-configuration/rules",
      },
      {
        title: "Claude Code documentation: memory and CLAUDE.md",
        url: "https://code.claude.com/docs/en/memory",
      },
      {
        title: "Claude Code documentation: permissions",
        url: "https://code.claude.com/docs/en/permissions",
      },
    ],
  },
];

export async function seedCodexCliCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: CODEX_CLI_COURSE_SLUG },
    update: {},
    create: {
      title: "Codex CLI for Engineers",
      slug: CODEX_CLI_COURSE_SLUG,
      description:
        "Codex is OpenAI's coding agent for the terminal. Many people meet it at the first obstacle: a login that wants a browser, on a server that has none. This course starts there and goes on to what an engineer has to decide: how Codex signs in, what it may read, write and run, which rules of the repository it follows, and how it runs when no person is there to answer a question.\n\nYou work on Stockroom, a small Python project that comes with the course. The lab stages every step and checks the result with tests, diffs and actions that the sandbox refuses, so you never have to trust a summary. Recorded with Codex CLI 0.174.0.\n\nThis course is independent. It is not affiliated with, sponsored by or endorsed by OpenAI. Codex, ChatGPT and OpenAI are trademarks of OpenAI.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "AI_AGENTS",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/codex-cli-for-engineers-v2.svg",
      outcomes: [
        "Sign in to Codex on any machine: with a browser, with a device code on a server that has no browser, or with an API key",
        "Check that a device-code page is the real one before you type a code",
        "Run a first task inside a workspace sandbox with approvals, and test what the sandbox refuses",
        "Write an AGENTS.md, and prove that the next change follows it",
        "Set defaults in config.toml, and switch model, reasoning effort and sandbox with profiles",
        "Add a local MCP server to Codex, and see where it is stored",
        "Run Codex unattended with codex exec, keep a record with the token usage, and know where the spend limit is set",
        "Make Codex and Claude Code follow one set of rules and guardrails in the same repository",
      ],
      prerequisites: [
        "Codex CLI installed, with a ChatGPT plan or an API key",
        "Python 3.10 or newer, Git and jq, on macOS, Linux or WSL2",
        "Basic use of a terminal and of Git: status, diff and commit",
      ],
      estimatedDuration: 30,
    },
  });

  for (const lessonData of codexCliLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${codexCliLessons.length} lessons`);
}
