/**
 * Kubernetes Traffic: Gateway API, Rate Limiting and Network Policies (DRAFT).
 *
 * Seven lessons. Generated from the verified course (screenshare-recorder, lessons/k8s-traffic): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const K8S_TRAFFIC_COURSE_SLUG = "kubernetes-traffic-gateway-api-rate-limiting-network-policies";

export const k8sTrafficLessons = [
  {
    title: "Rate limiting in Kubernetes: where it belongs",
    slug: "rate-limiting-in-kubernetes-where-it-belongs",
    description: "Envoy Gateway runs the Gateway in front of the shop, and nothing limits a client yet. Send a burst of requests and count the answers. Limit each client, by a request header, to ten requests an hour with a BackendTrafficPolicy, and watch the answers 429 come back with the rate limit headers. See where a limit belongs: at the gateway, in the app or in a mesh. Then give the Gateway a second Envoy replica and see a local limit let twice as many requests through, before a global limit keeps one counter in Redis. `bin/lab verify rate-limit` proves the result. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get gateways,httproutes -A\ncat traffic/burst.sh\ntraffic/burst.sh 20\ncat traffic/ratelimit/per-user.yaml\nkubectl apply -f traffic/ratelimit/per-user.yaml\ntraffic/burst.sh 15 /api/visits alice\ntraffic/burst.sh 15 /api/visits bob\ncurl -si -H 'Host: shop.example' -H 'x-user: alice' localhost:30090/api/visits \\\n  | grep -iE '^(HTTP|x-ratelimit|retry-after)'\nkubectl patch envoyproxy nodeport -n envoy-gateway-system --type merge \\\n  --patch-file traffic/ratelimit/two-replicas.yaml\nkubectl rollout status deployment -n envoy-gateway-system \\\n  -l gateway.envoyproxy.io/owning-gateway-name=public\nkubectl get pods -n envoy-gateway-system -l gateway.envoyproxy.io/owning-gateway-name=public\ntraffic/burst.sh 40 /api/visits carol\ndiff traffic/ratelimit/per-user.yaml traffic/ratelimit/global.yaml\nkubectl apply -f traffic/ratelimit/global.yaml\nkubectl wait --for=condition=Available deployment/envoy-ratelimit -n envoy-gateway-system\ntraffic/burst.sh 40 /api/visits dave\nkubectl exec -n envoy-gateway-system deploy/ratelimit-redis -- redis-cli --scan\nbin/lab verify rate-limit",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Envoy Gateway: global rate limit",
        url: "https://gateway.envoyproxy.io/docs/tasks/traffic/global-rate-limit/",
      },
      {
        title: "Envoy Gateway: local rate limit",
        url: "https://gateway.envoyproxy.io/docs/tasks/traffic/local-rate-limit/",
      },
    ],
  },
  {
    title: "From Ingress to Gateway API",
    slug: "from-ingress-to-gateway-api",
    description: "The shop is described by an Ingress whose settings live in one controller's annotations. See what each part becomes in Gateway API. As the platform team, create a Gateway that accepts routes only from labelled namespaces; as the shop's team, write the Ingress again as an HTTPRoute in the shop's namespace. Read in the route's status why the Gateway refuses it, fix it with one label, and reach the shop through the Gateway. `bin/lab verify gateway-api` proves it.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat traffic/ingress/shop.yaml\nkubectl get gatewayclass\nkubectl get crd gateways.gateway.networking.k8s.io -o yaml | grep -E 'bundle-version|channel'\ncat traffic/gateway/gateway-selector.yaml\nkubectl apply -f traffic/gateway/gateway-selector.yaml\nkubectl wait --for=condition=Programmed gateway/public -n gateway --timeout=120s\ncat traffic/routes/shop-paths.yaml\nkubectl apply -f traffic/routes/shop-paths.yaml\nkubectl get httproute shop \\\n  -o jsonpath='{range .status.parents[*].conditions[*]}{.type}: {.reason}{\"\\n\"}{end}'\nkubectl label namespace shop gateway-access=public\nkubectl get httproute shop \\\n  -o jsonpath='{range .status.parents[*].conditions[*]}{.type}: {.reason}{\"\\n\"}{end}'\ncurl -s -H 'Host: shop.example' localhost:30090/api/visits\ncurl -s -o /dev/null -w '%{http_code}\\n' -H 'Host: other.example' localhost:30090/\nbin/lab verify gateway-api",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Gateway API",
        url: "https://gateway-api.sigs.k8s.io/",
      },
      {
        title: "Luca Berton: Kong vs Envoy vs Traefik as an API gateway",
        url: "https://lucaberton.com/blog/kong-vs-envoy-vs-traefik-api-gateway-2026/",
      },
    ],
  },
  {
    title: "Retries, timeouts and traffic splitting",
    slug: "retries-timeouts-and-traffic-splitting",
    description: "A catalog service runs in two versions, and the new one is slow on one path and fails every third request. Send one request in ten to it by weight, and every request of testers by a header. Count the answers and see the canary's errors. Retry the answers 503, and see why a retry belongs on safe requests only. Then stop any request after one second with a timeout, and get a fast 504 instead of a long wait. `bin/lab verify traffic-split` proves it.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "traffic/burst.sh 10 /catalog/\ncat traffic/routes/catalog-canary.yaml\nkubectl apply -f traffic/routes/catalog-canary.yaml\ntraffic/burst.sh 100 /catalog/\ndiff traffic/routes/catalog-canary.yaml traffic/routes/catalog-retry.yaml\nkubectl apply -f traffic/routes/catalog-retry.yaml\ntraffic/burst.sh 100 /catalog/\ncurl -s -o /dev/null -w '%{http_code} after %{time_total} s\\n' \\\n  -H 'Host: shop.example' -H 'x-version: v2' localhost:30090/catalog/slow\ndiff traffic/routes/catalog-retry.yaml traffic/routes/catalog-timeout.yaml\nkubectl apply -f traffic/routes/catalog-timeout.yaml\ncurl -s -o /dev/null -w '%{http_code} after %{time_total} s\\n' \\\n  -H 'Host: shop.example' -H 'x-version: v2' localhost:30090/catalog/slow\nbin/lab verify traffic-split",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Gateway API: traffic splitting",
        url: "https://gateway-api.sigs.k8s.io/guides/traffic-splitting/",
      },
      {
        title: "Gateway API: HTTP timeouts",
        url: "https://gateway-api.sigs.k8s.io/guides/http-timeouts/",
      },
    ],
  },
  {
    title: "Choose a CNI",
    slug: "choose-a-cni",
    description: "A second kind cluster has no CNI plugin: its node is NotReady and no pod starts. See what a CNI does and the common choices. Install Cilium from its Helm chart, see the node become ready and every pod get an address, and read Cilium's endpoints and their identities. Apply a standard NetworkPolicy and read Cilium's flow log, which names the pods and the reason for every packet it drops. `bin/lab verify cni` proves it.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl config current-context\nkubectl get nodes\nkubectl get nodes -o jsonpath='{..conditions[?(@.type==\"Ready\")].message}{\"\\n\"}'\nkubectl get pods\ndocker exec cni-lab-control-plane ls /etc/cni/net.d /opt/cni/bin\ncat traffic/cni/cilium-values.yaml\nhelm install cilium cilium --repo https://helm.cilium.io --version 1.20.5 -n kube-system \\\n  -f traffic/cni/cilium-values.yaml --wait -o json | jq -r .info.status\nkubectl wait --for=condition=Ready node --all --timeout=120s\ndocker exec cni-lab-control-plane cat /etc/cni/net.d/05-cilium.conflist\nkubectl wait --for=condition=Ready pods --all --timeout=120s\nkubectl get pods -o custom-columns=POD:.metadata.name,IP:.status.podIP\nkubectl get ciliumendpoints\nkubectl apply -f traffic/cni/api-deny.yaml\nkubectl exec deploy/web -- wget -qO- -T 2 http://api:8080/api/visits\nkubectl exec -n kube-system ds/cilium -c cilium-agent -- hubble observe --verdict DROPPED --last 1 \\\n  -o jsonpb | jq -r '.flow | \"\\(.source.pod_name) -> \\(.destination.pod_name) \\(.drop_reason_desc)\"'\nbin/lab verify cni",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: cluster networking",
        url: "https://kubernetes.io/docs/concepts/cluster-administration/networking/",
      },
      {
        title: "Cilium documentation",
        url: "https://docs.cilium.io/en/stable/",
      },
    ],
  },
  {
    title: "NetworkPolicy: default deny, then allow",
    slug: "networkpolicy-default-deny-then-allow",
    description: "In the shop's namespace every pod reaches every pod. Deny all traffic in both directions, and see the shop and even DNS stop. Allow DNS, then each flow of the shop with its own policy: web from anywhere, web to the api, the api to the cache. Prove the flows that work and the ones that must not: an unknown pod cannot reach the api, and web cannot reach the cache. `bin/lab verify netpol` proves it.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get networkpolicies\nkubectl exec debug -- curl -s -m 2 http://api:8080/api/visits; echo \"exit $?\"\ncat traffic/netpol/default-deny.yaml\nkubectl apply -f traffic/netpol/default-deny.yaml\ncurl -s -m 3 localhost:30080/api/visits; echo \"exit $?\"\nkubectl exec debug -- dig +short +timeout=2 +tries=1 api.shop.svc.cluster.local; echo \"exit $?\"\ncat traffic/netpol/allow-api.yaml\nkubectl apply -f traffic/netpol/\ncurl -s -m 3 localhost:30080/api/visits; echo \"exit $?\"\nkubectl exec debug -- curl -s -m 2 http://api:8080/api/visits; echo \"exit $?\"\nkubectl exec deploy/web -- nc -z -w 2 cache 6379; echo \"exit $?\"\nkubectl get networkpolicies\nbin/lab verify netpol",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: network policies",
        url: "https://kubernetes.io/docs/concepts/services-networking/network-policies/",
      },
    ],
  },
  {
    title: "Do you need a service mesh?",
    slug: "do-you-need-a-service-mesh",
    description: "Istio runs in ambient mode, with a proxy per node instead of a sidecar per pod. Add the shop's namespace to the mesh with one label, without restarting a pod, and read in the proxy's log the identities of each call, carried with mutual TLS. Allow only the web front's identity to call the api, and see an unknown pod refused. Weigh what a mesh gives against what it costs, with Istio ambient and Cilium compared. `bin/lab verify mesh` proves it.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get pods -n istio-system\nkubectl label namespace shop istio.io/dataplane-mode=ambient\nkubectl get pods\ncurl -s localhost:30080/api/visits\nkubectl logs -n istio-system -l app=ztunnel --tail=200 | grep 'dst.service=\"api' \\\n  | grep -o '[a-z.]*identity=\"[^\"]*\"' | sort | uniq -c\nkubectl exec debug -- curl -s -m 3 http://api:8080/api/visits; echo \"exit $?\"\ncat traffic/mesh/api-from-web.yaml\nkubectl apply -f traffic/mesh/api-from-web.yaml\nkubectl exec debug -- curl -s -m 3 http://api:8080/api/visits; echo \"exit $?\"\ncurl -s localhost:30080/api/visits\nkubectl logs -n istio-system -l app=ztunnel --tail=100 | grep -o 'error=\"[^\"]*\"' | sort | uniq -c\nkubectl get daemonsets -n istio-system\nbin/lab verify mesh",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Istio: ambient mode overview",
        url: "https://istio.io/latest/docs/ambient/overview/",
      },
      {
        title: "Luca Berton: service mesh, Istio ambient and Cilium",
        url: "https://lucaberton.com/blog/service-mesh-istio-ambient-cilium/",
      },
    ],
  },
  {
    title: "ExternalDNS and certificates for your routes",
    slug: "externaldns-and-certificates-for-your-routes",
    description: "A route's name does not resolve, and the Gateway's HTTPS listener has no certificate. Install ExternalDNS, which writes the route's name into the company's DNS server with signed dynamic updates and records that it owns the name. Annotate the Gateway so that cert-manager issues the listener's certificate from the lab's CA, and reach the shop over HTTPS. See what changes with a real DNS provider and a public issuer. `bin/lab verify dns-certs` proves it.",
    sortOrder: 6,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl exec debug -- dig @dns.dns www.shop.example | grep status\ncat traffic/dns/external-dns-values.yaml\nhelm install external-dns external-dns --repo https://kubernetes-sigs.github.io/external-dns/ \\\n  --version 1.24.0 -n dns -f traffic/dns/external-dns-values.yaml --wait -o json | jq -r .info.status\nkubectl logs -n dns deploy/external-dns | grep 'Adding RR' | jq -r .msg\nkubectl exec debug -- dig +short @dns.dns www.shop.example\nkubectl exec debug -- dig +short @dns.dns a-www.shop.example TXT\nkubectl get gateway public -n gateway -o json | jq -r '.status.listeners[]\n  | \"\\(.name): \\(.conditions[] | select(.type == \"ResolvedRefs\") | .reason)\"'\nkubectl get clusterissuer\nkubectl annotate gateway public -n gateway cert-manager.io/cluster-issuer=lab-ca\nkubectl wait --for=condition=Ready certificate/www-shop-example-tls -n gateway --timeout=60s\nkubectl get secret lab-ca -n cert-manager -o jsonpath='{.data.ca\\.crt}' | base64 -d > lab-ca.pem\ncurl -s --cacert lab-ca.pem --resolve www.shop.example:30443:127.0.0.1 https://www.shop.example:30443/\nopenssl s_client -connect localhost:30443 -servername www.shop.example </dev/null 2>/dev/null \\\n  | openssl x509 -noout -issuer -ext subjectAltName\nbin/lab verify dns-certs",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "ExternalDNS documentation",
        url: "https://kubernetes-sigs.github.io/external-dns/latest/",
      },
      {
        title: "cert-manager: securing Gateway resources",
        url: "https://cert-manager.io/docs/usage/gateway/",
      },
    ],
  },
];

export async function seedK8sTrafficCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: K8S_TRAFFIC_COURSE_SLUG },
    update: {},
    create: {
      title: "Kubernetes Traffic: Gateway API, Rate Limiting and Network Policies",
      slug: K8S_TRAFFIC_COURSE_SLUG,
      description:
        "Most clusters still bring traffic in with an Ingress whose real settings hide in one controller's annotations, put rate limits wherever someone had time, and let every pod reach every other pod. This course takes the traffic of a cluster in hand, from the edge to the inside: where a rate limit belongs and how to watch it work, how to move from Ingress to Gateway API, how to run a canary with retries and timeouts, what a CNI does and how to choose one, how to make a namespace deny everything and then allow each flow, whether you need a service mesh, and how controllers can write your DNS records and certificates.\n\nEverything runs on your own machine: a kind cluster with three nodes and a small shop app, Envoy Gateway as the Gateway API implementation, a second small kind cluster for Cilium, Istio in ambient mode, a DNS server for ExternalDNS, and cert-manager with a CA of the lab's own. The starter repository, k8s-practice-starter, creates the cluster with `bin/lab up` and prepares each lesson with `bin/lab start <scenario>`. No account, no cloud, no cost. The lessons use kind v0.33.0 with the node image kindest/node:v1.37.0, kubectl 1.37, Helm 4.3, Envoy Gateway v1.10.0 with Gateway API v1.6.1, Cilium 1.20.5, Istio 1.32.1, ExternalDNS 0.24.0 and cert-manager v1.21.3.\n\nEvery lesson ends on evidence you can check yourself, and on `bin/lab verify <scenario>`. A final assessment and a hands-on lab, the shop published through the Gateway over HTTPS with a limit per client and a namespace that denies by default, close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "AI_HOMELAB",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/kubernetes-traffic-gateway-api-rate-limiting-network-policies.svg",
      outcomes: [
        "Decide where a rate limit belongs: at the gateway, in the app, or in a mesh",
        "Limit each client on a route with Envoy Gateway, and count the answers 429 of a burst",
        "Explain why a local rate limit lets twice as many requests through with two replicas, and make it global with Redis",
        "Translate an Ingress into a GatewayClass, a Gateway and an HTTPRoute, each with its own owner",
        "Let a Gateway accept routes only from chosen namespaces, and read in a route's status why it is refused",
        "Run a canary by weight and by header, retry a flaky backend's 503s, and cut a slow backend short with a timeout",
        "Explain what a CNI plugin does, see a cluster without one, and install Cilium in kind",
        "Make a namespace deny all traffic in both directions, then allow DNS and each flow, and prove what stays blocked",
        "Add workloads to Istio's ambient mesh, read their identities, and allow callers by identity",
        "Let ExternalDNS write a route's name into DNS and cert-manager issue a Gateway's certificate, and know what needs a real provider",
      ],
      prerequisites: [
        "Docker, with about 4 CPUs and 8 GB of memory for it",
        "kind 0.33 or newer, kubectl 1.37, Helm 4, jq, curl, Python 3 and OpenSSL 3 or newer as `openssl` (on macOS, Homebrew's openssl, not the built-in LibreSSL)",
        "macOS, Linux or Windows with WSL2",
        "Internet access: the lab pulls images from Docker Hub, quay.io, gcr.io and registry.k8s.io the first time, and Helm charts from docker.io, charts.jetstack.io, blob.istio.io, helm.cilium.io and kubernetes-sigs.github.io (the CNI and DNS lessons run `helm install` from the chart's repository)",
        "Basic kubectl: get, describe, logs and apply",
      ],
      estimatedDuration: 30,
    },
  });

  for (const lessonData of k8sTrafficLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${k8sTrafficLessons.length} lessons`);
}
