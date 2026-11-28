// DealBeacon v4 — a black-friday-deal-finder-01 entry (Node 22, standard
// library only). The site is this directory's app/ folder: plain static
// files a browser opens at app/index.html (ES modules, CSS, no build step),
// its deals held in its own files. Nothing it runs, styles or shows loads
// over the network, and each deal links out to its store. This program hands
// it in: it copies app/ and screenshots/ from beside this file to /output
// and writes /output/dossier.json, the summary the judge reads (the
// screenshots, the first load's files and bytes, and the source), with the
// vendored make.fun library. Leave vendor/makefun-frontend.ts as it is: the
// scorer requires dossier.json to be byte for byte what its own copy writes.
//
// v4: 222 deals re-checked live on the night of 28 Nov 2026 across 39
// stores, 51 new lows, 52 cross-store compares, a street-price verdict on
// EVERY card (was vs the 90-day street price), a fake-"was" auditor with
// evidence, a price tape on every card, 8 verified promo codes and a dense
// list view. 34 weakest GOOD deals from v3 were pruned (one GOOD row kept
// as the anchor of a new cross-store pair). Deal counts are computed from
// app/data.js at build time by the checks in scripts/counts.mjs (not part
// of the submitted site); the numbers in this header are the final audited
// totals, updated after the data freeze.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files and directories in app/ or
// 16 MiB of app files: app/ counts beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);
