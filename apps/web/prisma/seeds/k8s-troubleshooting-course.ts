/**
 * Kubernetes Troubleshooting: Break It, Read It, Fix It (DRAFT).
 *
 * Nine lessons. Generated from the verified course (screenshare-recorder, lessons/k8s-troubleshooting): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const K8S_TROUBLESHOOTING_COURSE_SLUG = "kubernetes-troubleshooting";

export const k8sTroubleshootingLessons = [
  {
    title: "ImagePullBackOff and ErrImagePull",
    slug: "imagepullbackoff-and-errimagepull",
    description: "`bin/lab break image-pull` rolls out two changes at once: the web front to an nginx tag that does not exist, and the api to its image from a private registry, with no pull secret. The old pods keep serving while both rollouts wait. Read ErrImagePull and ImagePullBackOff in the pod status, then the end of each Failed event: not found for the tag, no basic auth credentials for the registry. Roll back the tag with `kubectl rollout undo`, check which registry host the namespace's pull secret is for without printing the password, add it to the api's pod template, and prove both fixes with a request through the web front and `bin/lab verify image-pull`. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break image-pull\nkubectl get pods\nkubectl rollout status deployment/web --timeout=5s\nkubectl events --types=Warning\nkubectl get deployment web -o jsonpath='{..image}{\"\\n\"}'\nkubectl rollout history deployment/web\nkubectl rollout undo deployment/web\nkubectl rollout status deployment/web\nkubectl get deployment web -o jsonpath='{..image}{\"\\n\"}'\nkubectl get secrets\nkubectl get secret registry-login -o jsonpath='{.data.\\.dockerconfigjson}' \\\n  | base64 -d | jq '.auths | map_values(.username)'\nkubectl get deployment api -o jsonpath='{..image}{\"\\n\"}{..imagePullSecrets}{\"\\n\"}'\nkubectl patch deployment api \\\n  -p '{\"spec\":{\"template\":{\"spec\":{\"imagePullSecrets\":[{\"name\":\"registry-login\"}]}}}}'\nkubectl rollout status deployment/api\ncurl -s localhost:30080/api/visits\nbin/lab verify image-pull",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: images",
        url: "https://kubernetes.io/docs/concepts/containers/images/",
      },
      {
        title: "Kubernetes: pull an image from a private registry",
        url: "https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/",
      },
      {
        title: "Kubernetes Recipes: ImagePullBackOff troubleshooting",
        url: "https://kubernetes.recipes/recipes/troubleshooting/imagepullbackoff-troubleshooting/",
      },
      {
        title: "Kubernetes Recipes: image pull secrets",
        url: "https://kubernetes.recipes/recipes/configuration/image-pull-secrets/",
      },
    ],
  },
  {
    title: "CrashLoopBackOff, exit codes and OOMKilled",
    slug: "crashloopbackoff-exit-codes-and-oomkilled",
    description: "`bin/lab break crash-loop` restarts every api and web pod with one change set, and nothing stays up. Read the exit code and the reason of each pod's last run with custom columns, then the log of the crashed run with `kubectl logs --previous`. The api's exit code 1 is a config error: Kubernetes' variable for the Service cache took the place of a CACHE_PORT setting that a clean-up removed. Fixing it shows the next cause, 137 with OOMKilled, and the memory limit goes up. web's 127 is a typo of nginx in its command, rolled back. Learn what the exit codes 1, 126, 127 and 137 mean, and prove the fix with `bin/lab verify crash-loop`.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break crash-loop\nkubectl get pods\ncurl -sS localhost:30080\nkubectl get pods -o custom-columns=POD:.metadata.name,EXIT:..lastState..exitCode,WHY:..lastState..reason\nkubectl logs deploy/api --previous\nkubectl set env deployment/api --list\nkubectl set env deployment/api CACHE_PORT=6379\nkubectl get pods -o custom-columns=POD:.metadata.name,EXIT:..lastState..exitCode,WHY:..lastState..reason\nkubectl get deployment api -o jsonpath='{..resources.limits}{\"\\n\"}'\nkubectl set resources deployment/api --limits=memory=384Mi\nkubectl rollout status deployment/api\nkubectl logs deploy/web --previous --tail=1\nkubectl rollout undo deployment/web\nkubectl rollout status deployment/web\ncurl -s localhost:30080/api/visits\nbin/lab verify crash-loop",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: pod lifecycle",
        url: "https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/",
      },
      {
        title: "Kubernetes: assign memory resources",
        url: "https://kubernetes.io/docs/tasks/configure-pod-container/assign-memory-resource/",
      },
      {
        title: "Kubernetes Recipes: OOMKilled troubleshooting",
        url: "https://kubernetes.recipes/recipes/troubleshooting/kubernetes-oomkilled-troubleshooting/",
      },
    ],
  },
  {
    title: "Pending pods: taints, quotas and affinity",
    slug: "pending-pods-taints-quotas-and-affinity",
    description: "`bin/lab break pending` prepares the shop for a sale: four api replicas, and a cache that asks for fast disks. A new cache pod stays Pending, and two api pods never exist. Read the FailedScheduling event, which counts the nodes per filter, and read it again after every fix: remove a maintenance taint that was forgotten on both workers while the control plane keeps its own, then label a node for the cache's node selector. For the missing pods, read the ResourceQuota and the FailedCreate events of the ReplicaSet, raise the quota, and prove it with `bin/lab verify pending`. The scheduler checks a node selector in its node affinity filter, which is why the event says \"didn't match Pod's node affinity/selector\". Node affinity rules and pod affinity and anti-affinity are not covered.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break pending\nkubectl get pods\nkubectl get deployments\nkubectl events --types=Warning | grep -m1 FailedScheduling\nkubectl get nodes -o custom-columns='NAME:.metadata.name,TAINTS:.spec.taints[*].key'\nkubectl taint nodes practice-worker practice-worker2 maintenance-\nkubectl events --types=Warning | grep FailedScheduling | tail -1\nkubectl get nodes -L disktype\nkubectl label node practice-worker disktype=ssd\nkubectl rollout status deployment/cache\nkubectl describe quota\nkubectl events --types=Warning | grep -m1 FailedCreate\nkubectl patch resourcequota shop-quota -p '{\"spec\":{\"hard\":{\"pods\":\"10\"}}}'\nkubectl rollout status deployment/api\nbin/lab verify pending",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: taints and tolerations",
        url: "https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/",
      },
      {
        title: "Kubernetes: resource quotas",
        url: "https://kubernetes.io/docs/concepts/policy/resource-quotas/",
      },
      {
        title: "Kubernetes: assigning pods to nodes",
        url: "https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/",
      },
      {
        title: "Kubernetes Recipes: untolerated taint on the control plane",
        url: "https://kubernetes.recipes/recipes/troubleshooting/kubernetes-node-untolerated-taint-master/",
      },
      {
        title: "Kubernetes Recipes: resource quota exceeded",
        url: "https://kubernetes.recipes/recipes/troubleshooting/resource-quota-exceeded-error/",
      },
    ],
  },
  {
    title: "502 Bad Gateway and Services without endpoints",
    slug: "502-bad-gateway-and-services-without-endpoints",
    description: "`bin/lab break bad-gateway` leaves the home page working while every call to /api/ answers 502. Follow the 502 from nginx's access log to the api Service, and fix three faults in the order a request meets them: a selector that matches no pod, a readiness probe on a path the api does not serve, and the wrong target port. `kubectl describe service` shows the selector, the target port and the ready endpoints, and the EndpointSlice also lists the pods that are not ready. Prove each layer before the next, then run `bin/lab verify bad-gateway`.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break bad-gateway\ncurl -si localhost:30080/ | head -1\ncurl -si localhost:30080/api/visits | head -1\nkubectl logs deploy/web | grep ' 502 ' | tail -1\nkubectl describe service api | grep -E 'Selector|TargetPort|Endpoints'\nkubectl get pods -l app=api-v2\nkubectl get pods -l app=api\nkubectl patch service api -p '{\"spec\":{\"selector\":{\"app\":\"api\"}}}'\nkubectl describe service api | grep -E 'Selector|TargetPort|Endpoints'\nkubectl get endpointslices -l kubernetes.io/service-name=api\nkubectl describe endpointslices -l kubernetes.io/service-name=api | grep -E 'Addresses|Ready'\nkubectl events --types=Warning | tail -1\nkubectl get deployment api -o jsonpath='{..readinessProbe.httpGet.path}{\"\\n\"}'\nkubectl rollout undo deployment/api\nkubectl rollout status deployment/api\nkubectl describe service api | grep -E 'Selector|TargetPort|Endpoints'\ncurl -s -o /dev/null -w '%{http_code}\\n' localhost:30080/api/visits\nkubectl get pods -l app=api -o jsonpath='{..containerPort}{\"\\n\"}'\nkubectl patch service api -p '{\"spec\":{\"ports\":[{\"port\":8080,\"targetPort\":\"http\"}]}}'\nkubectl describe service api | grep -E 'Selector|TargetPort|Endpoints'\ncurl -s localhost:30080/api/visits\nbin/lab verify bad-gateway",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: Services",
        url: "https://kubernetes.io/docs/concepts/services-networking/service/",
      },
      {
        title: "Kubernetes: EndpointSlices",
        url: "https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/",
      },
      {
        title: "Kubernetes: debug Services",
        url: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/",
      },
      {
        title: "Kubernetes Recipes: fix 502 Bad Gateway",
        url: "https://kubernetes.recipes/recipes/troubleshooting/fix-502-bad-gateway-kubernetes/",
      },
    ],
  },
  {
    title: "DNS inside the cluster",
    slug: "dns-inside-the-cluster",
    description: "`bin/lab break dns` puts a typo in the CoreDNS configuration, restarts CoreDNS, and points the api at a cache name that does not exist. Test names from a debug pod with nslookup and dig. No servers could be reached means DNS itself is down: read the CoreDNS log, fix the Corefile and restart CoreDNS. Then NXDOMAIN means the name is wrong: read the search list and ndots in the pod's /etc/resolv.conf, give the api the short name of the Service in its own namespace, and prove it with `bin/lab verify dns`.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break dns\ncurl -s localhost:30080/api/visits\nkubectl apply -f tools/debug-pod.yaml\nkubectl wait --for=condition=Ready pod/debug\nkubectl exec debug -- nslookup cache\nkubectl get pods -n kube-system -l k8s-app=kube-dns\nkubectl logs -n kube-system -l k8s-app=kube-dns --tail=1\nkubectl get configmap coredns -n kube-system -o jsonpath='{.data.Corefile}' | grep -n forw\nkubectl get configmap coredns -n kube-system -o yaml | sed 's/forwad/forward/' | kubectl replace -f -\nkubectl rollout restart deployment/coredns -n kube-system\nkubectl rollout status deployment/coredns -n kube-system\nkubectl exec debug -- nslookup cache\ncurl -s localhost:30080/api/visits\ncurl -s localhost:30080/api/config\nkubectl exec debug -- nslookup cache.shop-prod\nkubectl exec debug -- cat /etc/resolv.conf\nkubectl exec debug -- dig +search +short cache\nkubectl get namespaces\nkubectl set env deployment/api CACHE_HOST=cache\nkubectl rollout status deployment/api\ncurl -s localhost:30080/api/visits\nbin/lab verify dns",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: DNS for Services and Pods",
        url: "https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/",
      },
      {
        title: "Kubernetes: debugging DNS resolution",
        url: "https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/",
      },
      {
        title: "Kubernetes Recipes: CoreDNS troubleshooting",
        url: "https://kubernetes.recipes/recipes/troubleshooting/coredns-troubleshooting/",
      },
    ],
  },
  {
    title: "Get inside: exec, debug, ephemeral containers, copy files",
    slug: "get-inside-exec-debug-ephemeral-containers-copy-files",
    description: "`bin/lab break get-inside` makes the api use a cache port that its settings do not show, in an image with no shell and no tar. See `kubectl exec` and `kubectl cp` fail, then add an ephemeral container with `kubectl debug --target`, without a restart. From it, read the environment of the api's process, test the cache port, and copy the running code out through /proc/1/root. A diff with Git shows a hotfix edited straight into a ConfigMap. Apply the shop from Git again, restart the api, and prove it with `bin/lab verify get-inside`.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break get-inside\ncurl -s localhost:30080/api/visits\nkubectl logs deploy/api --tail=2\nkubectl set env deployment/api --list | grep CACHE\nPOD=$(kubectl get pod -l app=api -o jsonpath='{.items[0].metadata.name}'); echo $POD\nkubectl exec $POD -- sh\nPOD=$(kubectl get pod -l app=api -o jsonpath='{.items[0].metadata.name}'); echo $POD\nkubectl debug $POD --image=nicolaka/netshoot:v0.14 --target=api -c debugger -- sleep infinity\nkubectl exec -it $POD -c debugger -- sh\nps -o pid,user,args\ntr '\\0' '\\n' < /proc/1/environ | grep CACHE_PORT=\nnc -zv -w 2 cache 6379\nexit\nPOD=$(kubectl get pod -l app=api -o jsonpath='{.items[0].metadata.name}'); echo $POD\nkubectl cp $POD:/app/api.py api-running.py\nkubectl cp $POD:/proc/1/root/app/..data/api.py api-running.py -c debugger\ndiff shop/api/api.py api-running.py\nkubectl apply --server-side --force-conflicts -k shop/ | grep api-code\nkubectl rollout restart deployment/api\nkubectl rollout status deployment/api\ncurl -s localhost:30080/api/visits\nbin/lab verify get-inside",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: debug running pods",
        url: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/",
      },
      {
        title: "Kubernetes: ephemeral containers",
        url: "https://kubernetes.io/docs/concepts/workloads/pods/ephemeral-containers/",
      },
      {
        title: "Kubernetes Recipes: exec into a pod",
        url: "https://kubernetes.recipes/recipes/troubleshooting/kubernetes-exec-into-pod/",
      },
      {
        title: "Kubernetes Recipes: debug pods",
        url: "https://kubernetes.recipes/recipes/troubleshooting/kubernetes-debug-pods/",
      },
    ],
  },
  {
    title: "Stuck: finalizers, Terminating namespaces, ContainerStatusUnknown",
    slug: "stuck-finalizers-terminating-namespaces-containerstatusunknown",
    description: "`bin/lab break stuck` leaves three things that will not go away. A namespace stays in Terminating: its conditions name a ConfigMap and the finalizer of an operator that was uninstalled, so that finalizer may go. A volume claim waits on pvc-protection while a pod still uses it: that finalizer stays, and the pod stops instead. A Job pod shows ContainerStatusUnknown after its node lost the container: check the replacement, delete the old pod, and prove all three with `bin/lab verify stuck`.",
    sortOrder: 6,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break stuck\nkubectl get namespaces | grep shop\nkubectl get namespace shop-preview -o jsonpath='{range .status.conditions[*]}{.message}{\"\\n\"}{end}'\nkubectl get all,configmaps -n shop-preview\nkubectl get configmap preview-settings -n shop-preview -o jsonpath='{.metadata.finalizers}{\"\\n\"}'\nkubectl get deployments -A | grep -i preview\nkubectl patch configmap preview-settings -n shop-preview --type merge \\\n  -p '{\"metadata\":{\"finalizers\":null}}'\nkubectl get namespace shop-preview\nkubectl describe pvc uploads | grep -E '^(Status|Finalizers|Used By)'\nkubectl delete pod uploader\nkubectl get pvc\nkubectl get pods -l job-name=report\nkubectl get pods -l job-name=report --field-selector=status.phase=Failed \\\n  -o jsonpath='{..state.terminated.message}{\"\\n\"}'\nkubectl get job report\nkubectl delete pods -l job-name=report --field-selector=status.phase=Failed\nbin/lab verify stuck",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: finalizers",
        url: "https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/",
      },
      {
        title: "Kubernetes Recipes: stuck resources and finalizers",
        url: "https://kubernetes.recipes/recipes/troubleshooting/stuck-resources-finalizers/",
      },
      {
        title: "Luca Berton: fix ContainerStatusUnknown",
        url: "https://lucaberton.com/blog/fix-kubernetes-containerstatusunknown/",
      },
    ],
  },
  {
    title: "ConfigMaps and Secrets that break pods",
    slug: "configmaps-and-secrets-that-break-pods",
    description: "`bin/lab break config` rolls out an api that reads one key of a ConfigMap and every key of a Secret. Its new pod shows CreateContainerConfigError, and the events name one missing thing at a time: first the Secret, then the key, spelled with a dash in the ConfigMap and an underscore in the pod. Then change a setting and see that the running pods keep the old value until a rollout restart. Last, fit a product catalog of 1.37 million bytes, over the 1 MiB limit of a ConfigMap, by compressing it, and prove it with `bin/lab verify config`.",
    sortOrder: 7,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break config\nkubectl get pods -l app=api\nkubectl events --types=Warning | tail -1\nkubectl get secrets\nkubectl create secret generic api-credentials --from-literal=PAYMENT_TOKEN=lab-test-token\nkubectl events --types=Warning | tail -1\nkubectl get configmap api-settings -o jsonpath='{.data}{\"\\n\"}'\nkubectl patch configmap api-settings -p '{\"data\":{\"cache_ttl\":\"60\"}}'\nkubectl rollout status deployment/api\ncurl -s localhost:30080/api/config\nkubectl patch configmap api-settings -p '{\"data\":{\"cache_ttl\":\"120\"}}'\ncurl -s localhost:30080/api/config\nkubectl rollout restart deployment/api\nkubectl rollout status deployment/api\ncurl -s localhost:30080/api/config\nwc -c work/catalog.json\nkubectl create configmap catalog --from-file=work/catalog.json\ngzip -k work/catalog.json && wc -c work/catalog.json.gz\nkubectl create configmap catalog --from-file=work/catalog.json.gz\nbin/lab verify config",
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
        title: "Kubernetes: Secrets",
        url: "https://kubernetes.io/docs/concepts/configuration/secret/",
      },
      {
        title: "Kubernetes Recipes: ConfigMap too large",
        url: "https://kubernetes.recipes/recipes/troubleshooting/configmap-too-large-error/",
      },
      {
        title: "Kubernetes Recipes: ConfigMap hot reload",
        url: "https://kubernetes.recipes/recipes/configuration/kubernetes-configmap-hot-reload/",
      },
    ],
  },
  {
    title: "A slow control plane: etcd latency and API timeouts",
    slug: "a-slow-control-plane-etcd-latency-and-api-timeouts",
    description: "`bin/lab break slow-etcd` starts an importer that writes to the API as fast as it can. A health check says etcd is ok, so read etcd's own metrics: the WAL fsync histogram for the speed of its disk, and the fsync count over ten seconds for the write rate. Count the ConfigMaps per namespace to find the client, stop it, and see the rate drop. See what an API timeout looks like to a client, forced with a one-millisecond limit, learn which numbers to send to the hardware owners when the disk is slow, and prove the fix with `bin/lab verify slow-etcd`.",
    sortOrder: 8,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/lab break slow-etcd\nkubectl get --raw='/readyz?verbose' | grep etcd\nM='docker exec practice-control-plane curl -s 127.0.0.1:2381/metrics'\n$M | grep -E '^etcd_disk_wal_fsync_duration_seconds_(bucket|count)'\nM='docker exec practice-control-plane curl -s 127.0.0.1:2381/metrics'\n$M | grep 'wal_fsync.*_count'; sleep 10; $M | grep 'wal_fsync.*_count'\nkubectl get configmaps -A --no-headers | awk '{print $1}' | sort | uniq -c | sort -n | tail -3\nkubectl get pods -n imports\nkubectl scale deployment importer -n imports --replicas=0\n$M | grep 'wal_fsync.*_count'; sleep 10; $M | grep 'wal_fsync.*_count'\nkubectl get pods --request-timeout=1ms\nbin/lab verify slow-etcd",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "etcd: hardware recommendations",
        url: "https://etcd.io/docs/v3.6/op-guide/hardware/",
      },
      {
        title: "etcd: metrics",
        url: "https://etcd.io/docs/v3.6/metrics/",
      },
      {
        title: "Kubernetes: operating etcd clusters",
        url: "https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/",
      },
      {
        title: "Kubernetes Recipes: etcd high latency",
        url: "https://kubernetes.recipes/recipes/troubleshooting/etcd-high-latency-troubleshooting/",
      },
    ],
  },
];

export async function seedK8sTroubleshootingCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: K8S_TROUBLESHOOTING_COURSE_SLUG },
    update: {},
    create: {
      title: "Kubernetes Troubleshooting: Break It, Read It, Fix It",
      slug: K8S_TROUBLESHOOTING_COURSE_SLUG,
      description:
        "Kubernetes tells you why something fails, but it tells you in many places: a status column, a list of events, the log of a container that already ended, a field in the spec. This course reads them in a fixed order. Each of the nine lessons breaks a small shop app on purpose with `bin/lab break <scenario>`, reads the failure in the same order (status, events, logs, then the spec with describe), fixes the cause, and proves the fix with `bin/lab verify <scenario>`.\n\nEverything runs on your own machine: a kind cluster with three nodes, a shop in three parts (a web front on nginx, an api in Python on an image with no shell, and a Redis cache), and a local registry for private images. The starter repository, k8s-practice-starter, creates all of it with `bin/lab up`. No account, no cloud, no cost. The lessons use kind v0.33.0 with the node image kindest/node:v1.37.0, and kubectl 1.37.\n\nSome fixes are decisions more than commands: which taint stays, which finalizer may go and which must stay, and when a slow control plane is a job for the people who own the disks. A final assessment and a hands-on lab with three faults at once close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "AI_HOMELAB",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/kubernetes-troubleshooting.svg",
      outcomes: [
        "Read any failure in the same order: status, events, logs, then the spec with describe",
        "Tell a tag that does not exist from a private image without its pull secret, and fix both",
        "Read the exit code and the log of the crashed run in a crash loop, including OOMKilled",
        "Read FailedScheduling and FailedCreate events, and fix a forgotten taint, a node selector and a full ResourceQuota",
        "Follow a 502 from the proxy's log to a Service's selector, its ready endpoints and its target port",
        "Test DNS from a debug pod, bring CoreDNS back after a typo, and read the search list of a pod",
        "Get inside a container with no shell with kubectl debug, and copy its running code out with kubectl cp",
        "Decide when a finalizer may be removed and when it must stay, and clean up after ContainerStatusUnknown",
        "Fix CreateContainerConfigError, make a changed setting reach the pods, and fit a file over 1 MiB into a ConfigMap",
        "Measure etcd's fsync latency and write rate, find the client that floods the API, and know which numbers to send to the hardware owners",
      ],
      prerequisites: [
        "Docker, with about 4 CPUs and 8 GB of memory for it",
        "kind 0.33 or newer, kubectl 1.37, Python 3.7 or newer, jq and curl",
        "macOS, Linux or Windows with WSL2",
        "Basic kubectl: get, describe, logs and apply",
      ],
      estimatedDuration: 40,
    },
  });

  for (const lessonData of k8sTroubleshootingLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${k8sTroubleshootingLessons.length} lessons`);
}
