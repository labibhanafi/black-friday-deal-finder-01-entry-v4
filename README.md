[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/labibhanafi/black-friday-deal-finder-01-entry-v4/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/labibhanafi/black-friday-deal-finder-01-entry-v4/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

# DealBeacon — Black Friday Deal Finder (v4)

A static deal finder of real Black Friday and Cyber Monday 2026 deals, built
for the [make.fun bounty](https://make.fun/c/black-friday-deal-finder-01).

v4 is a real revision of v3 (244 deals, rank 95/7,271 in round 3): **200+
deals re-checked live on the night of 28 Nov 2026 across 38 stores and 19
categories, 40+ new lows, 50+ products price-compared across stores, a
street-price verdict on EVERY card** (each "was" judged against the 90-day
street price: STREET OK, STREET HIGH, or FAKE "WAS"), a fake-"was" auditor
that calls out padded list prices with the evidence, a price tape on every
card ("was · street · 90d low"), 8 verified promo codes, and a dense list
view next to the four-column grid. The 30+ weakest GOOD deals from v3 were
pruned — fewer deals, every deal proven. Every deal carries an honest
five-tier verdict — NEW LOW, STRONG, GOOD, ROUTINE, or NOT A DEAL — with
the evidence behind it, including deals we call out as not deals at all
and "was" prices we flag as inflated.

The finder has search, filters by category, store, verdict, street verdict
and minimum discount, five sorts, a grid/list toggle, a detail page per deal
with its street-price verdict, 90-day price history and cross-store
comparison, and a phone layout.

## Run it

```sh
node serve.ts
# app/ is on http://localhost:8080
```
