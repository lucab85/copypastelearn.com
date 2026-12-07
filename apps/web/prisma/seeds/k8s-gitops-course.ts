/**
 * GitOps on Your Mac: Helm, Kustomize and Argo CD (DRAFT).
 *
 * Eight lessons. Generated from the verified course (screenshare-recorder, lessons/k8s-gitops): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const K8S_GITOPS_COURSE_SLUG = "gitops-helm-kustomize-argo-cd";

export const k8sGitopsLessons = [
  {
    title: "Helm: install a chart the safe way",
    slug: "helm-install-a-chart-the-safe-way",
    description: "Install Gitea, a Git server, from its official Helm chart. Add the chart repository, list the chart versions and pin one. Render the chart with `helm template` before anything reaches the cluster: with its defaults it would also bring a PostgreSQL cluster and a Valkey cluster on unmaintained images, and a test pod on a moving tag. Install it with your own values, which turn those off and take the admin login from a Secret, and wait until it is ready. Then an upgrade that cuts the memory limit fails, `helm history` shows the failed revision, and `helm rollback` returns to the working one. `bin/lab verify helm-install` proves the result. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "helm version --short\nhelm repo add gitea-charts https://dl.gitea.com/charts/\nhelm search repo gitea-charts/gitea --versions | head -4\nhelm template git gitea-charts/gitea --version 12.7.0 | grep 'image:' | sort | uniq -c\ncat git/gitea-values.yaml\nhelm template git gitea-charts/gitea --version 12.7.0 -f git/gitea-values.yaml \\\n  | grep -E '^kind:|image:' | sort | uniq -c\nkubectl create secret generic gitea-admin -n git --from-env-file=git/admin.env\nhelm install git gitea-charts/gitea --version 12.7.0 -n git -f git/gitea-values.yaml \\\n  --wait --timeout 5m -o json | jq -r .info.status\ncurl -s -w '\\n' localhost:30300/api/v1/version\nhelm upgrade git gitea-charts/gitea --version 12.7.0 -n git -f git/gitea-values.yaml \\\n  --set resources.limits.memory=32Mi --wait --timeout 60s\nkubectl get pods -n git\nhelm history git -n git -o json | jq -r '.[] | \"\\(.revision) \\(.status) \\(.description)\"'\nhelm rollback git 1 -n git --wait\nhelm history git -n git -o json | jq -r '.[] | \"\\(.revision) \\(.status) \\(.description)\"'\ncurl -s -w '\\n' localhost:30300/api/v1/version\nbin/lab verify helm-install",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Helm: using Helm",
        url: "https://helm.sh/docs/intro/using_helm/",
      },
      {
        title: "Helm: helm template",
        url: "https://helm.sh/docs/helm/helm_template/",
      },
      {
        title: "Kubernetes Recipes: install Helm on Ubuntu",
        url: "https://kubernetes.recipes/recipes/helm/install-helm-ubuntu/",
      },
    ],
  },
  {
    title: "Your own chart: values, dependencies, hooks",
    slug: "your-own-chart-values-dependencies-hooks",
    description: "Package the shop as a Helm chart: web and api from your own templates, and the cache from the official Valkey chart, a dependency pinned in Chart.yaml under an alias. Fetch it with `helm dependency update`, read how values reach the templates and the dependency, lint and render the chart, and install it. Then upgrade it: a pre-upgrade hook, a Job, writes a schema version into the cache before anything else changes, and a failing hook would stop the upgrade. The Job's log, the key in the cache and `bin/lab verify helm-chart` prove it.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "find charts/shop -type f | sort\ncat charts/shop/Chart.yaml\nhelm dependency update charts/shop\ncat charts/shop/values.yaml\ngrep -n '{{' charts/shop/templates/api.yaml\nhelm lint charts/shop\nhelm template shop charts/shop | grep -E '^kind:|image:' | sort | uniq -c\nhelm install shop charts/shop -n shop-helm --wait -o json | jq -r .info.status\nkubectl get pods -n shop-helm\nkubectl exec -n shop-helm deploy/web -- wget -qO- 127.0.0.1/api/visits\ncat charts/shop/templates/migrate-job.yaml\nhelm upgrade shop charts/shop -n shop-helm --set schemaVersion=2 --wait -o json | jq -r .info.status\nkubectl logs -n shop-helm job/migrate\nkubectl exec -n shop-helm deploy/cache -- valkey-cli GET shop:schema\nhelm history shop -n shop-helm -o json | jq -r '.[] | \"\\(.revision) \\(.status) \\(.description)\"'\nbin/lab verify helm-chart",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Helm: charts",
        url: "https://helm.sh/docs/topics/charts/",
      },
      {
        title: "Helm: chart hooks",
        url: "https://helm.sh/docs/topics/charts_hooks/",
      },
      {
        title: "Kubernetes Recipes: Helm chart dependencies",
        url: "https://kubernetes.recipes/recipes/helm/helm-chart-dependencies-guide/",
      },
      {
        title: "Kubernetes Recipes: Helm hooks",
        url: "https://kubernetes.recipes/recipes/helm/helm-hooks-lifecycle/",
      },
    ],
  },
  {
    title: "Kustomize: bases and overlays",
    slug: "kustomize-bases-and-overlays",
    description: "Deploy the shop as two environments from plain YAML. A shared base takes the app and patches it, and generates a ConfigMap with the cache TTL; dev and prod overlays set their namespace, their replicas, their TTL and their memory. Build them with `kubectl kustomize`, apply each with one command, and read each environment's settings through its web front. Then give prod a new TTL: `kubectl diff` shows a ConfigMap with a new hash, and the api rolls out on its own. Learn why the old ConfigMap stays, and prove it with `bin/lab verify kustomize-overlays`.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "find envs/base envs/dev envs/prod -type f | sort\ncat envs/base/kustomization.yaml\ncat envs/dev/kustomization.yaml envs/prod/kustomization.yaml\nkubectl kustomize envs/prod | grep -E 'shop-settings|replicas:'\nkubectl apply -k envs/dev\nkubectl apply -k envs/prod\nkubectl rollout status deployment/api -n shop-prod\nkubectl exec -n shop-dev deploy/web -- wget -qO- 127.0.0.1/api/config\nkubectl exec -n shop-prod deploy/web -- wget -qO- 127.0.0.1/api/config\nprintf '%s\\n' 'configMapGenerator:' '  - name: shop-settings' '    behavior: merge' \\\n  '    literals: [CACHE_TTL=600]' >> envs/prod/kustomization.yaml\ntail -5 envs/prod/kustomization.yaml\nkubectl diff -k envs/prod | grep -E '^[-+] .*(shop-settings|CACHE_TTL)'\nkubectl apply -k envs/prod\nkubectl rollout status deployment/api -n shop-prod\nkubectl exec -n shop-prod deploy/web -- wget -qO- 127.0.0.1/api/config\nkubectl get configmaps -n shop-prod\nbin/lab verify kustomize-overlays",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: declarative management with Kustomize",
        url: "https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/",
      },
      {
        title: "Kustomize reference",
        url: "https://kubectl.docs.kubernetes.io/references/kustomize/",
      },
      {
        title: "Kubernetes Recipes: Kustomize guide",
        url: "https://kubernetes.recipes/recipes/configuration/kubernetes-kustomize-guide/",
      },
      {
        title: "Kubernetes Recipes: Kustomize overlays",
        url: "https://kubernetes.recipes/recipes/configuration/kubernetes-kustomize-overlays-guide/",
      },
    ],
  },
  {
    title: "Helm or Kustomize, and both together",
    slug: "helm-or-kustomize-and-both-together",
    description: "Replace the shop's cache with the official Valkey chart, rendered inside a Kustomize overlay with `helmCharts`, a pinned version and inline values. Patches remove the shop's own cache, point the api at Valkey, and set what the chart has no value for. See `kubectl apply -k` refuse to render a chart, build with `kubectl kustomize --enable-helm`, and pipe the result to a server-side apply that names the namespace the chart's objects leave out. Then decide when to use Helm, Kustomize, or both, and prove the result with `bin/lab verify helm-kustomize`.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat envs/valkey/kustomization.yaml\nkubectl apply -k envs/valkey 2>&1 | tail -1\nkubectl kustomize --enable-helm envs/valkey | grep -E '^kind:|image:' | sort | uniq -c\nkubectl kustomize --enable-helm envs/valkey | kubectl apply --server-side -n shop-valkey -f -\nkubectl rollout status deployment/api -n shop-valkey\nkubectl exec -n shop-valkey deploy/web -- wget -qO- 127.0.0.1/api/config\nkubectl exec -n shop-valkey deploy/web -- wget -qO- 127.0.0.1/api/visits\nkubectl get deployment valkey -n shop-valkey -o jsonpath='{.spec.revisionHistoryLimit}{\"\\n\"}'\nls envs/valkey/charts\nbin/lab verify helm-kustomize",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kustomize: HelmChartInflationGenerator",
        url: "https://kubectl.docs.kubernetes.io/references/kustomize/builtins/#_helmchartinflationgenerator_",
      },
      {
        title: "Kubernetes Recipes: Kustomize vs Helm",
        url: "https://kubernetes.recipes/recipes/configuration/kustomize-vs-helm-comparison/",
      },
    ],
  },
  {
    title: "Install Argo CD and deploy from Git",
    slug: "install-argo-cd-and-deploy-from-git",
    description: "Install Argo CD v3.6.4 from its official manifests, pinned by their tag, with server-side apply, and meet its components. Gitea already runs in the cluster with the shop's config repository. Create your first Application, which deploys the dev overlay from Git, watch it become synced and healthy, and see the same Application as a tree in Argo CD's web interface. Then change dev with a commit, push it, ask Argo CD for a refresh, and check that the revision it deployed is the commit you pushed. `bin/lab verify argocd-install` proves it.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat argocd/kustomization.yaml\nkubectl apply --server-side -k argocd/ | grep -E 'customresourcedefinition|deployment|statefulset'\nkubectl wait --for=condition=Available deployment --all -n argocd --timeout=300s\nkubectl get pods -n argocd\ncat apps/shop-dev.yaml\nkubectl apply -f apps/shop-dev.yaml\nkubectl wait --for=jsonpath='{.status.health.status}'=Healthy application/shop-dev \\\n  -n argocd --timeout=300s\nkubectl get applications -n argocd\nkubectl exec -n shop-dev deploy/web -- wget -qO- 127.0.0.1/api/visits\ncd work/shop-config\nperl -pi -e 's/count: 1/count: 2/' envs/dev/kustomization.yaml\ngit diff\ngit commit -am \"dev: two api replicas\"\ngit push\nkubectl annotate application shop-dev -n argocd argocd.argoproj.io/refresh=normal\nkubectl wait --for=jsonpath='{.status.readyReplicas}'=2 deployment/api -n shop-dev --timeout=180s\nkubectl get application shop-dev -n argocd -o jsonpath='{.status.sync.revision}{\"\\n\"}' | cut -c1-7\ncd ../..\nbin/lab verify argocd-install",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Argo CD: getting started",
        url: "https://argo-cd.readthedocs.io/en/stable/getting_started/",
      },
      {
        title: "Argo CD: automated sync",
        url: "https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/",
      },
      {
        title: "Kubernetes Recipes: install Argo CD on Ubuntu",
        url: "https://kubernetes.recipes/recipes/deployments/install-argocd-ubuntu/",
      },
      {
        title: "Luca Berton: install Argo CD on Ubuntu 24.04",
        url: "https://lucaberton.com/blog/install-argocd-ubuntu-2404/",
      },
    ],
  },
  {
    title: "Sync waves and hooks: a database migration in order",
    slug: "sync-waves-and-hooks-a-database-migration-in-order",
    description: "A migration Job must import data into the shop's Redis database before the shop opens. As a PreSync hook, it runs before every other object of the sync: the first attempt fails, Argo CD retries, and every retry fails the same way. Read why in the Application's sync result and the Job's log. Fix the order in Git with sync waves: the database first, then the migration as a Sync hook in wave one, then api and web. The pods' creation order, the Job's log, the imported counter and `bin/lab verify sync-waves` prove it.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: "migrate-job.yaml",
        language: "yaml",
        code: "# Import the visit counter of the old shop into the cache, before the shop opens.\napiVersion: batch/v1\nkind: Job\nmetadata:\n  name: migrate\n  annotations:\n    argocd.argoproj.io/hook: Sync\n    argocd.argoproj.io/sync-wave: \"1\"\n    argocd.argoproj.io/hook-delete-policy: BeforeHookCreation\nspec:\n  backoffLimit: 0\n  template:\n    spec:\n      restartPolicy: Never\n      containers:\n        - name: migrate\n          image: redis:8.12.1-alpine\n          command: [\"sh\", \"-c\", \"redis-cli -h cache SET visits 41200 NX && echo imported\"]",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat work/shop-config/envs/dev/migrate-job.yaml\nkubectl apply -f apps/shop-dev.yaml\nkubectl wait --for=jsonpath='{.status.operationState.phase}'=Failed application/shop-dev \\\n  -n argocd --timeout=180s\nkubectl get application shop-dev -n argocd -o json | jq -r \\\n  '.status.operationState.syncResult.resources[] | \"\\(.syncPhase) \\(.kind)/\\(.name): \\(.message)\"'\nkubectl logs -n shop-dev job/migrate\ngrep -B1 -A1 sync-wave envs/dev/kustomization.yaml\ngit diff\ngit commit -qam \"migrate in wave 1, after the cache\" && git push\nkubectl annotate application shop-dev -n argocd argocd.argoproj.io/refresh=normal\nkubectl wait --for=jsonpath='{.status.operationState.phase}'=Succeeded application/shop-dev \\\n  -n argocd --timeout=300s\nkubectl get pods -n shop-dev --sort-by=.metadata.creationTimestamp\nkubectl logs -n shop-dev job/migrate\nkubectl exec -n shop-dev deploy/web -- wget -qO- 127.0.0.1/api/visits\nbin/lab verify sync-waves",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Argo CD: sync phases and waves",
        url: "https://argo-cd.readthedocs.io/en/stable/user-guide/sync-waves/",
      },
      {
        title: "Argo CD: resource hooks",
        url: "https://argo-cd.readthedocs.io/en/stable/user-guide/resource_hooks/",
      },
      {
        title: "Kubernetes Recipes: Argo CD sync waves for a database migration",
        url: "https://kubernetes.recipes/recipes/deployments/argocd-sync-waves-database-migration/",
      },
    ],
  },
  {
    title: "Degraded, OutOfSync, stuck: read Argo CD's health",
    slug: "degraded-outofsync-stuck-read-argo-cd-s-health",
    description: "An Application is OutOfSync and Degraded. Read the sync status and health of each of its resources: a rollout to an image tag that does not exist, a LoadBalancer Service that waits forever on a cluster without a load balancer, and a Deployment scaled by hand. Fix the first two in Git, see that the sync of that commit also undoes the change by hand, and what Argo CD does with a resource that left Git; then turn on pruning and self-heal and watch the same change by hand undone within seconds. `bin/lab verify argocd-health` proves it.",
    sortOrder: 6,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get applications -n argocd\nkubectl get application shop-dev -n argocd -o json \\\n  | jq -r '.status.resources[] | select(.health) | \"\\(.kind)/\\(.name) \\(.status) \\(.health.status)\"'\nkubectl get application shop-dev -n argocd -o json \\\n  | jq -r '.status.resources[] | select(.health.message) | \"\\(.name): \\(.health.message)\"'\nkubectl get pods -n shop-dev -l app=web\nkubectl get service web-public -n shop-dev\nkubectl get deployment api -n shop-dev\nperl -pi -e 's/1.29.80/1.29.8/' envs/dev/kustomization.yaml\nperl -ni -e 'print unless /web-public/' envs/dev/kustomization.yaml\ngit rm -q envs/dev/web-public.yaml\ngit commit -qam \"dev: the pinned nginx tag, no load balancer\" && git push\nkubectl annotate application shop-dev -n argocd argocd.argoproj.io/refresh=normal\nkubectl wait --for=jsonpath='{.spec.template.spec.containers[0].image}'=nginx:1.29.8-alpine \\\n  deployment/web -n shop-dev --timeout=180s\nkubectl rollout status deployment/web -n shop-dev\ncd ../..\nkubectl get application shop-dev -n argocd -o json \\\n  | jq -r '.status.resources[] | select(.health) | \"\\(.kind)/\\(.name) \\(.status) \\(.health.status)\"'\nperl -pi -e 's/(prune|selfHeal): false/$1: true/' apps/shop-dev.yaml\ngrep -A3 'automated:' apps/shop-dev.yaml\nkubectl apply -f apps/shop-dev.yaml\nkubectl wait --for=jsonpath='{.status.sync.status}'=Synced application/shop-dev -n argocd --timeout=180s\nkubectl get deployments,services -n shop-dev\nkubectl scale deployment api -n shop-dev --replicas=3\nkubectl wait --for=jsonpath='{.spec.replicas}'=1 deployment/api -n shop-dev --timeout=120s\nkubectl get applications -n argocd\nbin/lab verify argocd-health",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Argo CD: resource health",
        url: "https://argo-cd.readthedocs.io/en/stable/operator-manual/health/",
      },
      {
        title: "Luca Berton: fix an Argo CD application in Degraded status",
        url: "https://lucaberton.com/blog/fix-argocd-application-degraded-status/",
      },
    ],
  },
  {
    title: "Upgrade Argo CD without surprises",
    slug: "upgrade-argo-cd-without-surprises",
    description: "Upgrade Argo CD from v3.5.10 to v3.6.4. Read the upgrade notes for the change between the two minor versions and find the one that touches your setup, keep a copy of the Applications and projects, change the pinned release, and dry-run the upgrade with `kubectl diff` on the server side. Apply it, wait for the rolling updates, and prove that every component runs the new release and the app is still synced and healthy, with `bin/lab verify argocd-upgrade`.",
    sortOrder: 7,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get deployment argocd-server -n argocd -o jsonpath='{..image}{\"\\n\"}'\ngrep argo-cd/ argocd/kustomization.yaml\nNOTES=https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.4/docs/operator-manual/upgrading\ncurl -s $NOTES/3.5-3.6.md | grep '^##'\nkubectl get applications -n argocd\nkubectl get applications,appprojects -n argocd -o yaml > work/argocd-backup.yaml\ngrep -E '^  kind:' work/argocd-backup.yaml\nperl -pi -e 's/v3.5.10/v3.6.4/' argocd/kustomization.yaml\nkubectl diff --server-side --force-conflicts -k argocd/ | grep -E '^[-+] +image:' | sort | uniq -c\nkubectl apply --server-side --force-conflicts -k argocd/ | grep -E '^(deployment|statefulset)'\nfor w in deployment/argocd-server deployment/argocd-repo-server \\\n  statefulset/argocd-application-controller; do kubectl rollout status -n argocd $w; done\nkubectl get pods -n argocd -o jsonpath='{range .items[*]}{.spec.containers[0].image}{\"\\n\"}{end}' \\\n  | sort | uniq -c\nkubectl annotate application shop-dev -n argocd argocd.argoproj.io/refresh=normal\nkubectl get applications -n argocd\nbin/lab verify argocd-upgrade",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Argo CD: upgrading",
        url: "https://argo-cd.readthedocs.io/en/stable/operator-manual/upgrading/overview/",
      },
      {
        title: "Kubernetes Recipes: what is new in Argo CD 3.6",
        url: "https://kubernetes.recipes/recipes/deployments/what-s-new-in-argo-cd-v3-6-0-upgrade-guide-for-operators/",
      },
    ],
  },
];

export async function seedK8sGitopsCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: K8S_GITOPS_COURSE_SLUG },
    update: {},
    create: {
      title: "GitOps on Your Mac: Helm, Kustomize and Argo CD",
      slug: K8S_GITOPS_COURSE_SLUG,
      description:
        "Most teams start with `kubectl apply` and a folder of YAML. It works until there are three environments, a chart from another team, and nobody knows which commit runs in production. This course moves a small app from `kubectl apply` to Git as the source of truth, one step at a time: install charts the safe way, deploy the shop from a chart of its own, describe each environment as a Kustomize overlay, and let Argo CD deploy everything from a Git server.\n\nEverything runs on your own machine: a kind cluster with three nodes, a shop in three parts (a web front on nginx, an api in Python, and a Redis cache), Gitea as the Git server inside the cluster, and Argo CD. The starter repository, k8s-practice-starter, creates the cluster and the shop with `bin/lab up`, and prepares each lesson with `bin/lab start <scenario>`. No account, no cloud, no cost. The lessons use kind v0.33.0 with the node image kindest/node:v1.37.0, kubectl 1.37 with its built-in Kustomize, Helm 4.3, Gitea's chart 12.7.0 and Argo CD v3.6.4.\n\nEvery lesson ends on evidence you can check yourself, and on `bin/lab verify <scenario>`. A final assessment and a hands-on lab, a staging environment and a change promoted from dev to prod by pull request only, close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "AI_HOMELAB",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/gitops-helm-kustomize-argo-cd.svg",
      outcomes: [
        "Pin a chart version, read everything a chart creates with helm template before you install it, and keep credentials out of the values",
        "Roll back a failed Helm upgrade, and know why an upgrade must get the same values file every time",
        "Read, lint, install and upgrade the shop's own chart: templates, values, a dependency from a public chart repository pinned in Chart.lock, and a pre-upgrade hook",
        "Describe dev and prod as Kustomize overlays over a shared base, with patches and generated ConfigMaps",
        "See a change before you apply it with kubectl kustomize and kubectl diff, and why a new ConfigMap hash rolls the pods out",
        "Render a chart you do not own inside a Kustomize overlay, patch it where its values stop, and choose between Helm, Kustomize and both",
        "Install a pinned Argo CD, connect it to a local Git server, and deploy an app with your first Application",
        "Order a database migration with sync waves and hooks, and read a failed sync in the Application's status",
        "Read the sync status and health of every resource, fix Degraded and Progressing at their cause, and use pruning and self-heal",
        "Upgrade Argo CD without surprises: the upgrade notes, a copy of the Applications, a server-side dry run, and the proof",
      ],
      prerequisites: [
        "Docker, with about 4 CPUs and 8 GB of memory for it",
        "kind 0.33 or newer, kubectl 1.37, Helm 4, Git, Python 3, jq and curl",
        "macOS, Linux or Windows with WSL2",
        "Basic kubectl: get, describe, logs and apply",
      ],
      estimatedDuration: 34,
    },
  });

  for (const lessonData of k8sGitopsLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${k8sGitopsLessons.length} lessons`);
}
