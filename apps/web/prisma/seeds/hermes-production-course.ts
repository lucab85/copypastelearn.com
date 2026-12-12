/**
 * Hermes Agent in Production (DRAFT).
 *
 * Four lessons. Generated from the verified course (screenshare-recorder, lessons/hermes-production): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const HERMES_PRODUCTION_COURSE_SLUG = "hermes-agent-in-production";

export const hermesProductionLessons = [
  {
    title: "When Hermes stops answering: a troubleshooting order",
    slug: "when-hermes-stops-answering-a-troubleshooting-order",
    description: "An agent and its morning job stop answering. A one-shot prompt waits, then Hermes gives up on purpose: the provider has been unresponsive for several attempts in a row. Follow four checks in a fixed order. First, what Hermes says: its log names stale streams, no chunk of an answer within the limit (here not even the first one), and the limit behind them, nine hundred seconds by default for a local provider. Second, the provider without Hermes: it lists its model, yet a short chat request times out with zero bytes, while Ollama answers the same request at once. Third, the scheduler: the lab's gateway runs, so the job can fire on schedule; its last run failed with the same message, and after the fix it runs again now. Fourth, the memory that decides how fast a local model answers. `bin/lab verify unresponsive` proves it. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "hermes -p lab -z \"Reply with the single word: ready\"\nhermes -p lab logs errors | grep -o 'Stream stale.*received' | uniq -c\nhermes -p lab config get agent.local_stream_stale_timeout\nhermes -p lab config get model.base_url\ncurl -s -m 5 127.0.0.1:11435/v1/models; echo\ncurl -sS -m 15 127.0.0.1:11435/v1/chat/completions -d @ask.json\ncurl -s 127.0.0.1:11434/v1/chat/completions -d @ask.json | grep -o '\"content\":\"[^\"]*\"'\nhermes -p lab config set model.base_url http://127.0.0.1:11434/v1\nhermes -p lab cron status | grep -E 'Scheduler|Gateway'\nhermes -p lab cron list | grep -o 'error: .*attempts'\nhermes -p lab cron run morning-report | grep -v 'Next run'\ncat reports/morning.md; echo\nollama ps | grep -E '^NAME|^gemma4-hermes'\nmemory_pressure | tail -1\nbin/lab verify unresponsive",
      },
    ],
    resources: [
      {
        title: "Lab files: hermes-ops (zip)",
        url: "https://www.copypastelearn.com/downloads/hermes-ops.zip",
      },
      {
        title: "Hermes Agent docs: API timeouts and stale streams",
        url: "https://hermes-agent.nousresearch.com/docs/user-guide/configuration#api-timeouts",
      },
      {
        title: "Hermes Agent docs: cron troubleshooting",
        url: "https://hermes-agent.nousresearch.com/docs/guides/cron-troubleshooting",
      },
      {
        title: "Hermes Agent docs: profiles",
        url: "https://hermes-agent.nousresearch.com/docs/user-guide/profiles",
      },
      {
        title: "Luca Berton: Hermes Agent troubleshooting",
        url: "https://lucaberton.com/blog/hermes-agent-troubleshooting/",
      },
      {
        title: "Luca Berton: provider unresponsive and stale streams",
        url: "https://lucaberton.com/blog/hermes-agent-ollama-provider-unresponsive-stale-stream/",
      },
    ],
  },
  {
    title: "Hermes on Kubernetes",
    slug: "hermes-on-kubernetes",
    description: "Deploy the official Hermes image on a kind cluster: a volume claim for everything Hermes keeps, a first config file that points at the local model, a Deployment with the strategy Recreate, so that an upgrade never runs two gateways on one volume, an init container that makes the data folder writable only by its owner, because Hermes refuses one that others can write, a startup and a liveness probe on the health endpoint, and memory limits. The API key goes into a Secret. A prompt from inside the pod is answered by the model on the Mac, and a scheduled job is saved on the volume. Then upgrade from v0.23.6 to v1.0.0 by changing one tag: the new release runs, and the job is still there. `bin/lab verify kubernetes` proves it.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat k8s/config.yaml\ncat k8s/deployment.yaml\nkubectl create secret generic hermes --from-literal=API_SERVER_KEY=$(openssl rand -hex 16)\nkubectl apply -f k8s/\nkubectl rollout status deployment/hermes\nkubectl exec deploy/hermes -- hermes -z \"Reply with the single word: ready\"\nkubectl exec deploy/hermes -- hermes cron create \"0 7 * * *\" \\\n  \"Reply with the word ok.\" --name morning-report | grep -v 'Next run'\nsed -i '' 's/v0.23.6/v1.0.0/' k8s/deployment.yaml\nkubectl diff -f k8s/deployment.yaml | grep '^[-+] *image:'\nkubectl apply -f k8s/deployment.yaml\nkubectl rollout status deployment/hermes\nkubectl exec deploy/hermes -- hermes --version | head -1\nkubectl exec deploy/hermes -- hermes cron list | grep Name\nbin/lab verify kubernetes",
      },
    ],
    resources: [
      {
        title: "Lab files: hermes-ops (zip)",
        url: "https://www.copypastelearn.com/downloads/hermes-ops.zip",
      },
      {
        title: "Hermes Agent image on Docker Hub",
        url: "https://hub.docker.com/r/nousresearch/hermes-agent",
      },
      {
        title: "Kubernetes: Deployments",
        url: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/",
      },
      {
        title: "Kubernetes: Secrets",
        url: "https://kubernetes.io/docs/concepts/configuration/secret/",
      },
      {
        title: "Kubernetes: persistent volumes",
        url: "https://kubernetes.io/docs/concepts/storage/persistent-volumes/",
      },
      {
        title: "Kubernetes: init containers",
        url: "https://kubernetes.io/docs/concepts/workloads/pods/init-containers/",
      },
    ],
  },
  {
    title: "Memory, cron and fallbacks on a small machine",
    slug: "memory-cron-and-fallbacks-on-a-small-machine",
    description: "Measure what a Hermes agent needs: its gateway takes a few hundred megabytes, every fresh session sends some thirty kilobytes of instructions and tool schemas, and the model takes about ten gigabytes with the 64K context Hermes requires. The primary provider, a larger model on another server, hangs. Add a fallback chain to the small local model: the prompt answers after the primary's stale attempts, the log shows the switch, and the unpinned morning job succeeds on the fallback too. Learn why every turn still waits for a dead primary, and why a pinned job never falls back. Then add a watch job that runs a script without any model and speaks up only after a fallback or when memory runs low. `bin/lab verify fallbacks` proves it.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab status\nhermes -p lab prompt-size | grep -E 'System prompt total|Tool schemas'\nollama list | grep hermes\nollama ps | grep -E '^NAME|^gemma4-hermes'\ncat fallback.json\nhermes -p lab config set fallback_providers \"$(cat fallback.json)\"\nhermes -p lab fallback list\nhermes -p lab -z \"Reply with the single word: ready\"\nhermes -p lab logs | grep -o 'Fallback activated.*'\nhermes -p lab cron run morning-report | grep -v 'Next run'\ncat watch.sh\ncp watch.sh ~/.hermes/profiles/lab/scripts/\nhermes -p lab cron create 'every 15m' --no-agent --script watch.sh \\\n  --name watch | grep -v 'Next run'\nhermes -p lab cron run watch | grep -v 'Next run'\ngrep -h 'fallback:' ~/.hermes/profiles/lab/cron/output/*/*.md\nbin/lab verify fallbacks",
      },
    ],
    resources: [
      {
        title: "Lab files: hermes-ops (zip)",
        url: "https://www.copypastelearn.com/downloads/hermes-ops.zip",
      },
      {
        title: "Hermes Agent docs: fallback providers",
        url: "https://hermes-agent.nousresearch.com/docs/user-guide/features/fallback-providers",
      },
      {
        title: "Hermes Agent docs: cron",
        url: "https://hermes-agent.nousresearch.com/docs/user-guide/features/cron",
      },
      {
        title: "Hermes Agent docs: script-only cron jobs",
        url: "https://hermes-agent.nousresearch.com/docs/guides/cron-script-only",
      },
    ],
  },
  {
    title: "Updates and backups",
    slug: "updates-and-backups",
    description: "Back up a Hermes agent on Kubernetes with its own command, copy the zip out of the cluster, and see what it holds: the configuration, the sessions, the jobs and the `.env` file where Hermes keeps the keys you save with it, so the backup is stored like a secret. The API key that comes from the Kubernetes Secret is not in it and needs its own backup. Upgrade to a new release with one changed tag. Then an accident removes the morning job, and you run the restore drill: Hermes refuses to import while a gateway owns its data, so the gateway goes to zero, a maintenance pod on the same volume imports the backup, and the gateway comes back with the job restored. `bin/lab verify upgrade` proves it.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl exec deploy/hermes -- hermes backup -o /tmp/before-v1.zip | head -4\nkubectl exec deploy/hermes -- cat /tmp/before-v1.zip > before-v1.zip\nunzip -Z1 before-v1.zip | grep -E '^(config.yaml|state.db|.env|cron/jobs.json)$'\nsed -i '' 's/v0.23.6/v1.0.0/' k8s/deployment.yaml && kubectl apply -f k8s/deployment.yaml\nkubectl rollout status deployment/hermes\nkubectl exec deploy/hermes -- hermes --version | head -1\nkubectl exec deploy/hermes -- hermes cron remove morning-report\nkubectl scale deployment/hermes --replicas=0\nkubectl apply -f k8s/maintenance/restore.yaml\nkubectl wait --for=condition=Ready pod/restore\nkubectl cp before-v1.zip restore:/tmp/before-v1.zip\nkubectl exec restore -- hermes import -f /tmp/before-v1.zip | grep -E 'complete|kept'\nkubectl delete pod restore && kubectl scale deployment/hermes --replicas=1\nkubectl rollout status deployment/hermes\nkubectl exec deploy/hermes -- hermes cron list | grep Name\nbin/lab verify upgrade",
      },
    ],
    resources: [
      {
        title: "Lab files: hermes-ops (zip)",
        url: "https://www.copypastelearn.com/downloads/hermes-ops.zip",
      },
      {
        title: "Hermes Agent releases",
        url: "https://github.com/NousResearch/hermes-agent/releases",
      },
      {
        title: "Hermes Agent docs: hermes backup (CLI reference)",
        url: "https://hermes-agent.nousresearch.com/docs/reference/cli-commands#hermes-backup",
      },
      {
        title: "Hermes Agent docs: backup and transfer",
        url: "https://hermes-agent.nousresearch.com/docs/user-guide/backup-and-transfer",
      },
    ],
  },
];

