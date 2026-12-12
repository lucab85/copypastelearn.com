/**
 * Ship Containers With Fewer CVEs: Scan, SBOM, Sign (DRAFT).
 *
 * Six lessons. Generated from the verified course (screenshare-recorder, lessons/scan-sbom-sign): the code snippets are the
 * files typed on camera and the commands of each lesson, copied as they are. Nothing here is published: the course and
 * its lessons are DRAFT, `announced` is false, there is no video. A package import (`pnpm course:import`) adds the
 * videos, transcripts, durations, the final assessment and the Hands-On Lab text to the same lessons (same slugs).
 *
 * Idempotent, same style as the goose and MCP course seeds:
 *   - the course upsert has `update: {}`: a re-run never resets a status or a field edited in the admin;
 *   - lesson upserts refresh the text fields only (never `status`, `videoPlaybackId` or `durationSeconds`).
 */

import type { PrismaClient } from "@prisma/client";

export const SCAN_SBOM_SIGN_COURSE_SLUG = "ship-containers-with-fewer-cves-scan-sbom-sign";

export const scanSbomSignLessons = [
  {
    title: "Trivy or Grype: scan one image and read the report",
    slug: "trivy-or-grype-scan-one-image-and-read-the-report",
    description: "`bin/lab start scan` builds webapp 1.0, a small Python service on Debian with an old requirements file. Look at the wrapper that runs Trivy's own image, pinned by digest, with every database update turned off, and where the official installs are. Name the image by its digest, scan it with both tools to JSON, and count the findings by severity and by fix status with jq. Read the one critical finding in both reports: the same certifi advisory, with a CVE ID in Trivy's report and a GitHub advisory ID in Grype's. Keep only what can be fixed today, see the two scanners nearly agree, and prove it with `bin/lab verify scan`. The narration is a synthetic voice made from the author's own voice.",
    sortOrder: 0,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat bin/trivy\nIMG=$(docker image inspect -f '{{index .RepoDigests 0}}' webapp:1.0); echo $IMG\nbin/trivy image -f json -o reports/trivy.json $IMG\nbin/grype $IMG -o json --file reports/grype.json\njq -r '.Results[].Vulnerabilities[]?.Severity' reports/trivy.json | sort | uniq -c\njq -r '.matches[].vulnerability.severity' reports/grype.json | sort | uniq -c\njq '.Results[].Vulnerabilities[]? | select(.Severity == \"CRITICAL\")\n  | {PkgName, VulnerabilityID, InstalledVersion, FixedVersion, Status}' reports/trivy.json\njq '.matches[] | select(.vulnerability.severity == \"Critical\")\n  | {name: .artifact.name, id: .vulnerability.id, fix: .vulnerability.fix.versions,\n     related: [.relatedVulnerabilities[].id]}' reports/grype.json\njq -r '.Results[].Vulnerabilities[]?.Status' reports/trivy.json | sort | uniq -c\njq -r '.matches[].vulnerability.fix.state' reports/grype.json | sort | uniq -c\nbin/trivy image --ignore-unfixed -f json -o reports/fixed.json $IMG\njq '[.Results[].Vulnerabilities[]?] | length' reports/fixed.json\nbin/grype $IMG --only-fixed -o json | jq '.matches | length'\nbin/lab verify scan",
      },
    ],
    resources: [
      {
        title: "Lab files: secure-images-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/secure-images-starter.zip",
      },
      {
        title: "Trivy docs: vulnerability scanning",
        url: "https://trivy.dev/docs/latest/scanner/vulnerability/",
      },
      {
        title: "Trivy docs: installation",
        url: "https://trivy.dev/docs/latest/getting-started/installation/",
      },
      {
        title: "Grype docs: installation",
        url: "https://oss.anchore.com/docs/installation/grype/",
      },
      {
        title: "Trivy docs: the vulnerability database",
        url: "https://trivy.dev/docs/latest/configuration/db/",
      },
      {
        title: "Luca Berton: Trivy vs Grype",
        url: "https://lucaberton.com/blog/trivy-vs-grype-2026/",
      },
    ],
  },
  {
    title: "Why two scanners disagree: databases, unfixed CVEs, VEX, an ignore file that expires",
    slug: "why-two-scanners-disagree-databases-unfixed-cves-vex-an-ignore-file-that-expires",
    description: "`bin/lab start triage` scans webapp 1.0 with both tools. Count each report by type of package, and explain every gap: Debian's temporary TEMP IDs that only Trivy lists, the Python packages Trivy reads from pip's own CycloneDX file, the python program that only Grype matches against NVD, and one OpenSSL CVE rated low by one tool and high by the other. On the Alpine base image, see why one scanner's zero is not the same as nothing affected. Record decisions: an OpenVEX statement that both tools honour, and a Trivy ignore file whose entries expire. Prove it with `bin/lab verify triage`.",
    sortOrder: 1,
    codeSnippets: [
      {
        label: ".trivyignore.yaml",
        language: "yaml",
        code: "vulnerabilities:\n  - id: CVE-2026-88823\n    statement: fixed by the next base image update; check again then\n    expired_at: 2027-06-30\n  - id: CVE-2026-107493\n    statement: accepted until the spring release only\n    expired_at: 2026-06-30",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "IMG=$(docker image inspect -f '{{index .RepoDigests 0}}' webapp:1.0)\njq -r '.Results[] | \"\\(.Type) \\(.Vulnerabilities | length)\"' reports/trivy.json\njq -r '.matches[].artifact.type' reports/grype.json | sort | uniq -c\ngrep -c '\"VulnerabilityID\": \"TEMP-' reports/trivy.json\njq -r '.Results[1].Vulnerabilities[].PkgName' reports/trivy.json | sort | uniq -c\ndocker run --rm webapp:1.0 find / -name bom.cdx.json -not -path '/proc/*'\njq -r '.matches[] | select(.artifact.type == \"binary\")\n  | \"\\(.artifact.name) \\(.artifact.version)\"' reports/grype.json | uniq -c\njq -c '.Results[0].Vulnerabilities[] | select(.VulnerabilityID == \"CVE-2026-88823\")\n  | [.PkgName, .Severity, .VendorSeverity]' reports/trivy.json | head -1\njq -c '.matches[] | select(.vulnerability.id == \"CVE-2026-88823\")\n  | [.artifact.name, .vulnerability.severity, .vulnerability.cvss[0].metrics.baseScore]' \\\n  reports/grype.json | head -1\nbin/trivy image --pkg-types os python:3.13.18-alpine3.25\nbin/grype python:3.13.18-alpine3.25 --only-notfixed\njq '.statements[0]' vex/webapp.openvex.json\nbin/trivy image --vex vex/webapp.openvex.json -f json -o reports/vex.json $IMG\ngrep -c '\"CVE-2026-148636\"' reports/trivy.json reports/vex.json\nbin/grype $IMG --vex vex/webapp.openvex.json -o json --file reports/vex-grype.json\njq -c '.ignoredMatches[] | [.vulnerability.id, .appliedIgnoreRules]' reports/vex-grype.json\nbin/trivy image --ignorefile .trivyignore.yaml -f json -o reports/ignored.json $IMG\ngrep -oE '\"CVE-2026-(88823|107493)\"' reports/ignored.json | sort | uniq -c\nbin/lab verify triage",
      },
    ],
    resources: [
      {
        title: "Lab files: secure-images-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/secure-images-starter.zip",
      },
      {
        title: "Trivy docs: filtering and ignore files",
        url: "https://trivy.dev/docs/latest/configuration/filtering/",
      },
      {
        title: "Trivy docs: VEX files",
        url: "https://trivy.dev/docs/latest/supply-chain/vex/file/",
      },
      {
        title: "OpenVEX specification",
        url: "https://github.com/openvex/spec/blob/main/OPENVEX-SPEC.md",
      },
      {
        title: "Grype docs: filtering results",
        url: "https://oss.anchore.com/docs/guides/vulnerability/filter-results/",
      },
    ],
  },
  {
    title: "Fewer CVEs by design: multi-stage builds, minimal base images, pinning by digest",
    slug: "fewer-cves-by-design-multi-stage-builds-minimal-base-images-pinning-by-digest",
    description: "`bin/lab start fewer-cves` builds webapp 1.0 and scans it. Rewrite its requirements with current versions, and its Dockerfile with a build stage and a run stage on Python's Alpine image, pinned by tag and digest, without pip and without root. Build webapp 2.0, compare the sizes, and scan it again by digest: on the course's databases, from hundreds of findings to none in Trivy and nineteen in Grype, all in the base image. Run the app to see that it still answers, and prove it with `bin/lab verify fewer-cves`.",
    sortOrder: 2,
    codeSnippets: [
      {
        label: "app/requirements.txt",
        language: "text",
        code: "requests==2.34.2\nurllib3==2.8.0\nidna==3.22\ncertifi==2026.11.20\ncharset-normalizer==3.5.3",
      },
      {
        label: "app/Dockerfile",
        language: "text",
        code: "# the base image: the tag for people, the digest for Docker\nARG BASE=python:3.13.18-alpine3.25@sha256:87f4d9a392eadb3a39dc97fbed5a9cc78656c84b3d9b90661ec819ac16aa44c5\n\n# build stage: pip and the downloads stay here\nFROM $BASE AS build\nCOPY requirements.txt .\nRUN pip install --no-cache-dir --target /deps -r requirements.txt\n\n# run stage: the app and its packages, no pip, not root\nFROM $BASE\nRUN python -m pip uninstall -y -q pip\nCOPY --from=build /deps /deps\nCOPY app.py /app/\nENV PYTHONPATH=/deps\nUSER 10001\nEXPOSE 8000\nCMD [\"python\", \"/app/app.py\"]",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "cat app/Dockerfile\njq '[.Results[].Vulnerabilities[]?] | length' reports/1.0-trivy.json\njq '.matches | length' reports/1.0-grype.json\ncat app/requirements.txt\ndocker image inspect -f '{{index .RepoDigests 0}}' python:3.13.18-alpine3.25\ndocker build -t webapp:2.0 app\ndocker image ls webapp\nIMG=$(docker image inspect -f '{{index .RepoDigests 0}}' webapp:2.0); echo $IMG\nbin/trivy image -f json -o reports/2.0-trivy.json $IMG\njq '[.Results[].Vulnerabilities[]?] | length' reports/2.0-trivy.json\nbin/grype $IMG -o json --file reports/2.0-grype.json\njq -r '.matches[].vulnerability.severity' reports/2.0-grype.json | sort | uniq -c\njq -r '.matches[].artifact.name' reports/2.0-grype.json | sort | uniq -c\ndocker run -d --rm --name webapp -p 127.0.0.1:8075:8000 webapp:2.0\ncurl -s --retry 5 --retry-all-errors localhost:8075/version\nbin/lab verify fewer-cves",
      },
    ],
    resources: [
      {
        title: "Lab files: secure-images-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/secure-images-starter.zip",
      },
      {
        title: "Docker docs: multi-stage builds",
        url: "https://docs.docker.com/build/building/multi-stage/",
      },
      {
        title: "Docker docs: building best practices",
        url: "https://docs.docker.com/build/building/best-practices/",
      },
      {
        title: "Luca Berton: Dockerfile best practices",
        url: "https://lucaberton.com/blog/dockerfile-best-practices-2026/",
      },
    ],
  },
  {
    title: "SBOMs with Syft and BuildKit attestations, and what to hand a customer",
    slug: "sboms-with-syft-and-buildkit-attestations-and-what-to-hand-a-customer",
    description: "`bin/lab start sbom` builds webapp 2.0 and starts the local registry. List the image's packages with Syft, write SPDX and CycloneDX SBOMs in one run, and read one package with its license, CPE and package URL. Scan the SBOM with Grype, without the image. Build and push the image with BuildKit's SBOM and provenance attestations, and read both back from the registry. Then decide what to hand a customer, and learn the EU Cyber Resilience Act's dates and what it asks of an SBOM. Prove it with `bin/lab verify sbom`.",
    sortOrder: 3,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "bin/syft webapp:2.0 | grep -vw apk\nbin/syft webapp:2.0 -o json | jq -r '.artifacts[].type' | sort | uniq -c\nbin/syft -q webapp:2.0 -o spdx-json=reports/webapp-2.0.spdx.json \\\n  -o cyclonedx-json=reports/webapp-2.0.cdx.json\njq '{spdxVersion, name, creators: .creationInfo.creators}' reports/webapp-2.0.spdx.json\njq '.packages[] | select(.name == \"requests\")\n  | {name, versionInfo, licenseDeclared, refs: [.externalRefs[].referenceLocator]}' \\\n  reports/webapp-2.0.spdx.json\njq -r '.components[].type' reports/webapp-2.0.cdx.json | sort | uniq -c\nbin/grype sbom:reports/webapp-2.0.spdx.json -o json | jq '.matches | length'\ndocker buildx build -q --sbom=true --provenance=mode=max \\\n  -t localhost:5075/webapp:2.0 --push app\ndocker buildx imagetools inspect localhost:5075/webapp:2.0\ndocker buildx imagetools inspect localhost:5075/webapp:2.0 \\\n  --format '{{json .SBOM}}' | jq '.SPDX.packages | length'\ndocker buildx imagetools inspect localhost:5075/webapp:2.0 --format '{{json .Provenance}}' \\\n  | jq -r '.SLSA.buildDefinition.resolvedDependencies[].uri'\nls -1 reports\nbin/lab verify sbom",
      },
    ],
    resources: [
      {
        title: "Lab files: secure-images-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/secure-images-starter.zip",
      },
      {
        title: "Syft docs: CLI reference",
        url: "https://oss.anchore.com/docs/reference/syft/cli/",
      },
      {
        title: "Docker docs: SBOM attestations",
        url: "https://docs.docker.com/build/metadata/attestations/sbom/",
      },
      {
        title: "CycloneDX specification overview",
        url: "https://cyclonedx.org/specification/overview/",
      },
      {
        title: "European Commission: Cyber Resilience Act summary",
        url: "https://digital-strategy.ec.europa.eu/en/policies/cra-summary",
      },
    ],
  },
  {
    title: "Sign and verify with cosign key pairs and a local registry",
    slug: "sign-and-verify-with-cosign-key-pairs-and-a-local-registry",
    description: "`bin/lab start sign` builds webapp 2.0, writes its SBOM, and starts the local registry. Push the image and keep its digest, generate a demo key pair, and sign the digest with a signing config that names no transparency log, so nothing leaves your machine. Verify the signature, then push another image under the same tag and see verification by tag fail while the digest still verifies. Sign the SBOM as an attestation, read it back, and see both in the registry. Learn how keyless signing differs, and prove it with `bin/lab verify sign`.",
    sortOrder: 4,
    codeSnippets: [
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "docker tag webapp:2.0 localhost:5075/webapp:2.0 && docker push -q localhost:5075/webapp:2.0\nIMG=localhost:5075/webapp@$(docker image inspect -f '{{.Id}}' webapp:2.0); echo $IMG\ncat bin/cosign\nexport COSIGN_PASSWORD=lab-only-password\nbin/cosign generate-key-pair\nhead -1 cosign.key; cat cosign.pub\nbin/cosign signing-config create --out signing-config.json && jq -c . signing-config.json\nbin/cosign sign --key cosign.key --signing-config signing-config.json $IMG\nbin/cosign verify --key cosign.pub --insecure-ignore-tlog=true $IMG | jq .\ndocker tag webapp:1.0 localhost:5075/webapp:2.0 && docker push -q localhost:5075/webapp:2.0\nbin/cosign verify --key cosign.pub --insecure-ignore-tlog=true localhost:5075/webapp:2.0\nbin/cosign verify --key cosign.pub --insecure-ignore-tlog=true $IMG \\\n  >/dev/null && echo verified\nbin/cosign attest --key cosign.key --signing-config signing-config.json \\\n  --type spdxjson --predicate reports/webapp-2.0.spdx.json $IMG\nbin/cosign verify-attestation --key cosign.pub --insecure-ignore-tlog=true \\\n  --type spdxjson $IMG | jq -r .payload | base64 -d \\\n  | jq '{predicateType, subject, packages: (.predicate.packages | length)}'\nbin/cosign tree $IMG\ncurl -s localhost:5075/v2/webapp/tags/list | jq -c\nbin/lab verify sign",
      },
    ],
    resources: [
      {
        title: "Lab files: secure-images-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/secure-images-starter.zip",
      },
      {
        title: "Sigstore docs: signing with self-managed keys",
        url: "https://docs.sigstore.dev/cosign/key_management/signing_with_self-managed_keys/",
      },
      {
        title: "Sigstore docs: cosign signing overview",
        url: "https://docs.sigstore.dev/cosign/signing/overview/",
      },
    ],
  },
  {
    title: "Pin what you pull: GitHub Actions by commit SHA, images by digest, agent plugins and MCP servers as dependencies",
    slug: "pin-what-you-pull-github-actions-by-commit-sha-images-by-digest-agent-plugins-and-mcp-servers-as-dependencies",
    description: "`bin/lab start pins` prepares a repository with a workflow, a Dockerfile and an agent's MCP configuration. See why tags are not enough, from two real incidents. Look up what an action's tag points to with git ls-remote, and pin every action to a full commit SHA with its version as a comment. Find image digests for base images and for the tools themselves. Pin the MCP servers in `.mcp.json`: an exact version, or a container image by digest. Prove it with `bin/lab verify pins`.",
    sortOrder: 5,
    codeSnippets: [
      {
        label: ".github/workflows/build.yml",
        language: "yaml",
        code: "name: build\non:\n  push:\n    branches: [main]\npermissions:\n  contents: read\njobs:\n  image:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1\n      - uses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069 # v4.4.1\n      - uses: docker/build-push-action@c3c9e263c25d99ce0380d002d59b67737d91b0dc # v7.4.0\n        with:\n          context: app\n          load: true\n          tags: webapp:ci\n      - uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0\n        with:\n          image-ref: webapp:ci\n          severity: CRITICAL,HIGH\n          ignore-unfixed: true\n          exit-code: \"1\"\n      - uses: anchore/scan-action@11983a512817154c80a9db660c1a184be7513ed6 # v7.4.3\n        with:\n          image: webapp:ci\n          only-fixed: true",
      },
      {
        label: ".mcp.json",
        language: "json",
        code: "{\n  \"mcpServers\": {\n    \"docs\": {\n      \"type\": \"stdio\",\n      \"command\": \"npx\",\n      \"args\": [\"-y\", \"@modelcontextprotocol/server-filesystem@2.4.2\", \"./docs\"]\n    },\n    \"fetch\": {\n      \"type\": \"stdio\",\n      \"command\": \"docker\",\n      \"args\": [\"run\", \"-i\", \"--rm\",\n               \"mcp/fetch@sha256:1a7a0996a565a0b8ca5c41b42830d4e5f334d33f851596bbd9debb2beedb22d3\"]\n    }\n  }\n}",
      },
      {
        label: "Commands of this lesson",
        language: "bash",
        code: "grep -n 'uses:' .github/workflows/build.yml\ngit ls-remote https://github.com/aquasecurity/trivy-action 'refs/tags/v0.36.0*'\ngrep -c '@[0-9a-f]\\{40\\} # v' .github/workflows/build.yml\ngrep -n BASE app/Dockerfile\ngrep -h '^IMAGE=' bin/*\ndocker buildx imagetools inspect python:3.13.18-alpine3.25 | head -3\ncat .mcp.json\nnpm view @modelcontextprotocol/server-filesystem version\nbin/lab verify pins",
      },
    ],
    resources: [
      {
        title: "Lab files: secure-images-starter (zip)",
        url: "https://www.copypastelearn.com/downloads/secure-images-starter.zip",
      },
      {
        title: "GitHub docs: secure use of GitHub Actions",
        url: "https://docs.github.com/en/actions/reference/security/secure-use",
      },
      {
        title: "Trivy advisory GHSA-69fq-xp46-6x23",
        url: "https://github.com/aquasecurity/trivy/security/advisories/GHSA-69fq-xp46-6x23",
      },
      {
        title: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp",
      },
    ],
  },
];

