/**
 * Docker Troubleshooting: Break It, Read It, Fix It (DRAFT).
 *
 * Eight lessons. Generated from the verified course (screenshare-recorder, lessons/docker-troubleshooting): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const DOCKER_TROUBLESHOOTING_COURSE_SLUG = "docker-troubleshooting";

export const dockerTroubleshootingLessons = [
  {
    title: "Mounts that fail: read-only file system, device or resource busy",
    slug: "mounts-that-fail-read-only-file-system-device-or-resource-busy",
    description: "`bin/lab break mounts` applies a hardening release: the web front runs with a read-only file system, and the api's start script empties its spool folder first. Both containers keep restarting. Read the status, then nginx's own line in the log, read-only file system, and the container's state with `docker inspect`: a read-only root and no tmpfs mount. Keep the hardening and give nginx two tmpfs mounts. Then read the api's log, resource busy, and its mounts: the spool folder is a volume's mount point, which a process may empty but never remove or replace. Empty it with find instead of removing it, and prove both fixes with a request through the web front and `bin/lab verify mounts`. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "compose.override.yaml",
        language: "yaml",
        code: "# Release 1.4: hardening. Nothing in the web front's image may change at run time.\nservices:\n  web:\n    read_only: true\n    tmpfs:\n      - /var/cache/nginx\n      - /run",
      },
      {
        label: "api/start.sh",
        language: "bash",
        code: "#!/bin/sh\n# Start the api with an empty spool folder.\nset -e\nfind /app/spool -mindepth 1 -delete\nexec python /app/api.py",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break mounts\ndocker compose ps -a --format 'table {{.Service}}\\t{{.Status}}'\ncurl -sS localhost:8580\ndocker compose logs --no-log-prefix web | grep -m1 '^nginx:'\ndocker inspect -f '{{.HostConfig.ReadonlyRootfs}} {{.HostConfig.Tmpfs}}' shop-web-1\ncat compose.override.yaml\ndocker compose up -d web\ncurl -s localhost:8580\ncurl -s -o /dev/null -w '%{http_code}\\n' localhost:8580/api/visits\ndocker compose logs --no-log-prefix --tail 2 api\ndocker inspect -f '{{json .Mounts}}' shop-api-1 | jq '.[] | {Type, Source, Destination, RW}'\ncat api/start.sh\ndocker compose up -d --build --wait api\ncurl -s localhost:8580/api/visits\nbin/lab verify mounts",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: bind mounts",
        url: "https://docs.docker.com/engine/storage/bind-mounts/",
      },
      {
        title: "Docker docs: volumes",
        url: "https://docs.docker.com/engine/storage/volumes/",
      },
    ],
  },
  {
    title: "Why did my container stop? Exit codes 1, 126, 127, 137, 139",
    slug: "why-did-my-container-stop-exit-codes-1-126-127-137-139",
    description: "`bin/lab break exit-codes` gives the api a setting with a note inside its quotes, and makes the visit report run with every start, from a new script. The api restarts with exit code 1: its log names the setting, and `docker compose config` shows that the note is part of the value. The report stays Created: it never started, so its state holds the exit code 126 and the reason, permission denied. Restore the execute bit, meet the next code, 127, curl not found in an Alpine image, and add curl to the image. Two one-line containers show 139, a segmentation fault, and 137, a kill, and the rule behind them: a code above 128 is usually 128 plus the number of the signal that killed the process. Prove it with `bin/lab verify exit-codes`. The video reads the execute bit with the macOS form, `stat -f '%Sp %N' report/report.sh`; on Linux and WSL2 type `stat -c '%A %n' report/report.sh`.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "compose.override.yaml",
        language: "yaml",
        code: "# Release 1.5: the visit report runs with every start.\nservices:\n  api:\n    environment:\n      CACHE_PORT: \"6379\"\n  report:\n    profiles: !reset []",
      },
      {
        label: "report/Dockerfile",
        language: "text",
        code: "# The visit report: one shell script on Alpine, with curl.\nFROM alpine:3.25.0\nRUN apk add --no-cache curl\nCOPY report.sh /app/report.sh\nENTRYPOINT [\"/app/report.sh\"]",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break exit-codes\ndocker compose ps -a --format 'table {{.Service}}\\t{{.Status}}'\ndocker compose logs --no-log-prefix --tail 1 api\ndocker compose config --format json | jq .services.api.environment\ndocker compose up -d api\ndocker inspect -f '{{.State.ExitCode}} {{.State.Error}}' shop-report-1\nstat -f '%Sp %N' report/report.sh\nchmod +x report/report.sh\ndocker compose up -d --build report\ndocker compose ps -a --format 'table {{.Service}}\\t{{.Status}}'\ndocker compose logs --no-log-prefix report\ndocker compose up -d --build report\ndocker compose logs --no-log-prefix report\ndocker run --rm python:3.13.18-alpine3.25 \\\n  python -X faulthandler -c 'import ctypes; ctypes.string_at(0)'; echo \"exit code $?\"\ndocker run --rm alpine:3.25.0 \\\n  sh -c 'sleep 30 & kill -KILL $!; wait $!'; echo \"exit code $?\"\nbin/lab verify exit-codes",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: docker container inspect",
        url: "https://docs.docker.com/reference/cli/docker/container/inspect/",
      },
      {
        title: "Docker docs: docker container logs",
        url: "https://docs.docker.com/reference/cli/docker/container/logs/",
      },
    ],
  },
  {
    title: "Killed: OOM, signals, stop timeouts, cgroup v2 limits",
    slug: "killed-oom-signals-stop-timeouts-cgroup-v2-limits",
    description: "`bin/lab break killed` makes the api preload 96 MiB inside a 64 MiB memory limit, and gives it a new start script. The api restarts with exit code 137 and a log that stops in the middle of the start. The state says OOMKilled, and Docker's own events count the kills. Raise the limit, then read it from `docker stats` and from the cgroup v2 file memory.max inside the container. Then time a stop: ten seconds, and 137 again, without OOMKilled. Process 1 is the shell of the start script, which ignores SIGTERM. Exec the program, measure a stop under a second, and prove it with `bin/lab verify killed`.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "compose.override.yaml",
        language: "yaml",
        code: "# Release 1.6: the api preloads its product list, inside a memory limit.\nservices:\n  api:\n    environment:\n      WARMUP_MB: \"96\"\n    deploy:\n      resources:\n        limits:\n          memory: 192M",
      },
      {
        label: "api/start.sh",
        language: "bash",
        code: "#!/bin/sh\n# Start the api, and say so in the log first.\nset -e\necho \"starting the api, cache at $CACHE_HOST:$CACHE_PORT\"\nexec python /app/api.py",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break killed\ndocker compose ps -a --format 'table {{.Service}}\\t{{.Status}}'\ndocker compose logs --no-log-prefix --tail 2 api\ndocker inspect shop-api-1 \\\n  -f 'exit={{.State.ExitCode}} oom={{.State.OOMKilled}} limit={{.HostConfig.Memory}}'\ndocker events --since 2m --until 0s --filter container=shop-api-1 \\\n  --filter event=oom --filter event=die \\\n  --format '{{.Action}} {{index .Actor.Attributes \"exitCode\"}}' | sort | uniq -c\ndocker compose up -d --wait api\ndocker stats --no-stream --format 'table {{.Name}}\\t{{.MemUsage}}' shop-api-1\ndocker compose exec api cat /sys/fs/cgroup/memory.max\ntime docker compose stop api\ndocker inspect -f 'exit={{.State.ExitCode}} oom={{.State.OOMKilled}}' shop-api-1\ndocker compose start api\ndocker compose exec api ps -o pid,args\ndocker compose up -d --build --wait api\ntime docker compose stop api\ndocker inspect -f 'exit={{.State.ExitCode}} oom={{.State.OOMKilled}}' shop-api-1\ndocker compose start api\nbin/lab verify killed",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: resource constraints",
        url: "https://docs.docker.com/engine/containers/resource_constraints/",
      },
      {
        title: "Docker docs: docker container stop",
        url: "https://docs.docker.com/reference/cli/docker/container/stop/",
      },
    ],
  },
  {
    title: "Entrypoint not found, exec format error (arm64 and amd64)",
    slug: "entrypoint-not-found-exec-format-error-arm64-and-amd64",
    description: "`bin/lab break entrypoint` applies a release that came from two machines. The api restarts with exit code 255 and \"exec /app/start.sh: no such file or directory\", for a script that is in the image: `file` and `od` show Windows line endings, and the kernel looks for an interpreter called /bin/sh with a carriage return. Strip them. The report stops with exec format error: its image was built for another CPU, which `docker image ls --tree` shows next to the engine's own platform. Build one image for linux/amd64 and linux/arm64 with buildx, see the engine pick its own platform, and prove it with `bin/lab verify entrypoint`.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break entrypoint\ndocker compose ps -a --format 'table {{.Service}}\\t{{.Status}}'\ndocker compose logs --no-log-prefix --tail 1 api\nfile api/start.sh\nhead -1 api/start.sh | od -c\nperl -pi -e 's/\\r$//' api/start.sh\nfile api/start.sh\ndocker compose up -d --build --wait api\ndocker compose run --rm report\ndocker image ls --tree shop-report:1.0\ndocker version --format '{{.Server.Os}}/{{.Server.Arch}}'\ndocker buildx build --platform linux/amd64,linux/arm64 -t shop-report:1.0 report\ndocker image ls --tree shop-report:1.0\ndocker compose run --rm report\nbin/lab verify entrypoint",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: Dockerfile reference",
        url: "https://docs.docker.com/reference/dockerfile/",
      },
      {
        title: "Docker docs: multi-platform builds",
        url: "https://docs.docker.com/build/building/multi-platform/",
      },
    ],
  },
  {
    title: "Compose: env_file not found, orphan containers, up timeout",
    slug: "compose-env-file-not-found-orphan-containers-up-timeout",
    description: "`bin/lab break compose` prepares a release while the shop still runs the old one, and the deploy, `docker compose up -d --wait`, fails. First on an env file that each machine must create from its example. Then with a warning about an orphan container and the error \"dependency failed to start\": the api is unhealthy. Read the health check's last answers from its state, compare the port it asks with the port the api listens on, fix the check, and deploy again with `--remove-orphans`. Prove it with `bin/lab verify compose`.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "compose.override.yaml",
        language: "yaml",
        code: "# Release 1.7: settings per machine, a health check, and the front waits for a healthy api.\nservices:\n  api:\n    env_file: ./api/.env.local\n    healthcheck:\n      test: [\"CMD\", \"wget\", \"-qO-\", \"http://127.0.0.1:8000/api/health\"]\n      interval: 2s\n      retries: 3\n  web:\n    depends_on:\n      api:\n        condition: service_healthy",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break compose\ndocker compose up -d --wait\nls -1A api\ncp api/.env.example api/.env.local\ndocker compose up -d --wait\ndocker compose ps -a --format 'table {{.Service}}\\t{{.Status}}'\ndocker inspect -f '{{json .State.Health}}' shop-api-1 \\\n  | jq '.Status, .Log[-1].Output'\ndocker compose config --format json | jq -c .services.api.healthcheck.test\ndocker compose logs --no-log-prefix api | grep listening\ndocker compose up -d --wait --remove-orphans\ndocker compose ps -a --format 'table {{.Service}}\\t{{.Status}}'\ncurl -s localhost:8580/api/config\nbin/lab verify compose",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: Compose services reference",
        url: "https://docs.docker.com/reference/compose-file/services/",
      },
      {
        title: "Docker docs: docker compose up",
        url: "https://docs.docker.com/reference/cli/docker/compose/up/",
      },
    ],
  },
  {
    title: "Networks: network not found, DNS between containers, port in use",
    slug: "networks-network-not-found-dns-between-containers-port-in-use",
    description: "`bin/lab break networks` prepares a release while the shop's address shows an old preview. The deploy fails on an external network that nobody created: create it. Then on a published port that another container holds: find it with a filter on the published port, and remove the forgotten preview. The deploy passes, and the api cannot resolve the name of its cache: `docker network inspect` shows that they share no network. Put the api on both networks, keep the cache out of the front's reach, and prove it with `bin/lab verify networks`.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: "compose.override.yaml",
        language: "yaml",
        code: "# Release 1.8: the front joins the reverse proxy's network; the cache moves to a backend network.\nservices:\n  web:\n    networks: [default, edge]\n  api:\n    networks: [default, backend]\n  cache:\n    networks: [backend]\nnetworks:\n  edge:\n    external: true\n  backend: {}",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break networks\ncurl -s localhost:8580\ndocker compose up -d --wait\ndocker network ls --format '{{.Name}}'\ndocker network create edge\ndocker compose up -d --wait\ndocker ps --filter publish=8580 \\\n  --format 'table {{.Names}}\\t{{.Image}}\\t{{.Status}}'\ndocker rm -fv shop-preview\ndocker compose up -d --wait\ncurl -s localhost:8580/api/visits\ndocker network inspect shop_default shop_backend \\\n  -f '{{.Name}}: {{range .Containers}}{{.Name}} {{end}}'\ndocker compose up -d --wait\ncurl -s localhost:8580/api/visits\nbin/lab verify networks",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: networking overview",
        url: "https://docs.docker.com/engine/network/",
      },
      {
        title: "Docker docs: networking in Compose",
        url: "https://docs.docker.com/compose/how-tos/networking/",
      },
    ],
  },
  {
    title: "Builds: buildx not found, context canceled, apt-get fails inside a build",
    slug: "builds-buildx-not-found-context-canceled-apt-get-fails-inside-a-build",
    description: "`bin/lab break builds` moves the api to a Debian base image with curl for a health check. Check that the CLI finds the buildx plugin, and see what a fresh setup sees when it does not. Read the first error of the failed build: apt-get could not locate the package, because the image ships without package lists. Update and install in one RUN step. Stop a build while apt-get runs and read context canceled: never the cause, but a build stopped from outside. Then find 140 MB of test data in the image, keep it out with .dockerignore, and prove it with `bin/lab verify builds`.",
    sortOrder: 6,
    codeSnippets: [
      {
        label: "api/Dockerfile",
        language: "text",
        code: "# The shop's api on Debian, with curl for its health check.\nFROM python:3.13.18-slim-trixie\nRUN apt-get update \\\n && apt-get install -y --no-install-recommends curl \\\n && rm -rf /var/lib/apt/lists/*\nWORKDIR /app\nRUN useradd --uid 10001 --no-create-home shop && mkdir spool && chown 10001 . spool\nCOPY . .\nUSER 10001\nEXPOSE 8000\nENTRYPOINT [\"/app/start.sh\"]",
      },
      {
        label: "api/.dockerignore",
        language: "text",
        code: "testdata/",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break builds\ndocker buildx version\nDOCKER_CONFIG=$(mktemp -d) docker buildx version\njq .cliPluginsExtraDirs ~/.docker/config.json\ndocker compose build api\ndocker build -t shop-api:1.0 api\ndocker compose build api\ndocker image ls --tree shop-api:1.0\ndu -sh api/testdata\ndocker compose build api\ndocker image ls --tree shop-api:1.0\ndocker compose up -d --wait api\nbin/lab verify builds",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: BuildKit",
        url: "https://docs.docker.com/build/buildkit/",
      },
      {
        title: "Docker docs: build context and .dockerignore",
        url: "https://docs.docker.com/build/concepts/context/",
      },
      {
        title: "Docker docs: build cache",
        url: "https://docs.docker.com/build/cache/",
      },
    ],
  },
  {
    title: "Pulls that fail: not found, access denied, TLS handshake timeout",
    slug: "pulls-that-fail-not-found-access-denied-tls-handshake-timeout",
    description: "`bin/lab break image-pulls` prepares a release that takes every image from somewhere new. Pull them all at once with `--ignore-pull-failures`, and read the end of each line: a tag that does not exist, an image name without its registry host that Docker Hub denies, and a mirror that accepts the connection and never answers TLS. Learn how far a pull got from each network error. Fix the names, log in to the company registry with the password on standard input, deploy, and prove it with `bin/lab verify image-pulls`.",
    sortOrder: 7,
    codeSnippets: [
      {
        label: "compose.override.yaml",
        language: "yaml",
        code: "# Release 2.0: every image from somewhere new.\nservices:\n  web:\n    image: nginx:1.29.8-alpine\n  api:\n    image: localhost:5055/shop/api:1.4\n    build: !reset null\n  report:\n    image: localhost:5055/shop/report:1.4\n    build: !reset null",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break image-pulls\ndocker compose --progress plain --profile jobs pull --ignore-pull-failures\ncat compose.override.yaml\ndocker compose --progress plain --profile jobs pull --ignore-pull-failures\ndocker login localhost:5055 -u shop --password-stdin < registry/password\ndocker compose --progress plain --profile jobs pull --ignore-pull-failures\ndocker compose up -d --wait\ncurl -s localhost:8580/api/visits\ndocker compose run --rm report\nbin/lab verify image-pulls",
      },
    ],
    resources: [
      {
        title: "Lab files: docker-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/docker-practice-starter.zip",
      },
      {
        title: "Docker docs: docker image pull",
        url: "https://docs.docker.com/reference/cli/docker/image/pull/",
      },
      {
        title: "Docker docs: docker login",
        url: "https://docs.docker.com/reference/cli/docker/login/",
      },
      {
        title: "Docker docs: daemon proxy configuration",
        url: "https://docs.docker.com/engine/daemon/proxy/",
      },
    ],
  },
];

export async function seedDockerTroubleshootingCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: DOCKER_TROUBLESHOOTING_COURSE_SLUG },
    update: {},
    create: {
      title: "Docker Troubleshooting: Break It, Read It, Fix It",
      slug: DOCKER_TROUBLESHOOTING_COURSE_SLUG,
      description:
        "Docker tells you why a container stopped, but it tells you in several places: a status column, the log of a container that already ended, the state that `docker inspect` keeps, and the project as Docker Compose reads it. This course reads them in a fixed order. Each of the eight lessons breaks a small shop app on purpose with `bin/lab break <scenario>`, reads every container failure in the same order (status, logs, state, then the configuration) and every failed deploy, build or pull from the errors it prints, fixes the cause, and proves the fix with `bin/lab verify <scenario>`.\n\nEverything runs on your own machine, in Docker: a Compose project with a web front on nginx, an api in Python built from its own Dockerfile, a Redis cache, a report job on Alpine, and a local registry with a login. The starter repository, docker-practice-starter, builds and starts all of it with `bin/lab up`. No account, no cloud, no cost. The lessons use Docker Engine 29.5 with the containerd image store, Docker Compose 5.8 and buildx 0.39.\n\nSome fixes are decisions more than commands: which hardening to keep, which orphan container may go, when a memory limit is too low and when the program is the problem, and which address to fix when a pull times out. A final assessment and a hands-on lab with three faults at once close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "FOUNDATIONS",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/docker-troubleshooting.svg",
      outcomes: [
        "Read any container failure in the same order: status, logs, state, then the configuration",
        "Keep a read-only container and give it tmpfs folders, and empty a mount point instead of removing it",
        "Read the exit codes 1, 126, 127, 137 and 139, and find the cause when a container never started",
        "Tell a container killed for memory from a stop that ran out of time, and make process 1 the program",
        "Find the line ending that hides a script's interpreter, and build one image for arm64 and amd64",
        "Read a failed Compose deploy: a missing env file, an unhealthy dependency, an orphan container",
        "Fix a missing external network, a published port held by another container, and a name that does not resolve",
        "Read the first error of a failed build, fix apt-get inside a build, and know what context canceled means",
        "Tell the three kinds of failed pulls apart, fix image names, and log in to a registry without the password on screen",
      ],
      prerequisites: [
        "Docker with Docker Compose 2.24 or newer and buildx (Docker Desktop, Colima, or Docker Engine on Linux), with about 2 CPUs and 4 GB of memory for it",
        "The containerd image store turned on: the default on fresh installs of Docker Engine 29 and Docker Desktop, but an engine upgraded from an earlier version keeps the classic store. Lesson 4 builds one image for two CPUs, which the classic store cannot hold. `docker info -f '{{.DriverStatus}}'` shows io.containerd.snapshotter.v1 when the store is on",
        "jq, curl and Python 3.7 or newer",
        "macOS, Linux or Windows with WSL2",
        "Basic Docker: run, ps, logs and compose up",
      ],
      estimatedDuration: 39,
    },
  });

  for (const lessonData of dockerTroubleshootingLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${dockerTroubleshootingLessons.length} lessons`);
}
