---
title: "Y2Q for DevOps: Are You Already Late?"
slug: "y2q-q-day-mosca-inequality-devops"
date: "2026-12-05"
author: "Luca Berton"
description: "Y2Q is the countdown to Q-Day, when quantum computers break RSA and ECC. Use Mosca's inequality and a 10-line script to see if your systems are late."
category: "DevOps"
tags: ["post-quantum", "cryptography", "Security", "q-day", "y2q"]
---

**Q-Day** is the day a quantum computer can break RSA and elliptic-curve cryptography. **Y2Q** ("years to quantum") is the countdown to that day. The name copies Y2K, with one large difference: nobody knows the date.

You cannot plan with an unknown date. But you can calculate if you are late. This post shows how.

## Mosca's Inequality

Michele Mosca reduced the problem to three numbers:

| Symbol | Meaning | Who knows it |
|---|---|---|
| X | Years your data must stay secret | You |
| Y | Years your migration takes | You |
| Z | Years until Q-Day | Nobody |

If **X + Y > Z**, data that you send today is at risk, because an attacker can record it now and decrypt it after Q-Day.

## Which Z to Use

Use the public deadlines. They are the dates that your customers and auditors will use:

- **2030:** the NIST plan in [IR 8547](https://csrc.nist.gov/pubs/ir/8547/ipd) deprecates quantum-vulnerable public-key algorithms.
- **2031:** the UK NCSC wants [priority migrations](https://www.ncsc.gov.uk/guidance/pqc-migration-timelines) complete.
- **2035:** the algorithms are disallowed in the NIST plan.

The research moves in one direction. The estimate to factor RSA-2048 went from about 20 million noisy qubits in 2019 to [fewer than one million](https://arxiv.org/abs/2505.15917) in 2025. From December 2026, the deadlines give a Z of 4 to 9 years.

## Calculate It

Save this as `y2q.sh`:

```bash
#!/usr/bin/env bash
# Usage: ./y2q.sh <system> <secrecy_years> <migration_years> [years_to_q_day]
system="$1"; x="$2"; y="$3"; z="${4:-5}"

margin=$(( z - x - y ))
if (( margin < 0 )); then
  echo "LATE   $system: X+Y=$(( x + y )) years, Z=$z years, ${margin#-} years over"
else
  echo "OK     $system: X+Y=$(( x + y )) years, Z=$z years, $margin years of margin"
fi
```

Run it for each system:

```bash
./y2q.sh "customer-db backups" 10 3
./y2q.sh "ci build logs" 1 1
./y2q.sh "service mesh mTLS" 0 2
```

```text
LATE   customer-db backups: X+Y=13 years, Z=5 years, 8 years over
OK     ci build logs: X+Y=2 years, Z=5 years, 3 years of margin
OK     service mesh mTLS: X+Y=2 years, Z=5 years, 3 years of margin
```

The result gives you an order of work. It is more useful than a discussion about when Q-Day comes.

## What to Do With a LATE Result

1. **Protect the key exchange now.** Hybrid ML-KEM key exchange (`X25519MLKEM768`) is in OpenSSL 3.5, Go 1.24 and OpenSSH 10. From the day you enable it, new traffic is protected against "record now, decrypt later".
2. **Decrease X.** Do not keep data longer than necessary. Shorter retention is a valid control.
3. **Decrease Y.** Automate certificate and configuration changes, so that the next algorithm change is fast.

## What Does Not Change

AES-256 and SHA-384 stay secure. Y2Q is about public-key cryptography: key exchange and signatures.

## Related

- [NSA Post-Quantum Push: A DevOps Checklist](/blog/nsa-post-quantum-migration-devops-checklist)
- [Post-Quantum Cryptography Guide](/blog/post-quantum-cryptography-devops)
