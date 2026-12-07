/**
 * Kubernetes Behind a Corporate Network: Custom CAs, Private Registries and OIDC Sign-In (DRAFT).
 *
 * Eight lessons. Generated from the verified course (screenshare-recorder, lessons/k8s-corpnet): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const K8S_CORPNET_COURSE_SLUG = "kubernetes-corporate-network-ca-registry-oidc";

export const k8sCorpnetLessons = [
  {
    title: "x509: certificate signed by unknown authority",
    slug: "x509-certificate-signed-by-unknown-authority",
    description: "The cluster's nodes reach the internet through a company proxy that inspects TLS, and a new image pull fails. Read the x509 error in the events, and containerd's proxy setting. Then read the certificate chain the proxy shows with `openssl s_client`: the certificate for a public registry was issued by the company's proxy CA, under the company root. Verify the same chain with the company root, and check the root's fingerprint. See the three places a root must reach, then trust it on the nodes: curl on a node works at once, the pull only after containerd restarts. `bin/lab verify x509` proves the result. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get pods -l app=web\nkubectl events --types=Warning | grep -m1 x509\ndocker exec practice-worker systemctl show containerd -p Environment\nopenssl s_client -proxy localhost:3128 -connect public.ecr.aws:443 -servername public.ecr.aws \\\n  -showcerts </dev/null 2>/dev/null | grep -E '^ [0-9] s:|^   i:'\nopenssl s_client -connect public.ecr.aws:443 -servername public.ecr.aws \\\n  -showcerts </dev/null 2>/dev/null | grep -E '^ [0-9] s:|^   i:'\nopenssl s_client -proxy localhost:3128 -connect public.ecr.aws:443 </dev/null 2>&1 \\\n  | grep 'Verify return'\nopenssl s_client -proxy localhost:3128 -connect public.ecr.aws:443 -CAfile corp/pki/root-ca.pem \\\n  </dev/null 2>&1 | grep 'Verify return'\nopenssl x509 -in corp/pki/root-ca.pem -noout -subject -fingerprint -sha256 | tr -d :\nfor n in practice-worker practice-worker2; do \\\n  docker cp -q corp/pki/root-ca.pem $n:/usr/local/share/ca-certificates/corp-root-ca.crt; \\\n  docker exec $n update-ca-certificates | grep added; done\ndocker exec practice-worker \\\n  curl -s -o /dev/null -w '%{http_code}\\n' -x http://corp-proxy:8080 https://public.ecr.aws/v2/\nkubectl delete pod -l app=web --field-selector=status.phase=Pending\nkubectl get pods -l app=web\nfor n in practice-worker practice-worker2; do docker exec $n systemctl restart containerd; done\nkubectl delete pod -l app=web --field-selector=status.phase=Pending\nkubectl rollout status deployment/web --timeout=120s\ncurl -s localhost:30080/\nbin/lab verify x509",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "OpenSSL: s_client",
        url: "https://docs.openssl.org/master/man1/openssl-s_client/",
      },
      {
        title: "Kubernetes Recipes: Podman TLS x509 behind a corporate proxy",
        url: "https://kubernetes.recipes/recipes/troubleshooting/podman-tls-x509-corporate-proxy/",
      },
      {
        title: "Kubernetes Recipes: custom CA in Kubernetes",
        url: "https://kubernetes.recipes/recipes/security/custom-ca-kubernetes/",
      },
    ],
  },
  {
    title: "Trust a custom CA on nodes, in containerd and in pods",
    slug: "trust-a-custom-ca-on-nodes-in-containerd-and-in-pods",
    description: "The nodes trust the company root, yet an app in a pod fails behind the proxy: a pod reads the trust store of its image, not the node's. Install trust-manager from its chart at a pinned version, add the company root as a source, and read and apply one Bundle that delivers the public roots and the company root as a ConfigMap to every namespace with a label. Mount the bundle over the app's certificate folder, with no new image and no code change, and give a second namespace the bundle with one label. `bin/lab verify trust-layers` proves it.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl logs deploy/checker --tail=1\ndocker exec practice-worker \\\n  curl -s -o /dev/null -w '%{http_code}\\n' -x http://corp-proxy:8080 https://example.com/\nkubectl exec deploy/checker -- python3 -c 'import ssl; print(ssl.get_default_verify_paths().cafile)'\nhelm install trust-manager trust-manager --repo https://charts.jetstack.io --version v0.26.0 \\\n  -n trust-manager --create-namespace -f corp/trust/trust-manager-values.yaml --wait -o json \\\n  | jq -r .info.status\nkubectl create configmap corp-root-ca -n trust-manager --from-file=root-ca.pem=corp/pki/root-ca.pem\ncat corp/trust/bundle.yaml\nkubectl apply -f corp/trust/bundle.yaml\nkubectl label namespace shop corp.example/trust=enabled\nkubectl get configmap corp-trust -o jsonpath='{.data.ca-certificates\\.crt}' | grep -c 'BEGIN CERTIFICATE'\ncat corp/trust/checker-trust.yaml\nkubectl patch deployment checker --patch-file corp/trust/checker-trust.yaml\nkubectl rollout status deployment/checker --timeout=90s\nkubectl logs deploy/checker --tail=1\nkubectl create namespace team-a\nkubectl label namespace team-a corp.example/trust=enabled\nkubectl get configmap corp-trust -n team-a\nbin/lab verify trust-layers",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "trust-manager documentation",
        url: "https://cert-manager.io/docs/trust/trust-manager/",
      },
      {
        title: "Kubernetes Recipes: custom CA in Kubernetes",
        url: "https://kubernetes.recipes/recipes/security/custom-ca-kubernetes/",
      },
      {
        title: "Kubernetes Recipes: custom CA in OpenShift",
        url: "https://kubernetes.recipes/recipes/security/custom-ca-openshift/",
      },
    ],
  },
  {
    title: "A private registry with its own certificate",
    slug: "a-private-registry-with-its-own-certificate",
    description: "The company registry serves HTTPS with a certificate from the company's issuing CA and asks for a login. Read the x509 error, then the registry's chain and its subject alternative name. Trust the company root for that registry only, in containerd's per-registry settings, without a restart. The next error asks for credentials: create an image pull secret and name it in the pod template. Then hand the same login to every pod of a namespace through its service account, and see it injected into a new pod. `bin/lab verify private-registry` proves it.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl get pods -n team-a\nkubectl events -n team-a --types=Warning | grep -m1 x509\nopenssl s_client -connect localhost:5443 -servername registry.corp.example -showcerts \\\n  </dev/null 2>/dev/null | grep -E '^ [0-9] s:|^   i:'\nopenssl s_client -connect localhost:5443 -servername registry.corp.example </dev/null 2>/dev/null \\\n  | openssl x509 -noout -ext subjectAltName\ncat corp/registry/hosts.toml\nfor n in practice-worker practice-worker2; do d=/etc/containerd/certs.d/registry.corp.example; \\\n  docker exec $n mkdir -p $d; docker cp -q corp/pki/root-ca.pem $n:$d/corp-root-ca.pem; \\\n  docker cp -q corp/registry/hosts.toml $n:$d/hosts.toml; done\nkubectl delete pod -n team-a -l app=web\nkubectl events -n team-a --types=Warning | grep -m1 'basic auth'\nkubectl create secret docker-registry corp-registry -n team-a --docker-server=registry.corp.example \\\n  --docker-username=puller --docker-password=corp-practice-only\nkubectl patch deployment web -n team-a \\\n  -p '{\"spec\":{\"template\":{\"spec\":{\"imagePullSecrets\":[{\"name\":\"corp-registry\"}]}}}}'\nkubectl rollout status deployment/web -n team-a --timeout=90s\nkubectl create secret docker-registry corp-registry -n team-b --docker-server=registry.corp.example \\\n  --docker-username=puller --docker-password=corp-practice-only\nkubectl patch serviceaccount default -n team-b -p '{\"imagePullSecrets\":[{\"name\":\"corp-registry\"}]}'\nkubectl create deployment web -n team-b --image=registry.corp.example/shop/web:1.0\nkubectl rollout status deployment/web -n team-b --timeout=90s\nkubectl get pods -n team-b -l app=web -o jsonpath='{.items[0].spec.imagePullSecrets}{\"\\n\"}'\nbin/lab verify private-registry",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "containerd: registry host configuration",
        url: "https://github.com/containerd/containerd/blob/main/docs/hosts.md",
      },
      {
        title: "Kubernetes: pull an image from a private registry",
        url: "https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/",
      },
      {
        title: "Kubernetes Recipes: private container registry",
        url: "https://kubernetes.recipes/recipes/deployments/private-container-registry-kubernetes/",
      },
      {
        title: "Kubernetes Recipes: image pull secrets",
        url: "https://kubernetes.recipes/recipes/configuration/image-pull-secrets/",
      },
    ],
  },
  {
    title: "HTTP proxies: HTTP_PROXY, NO_PROXY and the cluster's own addresses",
    slug: "http-proxies-http-proxy-no-proxy-and-the-cluster-s-own-addresses",
    description: "An app behind the proxy reaches the internet, and its calls to the shop's own api go to the proxy too, which refuses them. Find the cluster's Service range, pod ranges and DNS domain, and write them into NO_PROXY. See why a short Service name still goes to the proxy, and that Python's urllib ignores CIDR ranges in NO_PROXY. Then fix containerd's own proxy settings on the nodes, so that pulls from the internal registry go direct. `bin/lab verify proxy-env` proves it.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl logs deploy/checker --tail=3\nkubectl set env deployment/checker --list | grep PROXY\nkubectl get pod -n kube-system -l component=kube-apiserver -o yaml | grep service-cluster-ip-range\nkubectl get nodes -o jsonpath='{.items[*].spec.podCIDR}{\"\\n\"}'\nkubectl exec deploy/web -- cat /etc/resolv.conf\nkubectl set env deployment/checker \\\n  NO_PROXY=localhost,127.0.0.1,.svc,.cluster.local,10.96.0.0/20,10.244.0.0/16\nkubectl rollout status deployment/checker --timeout=90s\nkubectl logs deploy/checker --tail=3\nkubectl exec deploy/checker -- \\\n  python3 -c 'import urllib.request as u; print(u.proxy_bypass(\"10.96.0.1\"))'\nkubectl set env deployment/checker \\\n  NO_PROXY=localhost,127.0.0.1,api,.svc,.cluster.local,10.96.0.0/20,10.244.0.0/16\nkubectl rollout status deployment/checker --timeout=90s\nkubectl logs deploy/checker --tail=3\nkubectl events -n team-a --types=Warning | grep -m1 Forbidden\ndocker exec practice-worker systemctl show containerd -p Environment\nfor n in practice-worker practice-worker2; do \\\n  docker exec $n sed -i 's/practice-registry\"/practice-registry,.corp.example\"/' \\\n    /etc/systemd/system/containerd.service.d/corp-proxy.conf; \\\n  docker exec $n sh -c 'systemctl daemon-reload && systemctl restart containerd'; done\nkubectl delete pod -n team-a -l app=web\nkubectl rollout status deployment/web -n team-a --timeout=90s\nbin/lab verify proxy-env",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "containerd: registry host configuration",
        url: "https://github.com/containerd/containerd/blob/main/docs/hosts.md",
      },
      {
        title: "Kubernetes Recipes: Podman TLS x509 behind a corporate proxy",
        url: "https://kubernetes.recipes/recipes/troubleshooting/podman-tls-x509-corporate-proxy/",
      },
    ],
  },
  {
    title: "Sign in to kubectl with OIDC",
    slug: "sign-in-to-kubectl-with-oidc",
    description: "Dex, the company's identity provider, runs in the cluster with demo users and their groups. Read its discovery document, get an ID token with curl, and read its claims: issuer, audience, email and groups. Store the token as a kubeconfig user and see the API server refuse it. Then give the API server an authentication configuration that trusts Dex, with the company root inline and the claims mapped to a user name and groups with a prefix. The API server reloads it within seconds, `kubectl auth whoami` shows the company identity, and `bin/lab verify oidc-signin` proves it.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "curl -s --cacert corp/pki/root-ca.pem https://localhost:30556/dex/.well-known/openid-configuration \\\n  | jq '{issuer, token_endpoint}'\ngrep -A4 'email: alice' corp/oidc/dex-values.yaml\nTOKEN=$(curl -s --cacert corp/pki/root-ca.pem https://localhost:30556/dex/token \\\n  -d grant_type=password -d client_id=kubectl -d client_secret=kubectl-practice-only \\\n  -d username=alice@corp.example -d password=alice-practice-only -d scope='openid email groups' \\\n  | jq -r .id_token)\njq -R 'split(\".\")[1] | gsub(\"-\";\"+\") | gsub(\"_\";\"/\") | @base64d\n  | fromjson | {iss, aud, email, groups}' <<< \"$TOKEN\"\nkubectl config set-credentials alice --token=\"$TOKEN\"\nkubectl config set-context alice@practice --cluster=kind-practice --user=alice --namespace=shop\nkubectl --context alice@practice auth whoami\ndocker exec practice-control-plane \\\n  grep authentication-config /etc/kubernetes/manifests/kube-apiserver.yaml\nsed '/BEGIN/,/END/{/CERTIFICATE/!d;}' corp/oidc/auth-config.yaml\ndocker cp -q corp/oidc/auth-config.yaml practice-control-plane:/etc/kubernetes/auth/config.yaml\nuntil kubectl --context alice@practice auth whoami >/dev/null 2>&1; do sleep 2; done\nkubectl --context alice@practice auth whoami\nkubectl --context alice@practice get pods\nbin/lab verify oidc-signin",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: authenticating",
        url: "https://kubernetes.io/docs/reference/access-authn-authz/authentication/",
      },
      {
        title: "Dex documentation",
        url: "https://dexidp.io/docs/",
      },
      {
        title: "kubelogin on GitHub",
        url: "https://github.com/int128/kubelogin",
      },
      {
        title: "Kubernetes Recipes: OIDC authentication",
        url: "https://kubernetes.recipes/recipes/security/kubernetes-oidc-authentication-guide/",
      },
    ],
  },
  {
    title: "Groups to RBAC: who can do what",
    slug: "groups-to-rbac-who-can-do-what",
    description: "Two users are signed in with OIDC, and neither may do anything. Test a user's rights as the admin with impersonation, then bind the company's groups, not people: the shop's developers get the ClusterRole edit in their namespace with a RoleBinding, the platform team gets cluster-admin with a ClusterRoleBinding. Learn what the built-in roles allow, including that edit can read Secrets, and prove every right with the users' own sign-ins and `kubectl auth can-i`. `bin/lab verify oidc-rbac` proves it.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl config get-contexts\nkubectl --context bob@practice auth whoami\nkubectl --context bob@practice get pods\nkubectl auth can-i create deployments -n shop \\\n  --as=corp:bob@corp.example --as-group=corp:shop-developers\nkubectl create rolebinding shop-developers --clusterrole=edit --group=corp:shop-developers -n shop\nkubectl create clusterrolebinding platform-admins --clusterrole=cluster-admin \\\n  --group=corp:platform-admins\nkubectl get rolebinding shop-developers -n shop \\\n  -o custom-columns=NAME:.metadata.name,ROLE:.roleRef.name,GROUP:.subjects[0].name\nkubectl auth can-i create deployments -n shop \\\n  --as=corp:bob@corp.example --as-group=corp:shop-developers\nkubectl --context bob@practice auth can-i create deployments\nkubectl --context bob@practice auth can-i create deployments -n kube-system\nkubectl --context bob@practice auth can-i get secrets\nkubectl --context bob@practice auth can-i create rolebindings\nkubectl --context alice@practice auth can-i delete nodes -A\nkubectl --context bob@practice get pods\nbin/lab verify oidc-rbac",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes: RBAC authorization",
        url: "https://kubernetes.io/docs/reference/access-authn-authz/rbac/",
      },
      {
        title: "kubectl auth can-i",
        url: "https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i/",
      },
    ],
  },
  {
    title: "Rotate a CA without an outage",
    slug: "rotate-a-ca-without-an-outage",
    description: "An internal HTTPS service has a certificate from the company CA, and a client calls it every second. Make a new root CA and a server certificate from it with OpenSSL. Trust both roots at once with trust-manager, and wait until every client has them. Switch the server to the new certificate with a rolling restart, then remove the old root from the bundle. The client's log shows that not one request failed, and openssl verify shows that the bundle no longer accepts the old chain. `bin/lab verify ca-rotate` proves it.",
    sortOrder: 6,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "kubectl logs deploy/checker --tail=1\nopenssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -days 3650 \\\n  -subj '/O=Corp Example/CN=Corp Example Root CA 2' -addext keyUsage=critical,keyCertSign,cRLSign \\\n  -keyout corp/pki/root-ca-2.key -out corp/pki/root-ca-2.pem 2>/dev/null\nopenssl req -x509 -CA corp/pki/root-ca-2.pem -CAkey corp/pki/root-ca-2.key -days 90 \\\n  -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -subj /CN=intranet.shop.svc \\\n  -addext basicConstraints=critical,CA:FALSE -addext subjectAltName=DNS:intranet.shop.svc \\\n  -keyout corp/pki/intranet-2.key -out corp/pki/intranet-2.pem 2>/dev/null\nopenssl x509 -in corp/pki/intranet-2.pem -noout -subject -issuer\nkubectl create configmap corp-root-ca-2 -n trust-manager --from-file=root-ca.pem=corp/pki/root-ca-2.pem\ncat corp/trust/two-roots.yaml\nkubectl patch bundle corp-trust --type=merge --patch-file corp/trust/two-roots.yaml\nuntil kubectl logs deploy/checker --tail=1 | grep -q 'roots: 150'; do sleep 2; done\nkubectl logs deploy/checker --tail=1\nkubectl create secret tls intranet-tls --cert=corp/pki/intranet-2.pem --key=corp/pki/intranet-2.key \\\n  --dry-run=client -o yaml | kubectl replace -f -\nkubectl rollout restart deployment/intranet\nkubectl rollout status deployment/intranet --timeout=120s\nkubectl logs deploy/checker --tail=1\nkubectl patch bundle corp-trust --type=merge --patch-file corp/trust/new-root-only.yaml\nuntil kubectl logs deploy/checker --tail=1 | grep -q 'roots: 149'; do sleep 2; done\nkubectl logs deploy/checker | cut -c1-4 | sort | uniq -c\nkubectl get configmap corp-trust -o jsonpath='{.data.ca-certificates\\.crt}' > corp/pki/bundle.pem\nopenssl verify -CAfile corp/pki/bundle.pem -untrusted corp/pki/issuing-ca.pem corp/pki/intranet.pem\nopenssl verify -CAfile corp/pki/bundle.pem corp/pki/intranet-2.pem\nbin/lab verify ca-rotate",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "trust-manager documentation",
        url: "https://cert-manager.io/docs/trust/trust-manager/",
      },
      {
        title: "Kubernetes: manage TLS certificates in a cluster",
        url: "https://kubernetes.io/docs/tasks/tls/managing-tls-in-a-cluster/",
      },
    ],
  },
  {
    title: "Is your cluster ready for post-quantum TLS?",
    slug: "is-your-cluster-ready-for-post-quantum-tls",
    description: "Check what can be checked today, with OpenSSL 4. List its ML-KEM key exchange algorithms, then read the group each TLS endpoint negotiates: the API server, the company registry, Dex and the company proxy all use the hybrid X25519MLKEM768. See that TLS 1.2 is still accepted with a classic key exchange, that the cluster's certificates are RSA and ECDSA, and that kubeadm offers no post-quantum signatures. Make an ML-DSA certificate, serve it, and see kubectl refuse the handshake: certificates wait for upstream. `bin/lab verify pq-ready` proves the report.",
    sortOrder: 7,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "openssl version | cut -d' ' -f1-2\nopenssl list -kem-algorithms | grep -i mlkem\nS=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')\nfor ep in ${S#https://} localhost:5443 localhost:30556; do printf '%-18s ' $ep; \\\n  openssl s_client -connect $ep </dev/null 2>/dev/null | grep -o 'group: .*'; done | tee pq-report.txt\nopenssl s_client -proxy localhost:3128 -connect example.com:443 </dev/null 2>/dev/null \\\n  | grep -o 'group: .*'\nopenssl s_client -connect ${S#https://} -tls1_2 </dev/null 2>/dev/null \\\n  | grep -E '^Protocol|Peer Temp Key'\nS=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')\nfor ep in ${S#https://} localhost:5443 localhost:30556; do printf '%-18s ' $ep; \\\n  openssl s_client -connect $ep </dev/null 2>/dev/null | openssl x509 -noout -text \\\n  | grep -m1 'Public Key Algorithm' | sed 's/^ *//'; done\nkubectl get configmap kubeadm-config -n kube-system -o yaml | grep encryptionAlgorithm\nopenssl req -x509 -newkey ML-DSA-65 -nodes -days 30 -subj /CN=localhost \\\n  -addext subjectAltName=DNS:localhost -keyout corp/pki/mldsa.key -out corp/pki/mldsa.pem 2>/dev/null\nopenssl s_server -accept 127.0.0.1:18443 -cert corp/pki/mldsa.pem -key corp/pki/mldsa.key -www \\\n  >/dev/null 2>&1 &\nopenssl s_client -connect localhost:18443 -CAfile corp/pki/mldsa.pem </dev/null 2>&1 \\\n  | grep -E 'Peer signature type|Verify return'\nkubectl get --raw / --server https://localhost:18443 --certificate-authority corp/pki/mldsa.pem\npkill -f 's_server -accept 127.0.0.1:18443'\nbin/lab verify pq-ready",
      },
    ],
    resources: [
      {
        title: "Lab files: k8s-practice-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/k8s-practice-starter.zip",
      },
      {
        title: "Kubernetes blog: post-quantum cryptography in Kubernetes",
        url: "https://kubernetes.io/blog/2025/07/18/pqc-in-k8s/",
      },
      {
        title: "Kubernetes Recipes: post-quantum cryptography in Kubernetes",
        url: "https://kubernetes.recipes/recipes/security/post-quantum-cryptography-kubernetes/",
      },
    ],
  },
];

