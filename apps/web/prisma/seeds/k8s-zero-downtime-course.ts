/**
 * Deploy Without Downtime on Kubernetes (DRAFT).
 *
 * Six lessons. Generated from the verified course (screenshare-recorder, lessons/k8s-zero-downtime): the code snippets are
 * the commands of each lesson, copied as they are typed on camera. Nothing here is published: the course and its lessons
 * are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the videos,
 * transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const K8S_ZERO_DOWNTIME_COURSE_SLUG = "deploy-without-downtime-on-kubernetes";

export const k8sZeroDowntimeLessons = [
  {
    title: "Graceful shutdown: SIGTERM, preStop, grace period",
    slug: "graceful-shutdown-sigterm-prestop-grace-period",
    description: "A rolling restart of the api, by the book, loses requests under a steady load: 502s from nginx and requests that never get an answer. See why: when a pod is deleted, the kubelet sends SIGTERM at the same moment the pod leaves its Service, and the nodes still send it requests for a moment. Read the api's own SIGTERM handler and its grace period, then add a preStop sleep, with the kubelet's own sleep action, and a grace period that covers it. The same restart, under the same load, loses nothing. `bin/lab verify graceful` proves it. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/load start 40\nkubectl rollout restart deployment/api\nkubectl rollout status deployment/api\nbin/load result\ngrep -n -A4 'def stop' shop/api/api.py\nkubectl get deployment api -o yaml | grep -E 'terminationGrace|preStop'\ncat zero-downtime/graceful-api.yaml\nkubectl patch deployment api --patch-file zero-downtime/graceful-api.yaml\nkubectl rollout status deployment/api\nbin/load start 40\nkubectl rollout restart deployment/api\nkubectl rollout status deployment/api\nbin/load result\nbin/lab verify graceful",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: termination of pods",
        url: "https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/",
      },
      {
        title: "Kubernetes: container lifecycle hooks",
        url: "https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/",
      },
    ],
  },
  {
    title: "Probes that help instead of hurt",
    slug: "probes-that-help-instead-of-hurt",
    description: "Version two of the api warms up for twelve seconds before it listens, and the api has no probes. Release it under load and count hundreds of 502s: without a readiness probe, a pod gets requests as soon as it starts. Add a readiness probe and release again without one failure. Then watch a liveness probe copied from an example restart the new pod again and again during its warm-up, read its events, and fix it with a startup probe. `bin/lab verify probes` proves it.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get deployment api -o custom-columns=READY:..readinessProbe,LIVE:..livenessProbe\nbin/load start 45\nkubectl patch deployment api --patch-file zero-downtime/probes/v2.yaml\nkubectl rollout status deployment/api\nbin/load result\ncat zero-downtime/probes/readiness.yaml\nbin/load start 45\nkubectl patch deployment api --patch-file zero-downtime/probes/readiness.yaml\nkubectl rollout status deployment/api\nbin/load result\ncat zero-downtime/probes/liveness.yaml\nkubectl patch deployment api --patch-file zero-downtime/probes/liveness.yaml\nsleep 20\nkubectl get pods -l app=api\nkubectl get events -o custom-columns=MESSAGE:.message | grep -m1 'failed liveness'\ncat zero-downtime/probes/startup.yaml\nbin/load start 45\nkubectl patch deployment api --patch-file zero-downtime/probes/startup.yaml\nkubectl rollout status deployment/api\nbin/load result\nbin/lab verify probes",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: liveness, readiness and startup probes",
        url: "https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/",
      },
      {
        title: "Kubernetes: configure probes",
        url: "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/",
      },
    ],
  },
  {
    title: "Rolling updates, PodDisruptionBudgets and node drains",
    slug: "rolling-updates-poddisruptionbudgets-and-node-drains",
    description: "Read what the api's rollout settings do, then drain the node that runs every pod of the shop, under load: both api pods are evicted at once, and the cache restarts. Give web a second replica and every part of the shop a PodDisruptionBudget, and drain the other worker: the drain waits until each replacement is ready, gives up on the cache, whose single pod allows no eviction, and loses no request. `bin/lab verify drain` proves it.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get deployment api -o jsonpath='{.spec.strategy}{\"\\n\"}'\nkubectl get pods -o custom-columns=POD:.metadata.name,NODE:.spec.nodeName\nbin/load start 40\nkubectl drain practice-worker --ignore-daemonsets\nbin/load result\nkubectl uncordon practice-worker\ncat zero-downtime/rollout/budgets.yaml\nkubectl scale deployment web --replicas=2\nkubectl apply -f zero-downtime/rollout/budgets.yaml\nkubectl get pdb\nbin/load start 55\nkubectl drain practice-worker2 --ignore-daemonsets --timeout=40s\nbin/load result\nkubectl uncordon practice-worker2\nbin/lab verify drain",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: Deployments and rolling updates",
        url: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/",
      },
      {
        title: "Kubernetes: specifying a disruption budget",
        url: "https://kubernetes.io/docs/tasks/run-application/configure-pdb/",
      },
      {
        title: "Kubernetes: safely drain a node",
        url: "https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/",
      },
    ],
  },
  {
    title: "Config changes without restarts, and when to restart",
    slug: "config-changes-without-restarts-and-when-to-restart",
    description: "The api reads its cache TTL from a ConfigMap through an environment variable: change the ConfigMap and the api keeps the old value until a rollout, which loses no request with a graceful shutdown. Then change web's nginx configuration, a mounted ConfigMap: watch the file change in the running pod after about a minute, and reload nginx without a restart, under load. Learn when a reload is enough and when only a rollout will do. `bin/lab verify config-reload` proves it.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "curl -s localhost:30080/api/config\nkubectl get deployment api -o jsonpath='{..env[?(@.name==\"CACHE_TTL\")].valueFrom}{\"\\n\"}'\nkubectl patch configmap api-settings --type merge -p '{\"data\":{\"cache_ttl\":\"60\"}}'\ncurl -s localhost:30080/api/config\nbin/load start 40\nkubectl rollout restart deployment/api\nkubectl rollout status deployment/api\nbin/load result\ncurl -s localhost:30080/api/config\nkubectl exec deploy/web -- grep 'location = / ' /etc/nginx/conf.d/default.conf\ndiff shop/web/default.conf zero-downtime/config/default.conf\nkubectl create configmap web-config --from-file=zero-downtime/config/default.conf \\\n  --dry-run=client -o yaml | kubectl replace -f -\nuntil kubectl exec deploy/web -- cat /etc/nginx/conf.d/default.conf | grep -q 'new config'\ndo sleep 5; done\ncurl -s localhost:30080/\nbin/load start 20\nkubectl exec deploy/web -- nginx -t\nkubectl exec deploy/web -- kill -HUP 1\ncurl -s localhost:30080/\nbin/load result\nkubectl get pods -l app=web\nbin/lab verify config-reload",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: ConfigMaps",
        url: "https://kubernetes.io/docs/concepts/configuration/configmap/",
      },
      {
        title: "Kubernetes: configure a pod to use a ConfigMap",
        url: "https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/",
      },
    ],
  },
  {
    title: "Upgrade the cluster: a checklist from one version to the next",
    slug: "upgrade-the-cluster-a-checklist-from-one-version-to-the-next",
    description: "Run the checks that come before an upgrade on the live cluster: kubeadm's own upgrade plan, run inside the kind control-plane node; the version skew of the kubelets; the deprecated APIs that clients still request, from the API server's metrics; a manifest that uses a removed API, caught by a server dry run and fixed; and the disruption budgets, one of which would stop a drain. Then drain a worker under load the way an upgrade does, without a failed request, and see what a real upgrade does that kind cannot. `bin/lab verify upgrade` proves it. The video fixes the budget with the sed of macOS (`sed -i ''`). On Linux and WSL2, type `sed -i 's#policy/v1beta1#policy/v1#' zero-downtime/upgrade/cache-budget.yaml` instead (no `''` after `-i`), or change the line by hand.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "docker exec practice-control-plane kubeadm upgrade plan \\\n  | sed -n '/Cluster version/,/Note:/p' | grep -v '^$'\nkubectl get nodes -o custom-columns=NODE:.metadata.name,KUBELET:..kubeletVersion\nkubectl get --raw /metrics | grep ^apiserver_requested_deprecated_apis\nkubectl apply --dry-run=server -f zero-downtime/upgrade/cache-budget.yaml\nsed -i.bak 's#policy/v1beta1#policy/v1#' zero-downtime/upgrade/cache-budget.yaml\nrm zero-downtime/upgrade/cache-budget.yaml.bak\nkubectl apply -f zero-downtime/upgrade/cache-budget.yaml\nkubectl get pdb -A\nbin/load start 45\nkubectl drain practice-worker --ignore-daemonsets\nbin/load result\nkubectl uncordon practice-worker\nbin/lab verify upgrade",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: upgrading kubeadm clusters",
        url: "https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/",
      },
      {
        title: "Kubernetes: version skew policy",
        url: "https://kubernetes.io/releases/version-skew-policy/",
      },
      {
        title: "Kubernetes: deprecated API migration guide",
        url: "https://kubernetes.io/docs/reference/using-api/deprecation-guide/",
      },
    ],
  },
  {
    title: "Leases, CronJobs and other things that run twice",
    slug: "leases-cronjobs-and-other-things-that-run-twice",
    description: "A report CronJob starts every minute and runs longer than that, so its runs pile up: stop them with a concurrency policy. Two replicas of a mailer send every round of the daily email twice: give them one leader with a Lease, count each send in the cache, and delete the leader to see the other replica take over without sending a round twice. `bin/lab verify run-once` proves it.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get cronjob report\nkubectl patch cronjob report --type merge -p '{\"spec\":{\"concurrencyPolicy\":\"Forbid\"}}'\nuntil kubectl events --for cronjob/report | grep JobAlreadyActive\ndo sleep 5; done\nkubectl get pods -l app=mailer\nkubectl exec deploy/cache -- redis-cli del sent\nsleep 6\nkubectl exec deploy/cache -- redis-cli hvals sent | sort | uniq -c\ncat zero-downtime/jobs/leader.yaml\nkubectl patch deployment mailer --patch-file zero-downtime/jobs/leader.yaml\nkubectl rollout status deployment/mailer\nkubectl get lease mailer\nkubectl exec deploy/cache -- redis-cli del sent\nsleep 6\nkubectl exec deploy/cache -- redis-cli hvals sent | sort | uniq -c\nkubectl delete pod $(kubectl get lease mailer -o jsonpath='{.spec.holderIdentity}')\nkubectl get lease mailer\nkubectl exec deploy/cache -- redis-cli hvals sent | sort | uniq -c\nbin/lab verify run-once",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: CronJob",
        url: "https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/",
      },
      {
        title: "Kubernetes: Leases",
        url: "https://kubernetes.io/docs/concepts/architecture/leases/",
      },
    ],
  },
];

export async function seedK8sZeroDowntimeCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: K8S_ZERO_DOWNTIME_COURSE_SLUG },
    update: {},
    create: {
      title: "Deploy Without Downtime on Kubernetes",
      slug: K8S_ZERO_DOWNTIME_COURSE_SLUG,
      description:
        "A rolling update looks safe on paper, yet many teams see a handful of 502s with every deploy, a node drain that takes an app down, or an upgrade weekend that nobody trusts. This course takes every kind of change a running app goes through and makes it lose nothing: a restart with a graceful shutdown, a slow release with the right probes, a node drain guarded by disruption budgets, a configuration change with a rollout or a hot reload, the checklist of a cluster upgrade, and scheduled work that must run exactly once.\n\nThe proof in the first five videos is the same: a small load generator, `bin/load`, sends forty requests a second to the app while the change happens, and counts the requests that fail, and why. Zero failed, or the reason why not. The last video applies the same idea to work that must run once: the cache counts every send of a mailer, so a round sent twice shows a two, and with one leader every round goes out exactly once.\n\nEverything runs on your own machine: a kind cluster with three nodes and a small shop app (nginx, a Python api and Redis). The starter repository, k8s-practice-starter, creates the cluster with `bin/lab up` and prepares each lesson with `bin/lab start <scenario>`. No account, no cloud, no cost. The lessons use kind v0.33.0 with the node image kindest/node:v1.37.0 and kubectl 1.37; nothing else is installed.\n\nEvery lesson ends on evidence you can check yourself, and on `bin/lab verify <scenario>`. A final assessment and a hands-on lab, a release day where a slow release and a node drain must both lose no request, close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "AI_HOMELAB",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/deploy-without-downtime-on-kubernetes-v2.svg",
      outcomes: [
        "Count the requests a change loses, with a load generator that runs while the change happens",
        "Explain the race between SIGTERM and the removal of a pod from its Service, and close it with a preStop sleep",
        "Choose a grace period that covers the hook and the shutdown",
        "Release a slow-starting version without losing a request, with a readiness probe",
        "Recognise a liveness probe that restarts healthy pods, and protect a slow start with a startup probe",
        "Read what maxSurge and maxUnavailable do in a rollout, and why they do nothing for a node drain",
        "Make a drain wait for each replacement with PodDisruptionBudgets, and see why a single pod needs a decision",
        "Roll out a setting that is read at start, and reload a mounted configuration without a restart",
        "Run the checks before a cluster upgrade: kubeadm's plan, the version skew, deprecated and removed APIs, the budgets",
        "Stop a CronJob's runs from overlapping, and give replicas one leader with a Lease",
      ],
      prerequisites: [
        "Docker, with about 4 CPUs and 8 GB of memory for it",
        "kind 0.33 or newer, kubectl 1.37, curl and Python 3",
        "macOS, Linux or Windows with WSL2",
        "Internet access the first time: the lab pulls its images from Docker Hub and gcr.io, and kubeadm's upgrade plan reads the newest patch from dl.k8s.io",
        "Basic kubectl: get, describe, logs, apply and rollout",
      ],
      estimatedDuration: 26,
    },
  });

  for (const lessonData of k8sZeroDowntimeLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${k8sZeroDowntimeLessons.length} lessons`);
}