export async function seedScanSbomSignCourse(prisma: PrismaClient) {
  const last = await prisma.course.aggregate({ _max: { sortOrder: true } });
  const course = await prisma.course.upsert({
    where: { slug: SCAN_SBOM_SIGN_COURSE_SLUG },
    update: {},
    create: {
      title: "Ship Containers With Fewer CVEs: Scan, SBOM, Sign",
      slug: SCAN_SBOM_SIGN_COURSE_SLUG,
      description:
        "Two scanners, the same image, two different reports: which one is right? This course runs Trivy and Grype on the same image, named by its digest, on vulnerability databases that do not change while you work, and traces every difference between the two reports to its cause. Then it does something about the findings: it rebuilds the image so that most of them disappear, describes what is left in standard SBOMs, signs the image and its SBOM, and pins every action, image and tool the build pulls.\n\nEverything runs on your own machine, in Docker: a small Python web service, Trivy 0.77, Grype 0.122, Syft 1.57 and cosign 3.1, each run as its project's own container image pinned by digest, and a local registry. The starter repository, secure-images-starter, prepares each video with `bin/lab start <step>` and checks your result with `bin/lab verify <step>`. No account, no cloud, no cost, and nothing is uploaded: the signatures never leave your machine.\n\nSome answers are decisions more than commands: which scanner's severity to trust, when a finding does not affect your image and how to say so in a VEX statement, how long an exception may last, and what to hand a customer's security review, with the EU Cyber Resilience Act's dates. A final assessment and a hands-on lab with a second image close the course.\n\nThe narration is a synthetic voice made from the author's own voice.",
      difficulty: "INTERMEDIATE",
      track: "FOUNDATIONS",
      status: "DRAFT",
      announced: false,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      thumbnailUrl: "/images/courses/ship-containers-with-fewer-cves-scan-sbom-sign.svg",
      outcomes: [
        "Run Trivy and Grype on one image digest, keep their JSON reports, and read a finding in each",
        "Trace each gap between two reports: what each tool finds, its database, its IDs and its severities",
        "Tell an unfixed CVE from one the data cannot show, and record decisions in VEX and an ignore file that expires",
        "Cut an image's findings with current requirements, a build stage and a run stage, and a small base pinned by digest",
        "Write SPDX and CycloneDX SBOMs with Syft, scan an SBOM, and push BuildKit's SBOM and provenance with the image",
        "Sign and verify an image and its SBOM with a cosign key pair, and see why you verify by digest",
        "Pin GitHub Actions to commit SHAs, images to digests, and an agent's MCP servers to versions or digests",
      ],
      prerequisites: [
        "Docker with buildx and the containerd image store (Docker Desktop, Colima, or Docker Engine on Linux); the store is the default on fresh installs of Docker Desktop and Docker Engine 29 or later. Check: `docker info -f '{{ .DriverStatus }}'` prints `[[driver-type io.containerd.snapshotter.v1]]`",
        "jq, git, npm and Python 3",
        "About 8 GB of free disk for the two vulnerability databases, and the network to pull images",
        "macOS, Linux or Windows with WSL2; on macOS, unzip the starter repository under your home folder (Docker Desktop and Colima share it with Docker by default)",
        "Basic Docker: build, run, images, and a Dockerfile",
        "Your counts will differ from the videos: they use vulnerability databases built on Dec 11, 2026, and `bin/lab up` downloads the current ones once, then keeps them frozen",
      ],
      estimatedDuration: 33,
    },
  });

  for (const lessonData of scanSbomSignLessons) {
    await prisma.lesson.upsert({
      where: { courseId_slug: { courseId: course.id, slug: lessonData.slug } },
      update: { ...lessonData },
      create: { ...lessonData, courseId: course.id, status: "DRAFT" },
    });
  }

  console.log(`  ✓ Course "${course.title}" (DRAFT) with ${scanSbomSignLessons.length} lessons`);
}