export async function seedK8sCorpnetCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: K8S_CORPNET_COURSE_SLUG },
    update: {},
    create: {
      title: "Kubernetes Behind a Corporate Network: Custom CAs, Private Registries and OIDC Sign-In",
      slug: K8S_CORPNET_COURSE_SLUG,
      description:
        "Most Kubernetes tutorials assume an open internet and a laptop with admin rights. Inside a company, the first image pull fails with \"x509: certificate signed by unknown authority\", the internal registry has a certificate from a company CA, the proxy settings break the cluster's own traffic, and everybody wants to sign in with the company's identity instead of a shared admin file. This course is where those tutorials stop: it makes a cluster trust the company CA in every layer, pull from a private registry, get the proxy right, and sign people in with OIDC, with their groups mapped to RBAC.\n\nEverything runs on your own machine: a kind cluster with three nodes and a small shop app, and around it a made-up company network for corp.example. The company root CA is made with OpenSSL; a proxy container (mitmproxy) inspects TLS and signs what it intercepts with the company's proxy CA; a registry container serves registry.corp.example with a certificate from the company's issuing CA; trust-manager hands out the company's trust bundle; Dex is the company's identity provider, with demo users and their groups. The starter repository, k8s-practice-starter, creates the cluster with `bin/lab up` and prepares each lesson with `bin/lab start <scenario>`. No account, no cloud, no cost. The lessons use kind v0.33.0 with the node image kindest/node:v1.37.0, kubectl 1.37, Helm 4.3, OpenSSL 4.1, trust-manager v0.26.0 and Dex v2.46.0.\n\nEvery lesson ends on evidence you can check yourself, and on `bin/lab verify <scenario>`. A final assessment and a hands-on lab, a new team that gets a namespace, registry access and sign-in, close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "ADVANCED",
      track: "AI_HOMELAB",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/kubernetes-corporate-network-ca-registry-oidc.svg",
      outcomes: [
        "Read \"x509: certificate signed by unknown authority\" for what it is: a missing root, not a broken image or a broken registry",
        "Read the certificate chain behind a TLS-inspecting proxy with openssl s_client, and verify it against the company root",
        "Trust the company root on the nodes, and know why containerd needs a restart to see it",
        "Deliver the company's trust bundle to every namespace with trust-manager, and mount it into pods without changing images",
        "Trust a private registry's CA in containerd for that registry only, and give namespaces their login through pull secrets and service accounts",
        "Write NO_PROXY for the cluster's own Service and pod ranges and names, for pods and for containerd, and know how programs read it differently",
        "Sign in to kubectl with an ID token from an OIDC provider, and configure the API server to trust it with an authentication configuration",
        "Map the company's groups to roles with RoleBindings and ClusterRoleBindings, and prove each right with kubectl auth can-i",
        "Rotate a root CA in the order that keeps every client working, and prove that no request failed",
        "Check which TLS key exchange each endpoint negotiates today, and what post-quantum certificates still wait for",
      ],
      prerequisites: [
        "Docker, with about 4 CPUs and 8 GB of memory for it",
        "kind 0.33 or newer, kubectl 1.37, Helm 4, jq, curl and Python 3",
        "OpenSSL 3 or newer as `openssl` (OpenSSL 4 for the post-quantum lesson)",
        "macOS, Linux or Windows with WSL2",
        "Internet access: the lab pulls images from Docker Hub, gcr.io, quay.io, ghcr.io and public.ecr.aws and Helm charts from charts.jetstack.io, charts.dexidp.io and github.com, and the lab's own proxy connects directly to public.ecr.aws and example.com, not through your company's proxy",
        "Basic kubectl: get, describe, logs and apply",
      ],
      estimatedDuration: 34,
    },
  });

  for (const lessonData of k8sCorpnetLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${k8sCorpnetLessons.length} lessons`);
}