export async function seedHermesProductionCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: HERMES_PRODUCTION_COURSE_SLUG },
    update: {},
    create: {
      title: "Hermes Agent in Production",
      slug: HERMES_PRODUCTION_COURSE_SLUG,
      description:
        "Hermes Agent is easy to start on a laptop. Keeping it answering is another job: one morning the agent replies that the provider has been unresponsive, a scheduled job has failed for a week without anyone noticing, or an upgrade leaves you wondering whether your sessions and jobs survived. This course takes the agent from \"it runs\" to \"it keeps running, and I can fix it\".\n\nIt starts with a fixed troubleshooting order that you can use on any Hermes install: read what Hermes says and what its log says, ask the provider directly without Hermes in between, check the scheduler that runs the jobs, and check the memory that decides how fast a local model answers. Then you run Hermes on Kubernetes from the official image, with its key in a Secret, its state on a volume and health probes, and you upgrade it by changing one tag. Finally you size the machine, give the agent and its jobs a fallback provider, watch it with a job that needs no model, and practise the part most backups never get: a restore.\n\nEverything runs on your own machine, with a local model served by Ollama: no account, no API key, no cost per answer. The starter repository, hermes-ops, holds `bin/lab`, which prepares each lesson with `bin/lab start <scenario>` and checks its result with `bin/lab verify <scenario>`. On the Mac the lab works in a Hermes profile of its own, `lab`, which it installs with its own configuration, keys, sessions, logs and jobs, and a gateway of its own from its first moment, so the lab never changes your other profiles, your own gateway never serves it, and the lab never starts or stops yours. In the Kubernetes lessons it uses a kind cluster of its own, `hermes`, and stops if a cluster of that name exists that it did not create. If you already have a profile named `lab`, `bin/lab` stops and asks you to rename it first. `bin/lab reset` resets only that profile, and the lab never deletes a backup or an export that you write into the starter folder. To show a provider that hangs without waiting for a real outage, the lab ships a stand-in that accepts requests and never answers.\n\nThe lessons were verified with Hermes Agent v0.23.1 (the official installer) on the Mac, the official image `nousresearch/hermes-agent` at v0.23.6 and v1.0.0 on a kind cluster (kind v0.33.0, Kubernetes 1.37), and Ollama with gemma4:e4b at a 64K context. The narration is a synthetic voice. A final assessment and a hands-on lab, the rescue of an agent whose provider hangs, close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "AI_HOMELAB",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/hermes-agent-in-production.svg",
      outcomes: [
        "Read Hermes' stale-stream messages, in its answer and in its log, and what its limits mean for a local provider",
        "Tell a provider problem from a Hermes problem with one direct request to the provider",
        "Check the scheduler that runs the jobs, read a job's last error, and run it again now",
        "Read the memory a local model needs, and what happens when the machine runs short",
        "Deploy the official Hermes image on Kubernetes with a Secret, a volume for its state, and health probes",
        "Upgrade Hermes on Kubernetes by changing the image tag, and keep its state across the upgrade",
        "Size the machine: what Hermes itself needs, and what the model and its context need",
        "Give the agent and its scheduled jobs a fallback provider, and know when a job does not fall back",
        "Watch for fallbacks and low memory with a scheduled script that needs no model",
        "Back up Hermes with its own command, and restore the backup the way Hermes requires",
      ],
      prerequisites: [
        "Hermes Agent, from the official installer",
        "Ollama with the model `gemma4-hermes`, the name the starter's files use: gemma4:e4b with a 64K context, about 10 GB of memory. Create it once: `ollama pull gemma4:e4b`, then `printf 'FROM gemma4:e4b\\nPARAMETER num_ctx 65536\\n' > Modelfile` and `ollama create gemma4-hermes -f Modelfile`. In the starter folder, `bin/lab preflight` checks it.",
        "For the Kubernetes lessons: Colima with about 4 CPUs, 8 GB of memory and 10 GB of free disk for its VM (the two Hermes images), kind 0.33 or newer, kubectl 1.37. The first config file points the pod at `http://192.168.5.2:11434/v1`, the address where pods on Colima reach Ollama on the Mac; only Colima was tested. With Docker Desktop, change `base_url` in `k8s/config.yaml` to `http://host.docker.internal:11434/v1` before you apply it. The lessons type kubectl without `--context`: before each one, check that `kubectl config current-context` prints `kind-hermes` (`bin/lab start` and `bin/lab verify` stop if it does not).",
        "A Mac with curl and Python 3: the lessons were verified on macOS. The upgrade step uses macOS's `sed -i ''` (with GNU sed, type `sed -i 's/v0.23.6/v1.0.0/' k8s/deployment.yaml`), and lesson 1 reads free memory with `memory_pressure` (on Linux, `free -h`)",
        "Internet access the first time: the model, the installer and the two Hermes images are downloaded once",
        "Basic Hermes use (a prompt, the config file) and basic kubectl (get, apply, rollout)",
      ],
      estimatedDuration: 19,
    },
  });

  for (const lessonData of hermesProductionLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${hermesProductionLessons.length} lessons`);
}
