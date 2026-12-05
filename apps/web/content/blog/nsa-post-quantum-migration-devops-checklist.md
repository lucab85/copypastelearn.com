---
title: "NSA Post-Quantum Push: A DevOps Checklist"
slug: "nsa-post-quantum-migration-devops-checklist"
date: "2026-12-05"
author: "Luca Berton"
description: "The NSA told national security system operators to accelerate post-quantum migration now. A short checklist for DevOps teams: inventory, upgrade, verify."
category: "DevOps"
tags: ["post-quantum", "cryptography", "Security", "pqc", "tls"]
---

On 2 December 2026 the NSA told the operators of US National Security Systems to "immediately accelerate" the move to post-quantum cryptography (PQC). The same day, Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle published a [joint statement](https://openai.com/index/joint-statement-post-quantum-cryptography/) that asks organizations "to accelerate the migration as soon as possible".

You probably do not run a national security system. The checklist below is still useful, because the tools you use have already started the move.

## What Happened

- **30 November:** Anthropic published four papers. An internal Claude model found a theoretical attack on the lattice math behind ML-KEM and ML-DSA. Anthropic and independent reviewers say it has no practical effect on today's systems ([The Next Web](https://thenextweb.com/news/anthropic-claude-theoretical-attack-post-quantum-encryption)).
- **2 December:** The [NSA advisory](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/). The agency said frontier AI companies had disclosed recent discoveries to the US government. The details are not public.
- **2 December:** ONCD, NSA and CISA said in a [joint statement](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities) that the advances "do not present an immediate and widespread threat" to current cryptography.

The risk that drives the timeline is "harvest now, decrypt later": traffic that is recorded today can be decrypted when a large quantum computer exists.

## Step 1: Check What Your Endpoints Negotiate

With OpenSSL 3.5 or later, ask a server for the hybrid post-quantum group:

```bash
openssl s_client -connect example.com:443 -groups X25519MLKEM768 </dev/null 2>/dev/null \
  | grep -E "Negotiated TLS1.3 group|Server Temp Key"
```

If the handshake fails, the server does not support the hybrid group yet. Put it on the list.

## Step 2: Check SSH

OpenSSH 9.9 added the `mlkem768x25519-sha256` key exchange, and OpenSSH 10 uses it by default.

```bash
ssh -V
ssh -Q kex | grep -i mlkem
ssh -v user@host exit 2>&1 | grep "kex: algorithm"
```

## Step 3: Make an Inventory

Write down every place that uses RSA, ECDH or ECDSA:

| Area | What to record |
|---|---|
| TLS endpoints | Library and version, negotiated group |
| SSH | Client and server versions, key exchange |
| Service mesh and ingress | Proxy version, TLS library |
| CI/CD | Signing keys for artifacts and images |
| Secrets and PKI | CA algorithms, certificate lifetimes |

Sort the list by how long the data must stay secret. Start with the long-lived data that crosses public networks.

## Step 4: Upgrade Before You Redesign

Most of the first phase is version work:

- OpenSSL 3.5 or later supports ML-KEM and ML-DSA.
- Go 1.24 or later enables the X25519MLKEM768 hybrid group by default in `crypto/tls`.
- OpenSSH 10 uses hybrid ML-KEM key exchange by default.
- Chrome already uses ML-KEM for its connections by default.

Add the checks from steps 1 and 2 to your pipeline, so that a base image downgrade does not remove the protection without a warning.

## Step 5: Keep Hybrid Mode

The Anthropic result is theoretical, but it is a good reminder to keep the classical algorithm next to the post-quantum one. With a hybrid key exchange, an attacker must break both.

## Learn More

The [Post-Quantum Cryptography Guide](/blog/post-quantum-cryptography-devops) on this blog covers hybrid TLS configuration in more detail.
