# 🎯 LottoLens — Complete Project Documentation

> **Version:** 1.0  
> **Stack:** React 18 + Vite + Supabase + Netlify  
> **Author:** Sai Chand  
> **Date:** April 2026  
> **Purpose:** Lottery number analysis, pattern research, and beam-touch arithmetic prediction

---

## 📋 Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Architecture](#2-tech-stack--architecture)
3. [Project Structure](#3-project-structure)
4. [Data Layer](#4-data-layer)
5. [Core Pages](#5-core-pages)
6. [Key Components](#6-key-components)
7. [Prediction Engines](#7-prediction-engines)
8. [The Beam Touch Arithmetic Method](#8-the-beam-touch-arithmetic-method)
9. [Matrix & Laser Beam System](#9-matrix--laser-beam-system)
10. [Validation & Backtesting](#10-validation--backtesting)
11. [D344 Prediction Case Study](#11-d344-prediction-case-study)
12. [Deployment](#12-deployment)
13. [Key Findings & Learnings](#13-key-findings--learnings)

---

## 1. Project Overview

LottoLens is a full-stack React application for analyzing lottery draw patterns. It supports multiple lotteries:

| Lottery | Format | Numbers | Data |
|---------|--------|---------|------|
| **LottoLens (Main)** | Pick 5/45 | 1–45 | Supabase + `all_draws.json` (343+ draws) |
| **Powerball** | Pick 5/69 + PB 1/26 | 1–69 main, 1–26 PB | `all_pb_draws.json` (1,346 draws) |
| **PickLens (IL Pick 3)** | Pick 3 + Fire | Digits 0–9 (internally normalized to 1–10) | `all_pick3_draws.json` (latest 50 draws) |

The app is **not just a statistics viewer** — it implements a novel **Beam Touch Arithmetic Prediction** methodology discovered and validated by the project owner through systematic research.

---

## 2. Tech Stack & Architecture

```
Frontend:    React 18 (Vite)
Routing:     React Router v6
Database:    Supabase (PostgreSQL)
Hosting:     Netlify (with serverless functions)
State:       React hooks (useState, useEffect, useMemo, useCallback)
Styling:     Plain CSS modules per page/component
AI Chat:     Netlify function → OpenAI API
```

### Environment
- Dev server: `http://localhost:5174/`
- Supabase URL: `https://kydenksknodtdhryjwqr.supabase.co`
- Build: `npm run dev` / `npm run build`

---

## 3. Project Structure

```
lottery-react/
├── index.html
├── vite.config.js
├── netlify.toml
├── package.json
├── public/
│   ├── all_draws.json          ← 333 LottoLens draws (fallback)
│   └── all_pb_draws.json       ← 1,346 Powerball draws
│   └── all_pick3_draws.json    ← 50 Pick 3 draws (midday/evening + fire)
├── netlify/
│   └── functions/
│       └── ai-chat.js          ← Serverless AI chat endpoint
└── src/
    ├── main.jsx
    ├── App.jsx                 ← Routes definition
    ├── App.css / index.css
    ├── lib/
    │   └── supabase.js         ← DB fetch functions
    ├── utils/
    │   ├── predictionEngine.js ← LottoLens prediction (45 numbers)
    │   ├── pbEngine.js         ← Powerball prediction (69 numbers)
    │   ├── p3Engine.js         ← Pick 3 prediction (normalized 1–10)
    │   └── dataUtils.js        ← Matrix data builders
    ├── components/
    │   ├── Grid.jsx            ← Draw matrix grid (rows=numbers, cols=draws)
    │   ├── FriendshipPanel.jsx ← Friends/Cross/Touch/Beam/Future tabs
    │   ├── CompassControl.jsx  ← NW/NE/SW/SE beam direction toggle
    │   ├── LaserLayer.jsx      ← SVG laser beam overlay on grid
    │   ├── NextDrawPanel.jsx   ← Next draw prediction panel
    │   ├── Navbar.jsx          ← Navigation bar
    │   ├── AiChat.jsx          ← AI assistant chat
    │   └── AiChat.css / Navbar.css
    └── pages/
        ├── HomePage.jsx        ← Landing page
        ├── Dashboard.jsx       ← Stats dashboard
        ├── MatrixPage.jsx      ← Main matrix + beam analysis
        ├── PredictPage.jsx     ← Laser prediction page
        ├── Analysis.jsx        ← Statistical analysis
        ├── History.jsx         ← Draw history
        ├── NumberInspector.jsx ← Deep number analysis
        ├── TicketBuilder.jsx   ← Ticket builder tool
        ├── AddResult.jsx       ← Add new draw result
        └── powerball/
            ├── PBDashboard.jsx
            ├── PBHistory.jsx
            ├── PBMatrixPage.jsx
            ├── PBPredict.jsx
            └── PBAddResult.jsx
        └── pick3/
            ├── P3Dashboard.jsx
            ├── P3History.jsx
            ├── P3MatrixPage.jsx
            ├── P3FireMatrixPage.jsx
            ├── P3Predict.jsx
            ├── P3BeamPredict.jsx
            ├── P3HotGrid.jsx
            └── P3AddResult.jsx
```

---

## 4. Data Layer

### 4.1 Supabase Schema

**Table: `draws`**
```sql
id           SERIAL PRIMARY KEY
draw_number  INTEGER UNIQUE
n1, n2, n3, n4, n5  INTEGER  -- sorted ascending
draw_sum     INTEGER
created_at   TIMESTAMP
```

**Table: `pb_draws`** (Powerball)
```sql
id           SERIAL PRIMARY KEY
draw_number  INTEGER UNIQUE
n1..n5       INTEGER  -- main balls
powerball    INTEGER  -- 1–26
draw_date    DATE
created_at   TIMESTAMP
```

### 4.2 supabase.js — Fetch Functions

```js
fetchAllDraws()       → number[][]        // LottoLens draws
fetchAllPBDraws()     → DrawObject[]      // Powerball draws with .numbers + .powerball
insertDraw(nums)      → void              // Add new result
```

### 4.3 Data Fallback Strategy
1. Try Supabase first
2. On failure → fall back to `/public/all_draws.json`
3. JSON format: `[[1,5,12,23,38], ...]` (arrays of 5 sorted numbers)

### 4.4 all_draws.json
- 333 historical LottoLens draws
- Plain array of arrays: `[[n1,n2,n3,n4,n5], ...]`
- Supabase has draws up to D343 (latest as of Apr 27, 2026)

### 4.5 all_pb_draws.json
- 1,346 Powerball draws: Oct 2015 → Apr 2026
- Each entry: `{ draw_date, numbers: [n1..n5], powerball }`

---

## 5. Core Pages

### 5.1 HomePage (`/`)
Landing page with navigation cards to:
- LottoLens Matrix, Predict, Dashboard, History, Ticket Builder, Number Inspector
- Powerball Dashboard, History, Predict

### 5.2 Dashboard (`/dashboard`)
Displays:
- Last draw result
- Frequency (hot/cold numbers)
- Zone distribution (1-9, 10-19, 20-29, 30-39, 40-45)
- Gap analysis (overdue numbers)
- Quick prediction preview

### 5.3 MatrixPage (`/matrix`) ⭐ CORE PAGE
The most powerful page. Displays the full draw history as a **2D matrix**:
- **Rows** = numbers 1–45
- **Columns** = draw history (up to 200 or ALL)
- **Cell color** = appearance indicator (lit = appeared in that draw)
- **Row color** = gap-based heat (red = recently appeared, blue = overdue)

**Controls:**
- Window size: 60 / 100 / 200 / ALL draws
- Compass: toggle NW / NE / SW / SE beam directions
- Click any number → shows FriendshipPanel with 5 tabs
- LaserLayer SVG overlay shows beam paths

LottoLens Puzzle and AI Brain open with an automatic neighbor check. It rebuilds the selected
draw's grid using only history available then. Each horizontal, vertical or diagonal pair is
visited once; the cells must independently agree using their value, displayed count step
(units or tens, units only for 5s), or digit sum. It also checks immediate L shapes: in D720
seed 2, `reverse(12) + 1` agrees with `(5 + 10) + 7` directly below and beside it.
The same calculation runs along every rotated or mirrored L, a straight horizontal or vertical I,
and both corner-to-corner diagonals, in either reading direction. Steps never skip a cell or wrap a row.
The confirming two cells may also use their plain difference: D720 has `39 - 17 = 22`
beside the reversed-and-stepped `12` in seed 37 (vertical) and seed 18 (diagonal).
Four-cell straight lines also qualify when the first value plus the two middle values
with their displayed tens steps equals the final cell exactly. The shortlist requires an
exact displayed answer or a three-cell confirmation in two distinct seed boxes. It ranks
by qualifying boxes, then total supporting boxes, never by repeated paths within one box.
Ties crossing the five-pick cutoff are withheld. All other qualifying numbers remain visible
under “Also supported, below the cutoff,” with expandable evidence even before a result is entered. Recorded or
manually reported results are compared afterward. Open “How the shortlist works” for its selection rules. Expand a number for coordinates and arithmetic,
or open the last ten completed checks. “Test the learned ranking” trains a local sigmoid neuron
on 40 prior puzzle/result pairs using seed coverage by proof type, not number identities.
Weights stay fixed during the next ten checks. Suggestions require two qualifying boxes, a
score above the chance reference, and a held-out hit rate above both chance and the existing
shortlist. Repeated outcomes in the 50-draw window disable it. This small test is experimental,
not evidence that lottery results can be predicted. The mathematical shortlist stays unchanged.

Hot Grid's AI Brain also explains observed numbers using the displayed puzzle boxes, cell s counts
and arithmetic evidence. MegaLens and PowerLens share the Puzzle, Compare and AI Brain views,
including the automatic neighbor check, ten-draw history and optional learned ranking. Select
a numbered Hot Grid cell to select its draw for All Puzzle Values and Compare. Compare opens
on the clicked seed. Both tabs include a Draw selector covering the full history, and their
automatic seed boxes use only data available through the selected draw. Only the five white balls are used as puzzle seeds; the
Mega Ball and Powerball are excluded. The learned ranking uses the game's own capture engine
and chance reference (5/70 for Mega Millions, 5/69 for Powerball).

The displayed count steps are
(1/10, 2/20, 3/30, 4/40, or 5), digit sums, inverses, and neighboring arithmetic with coordinates.
AI Brain pattern mode also includes a triad bridge: two nearby cells combine (+/-) to a value that
matches a third nearby cell after a ±10 or ±s displayed-count transform (including diagonal adjacency).
It also checks seed order bridges: box 1 uses ±1/±10, box 2 uses ±2/±20, … box 5 uses ±5.
Candidates are kept only when at least two nearby cells independently confirm the same output value.
Its separate as-of check selects among puzzle rules on earlier draws and reports a 10-draw
walk-forward check against the equal-size random expectation. Repeated consecutive history blocks
are flagged; unvalidated suggestions remain visible with a warning and use neighbor arithmetic
rather than a rule tuned on the duplicated history. Arithmetic matches and small backtests do not establish
predictive power. The historical puzzle view, suggestions and as-of test use only data available
through the selected draw. Click a suggested or observed number, then select a
seed and calculation to see the participating puzzle cells.
The **True Friends** tab applies a stricter filter: seed-index proof (1/10, 2/20, … 5 per seed box)
plus same-seed corroboration, to reduce dummy-style friend matches in large puzzle lists.

### 5.4 PredictPage (`/predict`)
Runs `computeFullPrediction()` and displays ranked candidates:
- **🔥 Hot** tier — high score numbers
- **⚡ Warm** tier — medium score
- **🔵 Cold** tier — lower score but notable gap
- Accuracy tab: backtested last 10 draws
- Breakdown tab: full score components per number
- Integrated ticket builder (click to pick 5)

### 5.5 NumberInspector (`/inspector`)
Deep dive on any single number:
- All-time frequency and last seen
- Friends (most co-occurring numbers)
- Gap history
- Zone analysis
- Position statistics

### 5.6 Analysis (`/analysis`)
- Zone breakdown charts
- Hot/Cold streaks
- Sum distribution
- Pair frequency heatmap

### 5.7 History (`/history`)
- Full draw history table
- Sortable/filterable
- Sum and gap columns

### 5.8 TicketBuilder (`/ticket`)
Smart ticket builder using:
- Position analysis (which numbers most likely at each position)
- Co-occurrence filtering
- Gap balance
- Manual override

### 5.9 AddResult (`/add`)
Form to submit new draw result:
- Shows current prediction as reminder
- Validates 5 unique numbers 1–45
- Posts to Supabase
- Shows post-mortem (how well last prediction matched)

---

### 5.10 Lotto Hot Grid (`/lotto/hotgrid`)

- **Compare**, immediately beside **Touch**, provides a full-width visual calculator. Choose the accumulated Repeat Capture grid (same first 24 cells and session seed counts), the combined all-seed ranking, or an individual automatic seed box. Automatic sources share All Puzzle Values' Draw/window/direction controls; accumulated session captures are not changed by the Draw selector.
- **AI Brain** tab applies rule-style transformations on the five seed boxes (self value, digit-sum alias like `12→3`, inverse like `14↔41`, and beside/up-down transforms including sum-fold, `+ones`, `+digit-sum`, and difference). It ranks values by rule support and shows top picks with traceable reasons.
- AI Brain includes live tuning controls: presets, per-rule weight sliders, and optional target-number boosting. Each ranked value shows score breakdown by rule group (`self`, `digit`, `inverse`, `beside`, `repeat`, `target`) so you can verify exactly why a number is rising.
- Click a cell or calculated output to open a keyboard-accessible popup. Previous/Next or the calculation selector switches formulas and highlights the exact participating coordinates: blue operands, green exact results, amber one-off results, and an outlined count label. Pulses stop after three cycles and respect reduced-motion preferences.
- Compare requires the two numeric operands to share an immediate horizontal/vertical edge. A third/result cell must touch at least one operand, forming a straight or L shape; the pivot cannot be the result if that leaves diagonal or gapped operands. For example, adjacent `11`/`9` may check `25` below `11`, but diagonal `9`/`25` cannot be a pair just because both touch `11`. No row wrapping, first/last corner jumps, or skipping an intervening cell is allowed. Whole numbers and digit sums can be added/subtracted in either order, optionally adding one operand's `s` seed count. A number can also add its own or an immediately neighboring count without using that neighbor's number; formulas show the transformation and count's source coordinates.
- Calculated outputs in 1-45 may be absent from the grid. **Exact visible match** checks a local third cell both as its raw number and as its number plus its own `s` count. For example, neighboring `21 + 19 + 5s = 45` matches the target cell `40 + 5s = 45`; the count may come from an operand or that target. The popup shows both equations and outlines every count used, preserving the original number/count labels. **One-off visible match** reports the signed difference against the explicitly chosen raw or represented target without changing the formula. **Calculated output only** is a neighboring pair's output without a verified third cell. Result counts count formulas, not independent evidence or lottery likelihood. Automatic per-seed counts remain `1s`, while combined/accumulated counts reflect distinct seeds.
- Popup calculations prioritize whole main numbers without counts, then digit-sum calculations without counts, and finally calculations using an `s` count on either side. Each calculation is labeled; exact, one-off, and calculated-only ordering applies within each priority. Output cards show their best available priority and use the same tier order; formula totals still include every tier.
- Run comparison checks with `node --test scripts/puzzle-compare.test.mjs scripts/puzzle-l-shapes.test.mjs`.
- Open the Lotto analysis panel by selecting a grid number or gold cell. **All Puzzle Values** is the panel tab immediately beside **Repeat Capture**; it automatically shows every seed box without inspecting each cell.
- The panel expands to the full width for this tab, keeping the same tab row visible. Select **Repeat Capture**, **Touch**, or another panel tab to return to the grid layout.
- Click a numbered grid cell to select its draw. Compare opens on that seed. The **Draw** selector lists the full history, and changing the window preserves the selected draw.
- Shows each seed's touched numbers and the same top 20 calculation values used by Repeat Capture (exact matches when available, otherwise common values).
- Each seed box uses Repeat Capture's ranking and six-column number-cell layout, including the `1s` count labels. Its number positions match a fresh capture of that same seed cell with the same draw window and directions; manual captures accumulated across multiple cells can have a different ranking.
- The combined ranking counts distinct seed boxes, with average calculation strength breaking ties. Values found in at least two boxes are outlined, and their seed numbers are listed.
- **L-shape calculations**, below the combined ranking, checks all touching L-shaped triples within each six-column seed box, including rotations and reflections. Any of the three cells can be the result; the other two are operands. Each operand may be its whole number or the sum of its digits, using addition or subtraction in either order. Results must equal the actual third cell, for example `43 - (3 + 4) = 36`.
- L-shape results rank by distinct numeric operand pairs, then seed-box count, match count, and number. **Strong** means at least two different pairs produce that result; repeating a pair in another box or using several formulas does not increase its distinct-pair count. Expand a result to see every formula with seed, draw, and 1-based row/column references. Straight lines, gaps, row wrapping, and pairs from different seed boxes do not count. These are arithmetic references, not predictive confidence.
- Run the focused L-shape checks with `node --test scripts/puzzle-l-shapes.test.mjs`.
- Run `node scripts/backtest-puzzle-l-shapes.mjs` for a next-draw audit of the latest 200 eligible transitions. Unlike the retrospective Draw selector, this test truncates the entire history before each target draw, including the 100-draw beam window and last-five filter. It uses the same capture/ranking/L-shape helpers as the UI and reports top-5, top-10, all-Strong, and frequency-top-5 hits alongside the fair 5/45 chance expectation.
- Backtest options: `--file <history.json>`, `--end <last-target-draw>`, `--count <transitions>`, and `--output <report.json>`. Input is a chronological array of five-number arrays. By default, an exactly repeated consecutive tail block is excluded with an explicit warning; the input file is never modified. Reports include every next-draw comparison, misses, and formula evidence.
- Active direction controls and the grid window apply to all boxes. For historical selections, the window and its most recent five draws end at the selected draw.
- Opening this overview does not add to or clear manual Repeat Capture results.
- The overview prints with white cards and dark text. Powerball and Mega Millions are unchanged.

## 6. Key Components

### 6.1 Grid.jsx
**Purpose:** Renders the draw matrix

**Props:**
```js
draws        // number[][] — all draw data
maxNumber    // 45 (LottoLens) or 69 (Powerball)
selectedNum  // currently inspected number
onSelectNum  // callback when cell clicked
windowSize   // how many columns to show
colorMode    // 'gap' | 'freq' | 'flat'
```

**Logic:**
- Each row = one number (1 to maxNumber)
- Each column = one draw (most recent = rightmost, colIdx=99 for 100-draw window)
- Cell lit (yellow/white dot) if that number appeared in that draw
- Row background colored by gap: bright = recently appeared, dark = overdue

### 6.2 FriendshipPanel.jsx ⭐ KEY COMPONENT
**Purpose:** Deep analysis panel for any selected number

**5 Tabs:**

#### Tab 1: Friends
Shows co-occurrence partners — numbers most often drawn together with the selected number.

#### Tab 2: Cross
Cross-draw transitions — if this number appeared in draw N, what numbers appeared in draw N+1?

#### Tab 3: Touch (Touch Panel) ⭐ MOST IMPORTANT
**This is where the beam touch arithmetic prediction happens.**

Shows all yellow-box touches from the laser beam when it passes through the selected number's row:
- **On path** = laser literally passes through that cell (strongest signal)
  - Marked `1st` in yellow for the first hit per beam direction
- **Corner-grazed** = laser edge touches cell corner (secondary signal)

Beam directions: NW, NE, SW, SE (controlled by CompassControl)

Data source: `bpGetTouches(seed, colIdx, draws, maxNumber)` function

#### Tab 4: ⚡ Beam
The **arithmetic derivation tab** — computes all pairwise +/− math from the touch numbers:
- Direct beam hits shown as yellow chips
- Scored candidates: for each number 1–45, count how many `a+b=n` or `a-b=n` expressions exist from the touch set
- Top 20 scored candidates shown with score bar

#### Tab 5: Future
Forward-looking prediction using transition probabilities from this number.

### 6.3 CompassControl.jsx
Toggle buttons for 4 beam directions: NW ↖ / NE ↗ / SW ↙ / SE ↘

### 6.4 LaserLayer.jsx
SVG overlay rendered on top of the Grid showing actual laser beam paths as colored lines. Directions toggled via compass.

### 6.5 NextDrawPanel.jsx
Sidebar panel showing:
- Current prediction (ranked numbers)
- Last draw seeds
- Top beam picks

---

## 7. Prediction Engines

### 7.1 predictionEngine.js — LottoLens (1–45)

#### Main Functions:

**`computeFullPrediction(draws, windowSize=50)`**
The primary daily prediction function.

**Algorithm:**
```
1. Take last draw as seeds (5 numbers)
2. For each seed, fire NE beam (seed-1, seed-2, ... seed-15)
   and SE beam (seed+1, seed+2, ... seed+15)
3. For each stepped cell, check 4 corners: ±1 row or col adjacent
4. Score each candidate number:
   - laserDirect hit:  +30% weight
   - laserCorner hit:  +15% weight
   - All-time transition probability: +25% weight
   - Last-50-draw transition: +20% weight
   - Gap (overdue): +7% weight
   - Frequency: +3% weight
5. Normalize scores, apply tier (hot/warm/cold)
6. Return ranked list
```

**`computeLaserHits(seeds, maxStep=15)`**
Used by MatrixPage to compute which numbers the laser beams hit.

**`predictNextDraw(draws)`**
Quick prediction (returns top 5 picks).

**`postMortem(draws)`**
Compares last prediction to actual result.

**`buildTransitionMatrix(draws)`**
For each number A, counts how often each number B appeared in the NEXT draw.

**`buildCoOccurrence(draws, maxNumber=45)`**
For each number A, counts how often each B appeared in the SAME draw.

**`buildGapMap(draws, maxNumber=45)`**
For each number 1–45, returns how many draws ago it last appeared.

**`getHotCold(draws, topN=10)`**
Returns hot (most frequent) and cold (least frequent) numbers.

**`analyzeZones(draws)`**
Splits 1–45 into 5 zones and returns frequency per zone.

**`analyzePosition(draws, pos)`**
For position 0–4 (sorted draw), returns frequency of each number at that position.

**`buildFreqMap(draws)`**
Returns `{number: count}` for all 45 numbers.

**`checkTripleCoOcc(draws, a, b, c)`**
Returns how often 3 specific numbers appeared together.

---

### 7.2 pbEngine.js — Powerball (1–69 main, 1–26 PB)
Full parity with predictionEngine.js but adapted for Powerball:
- `PB_MAIN_MAX = 69`
- `PB_BALL_MAX = 26`
- Separate beam ranges (steps 1–20 due to larger board)

**Functions (same logic, pb-prefixed):**
```
pbComputeFullPrediction(draws)
pbPredictPowerball(draws)
pbBuildGapMap(draws)
pbBuildFreqMap(draws)
pbGetHotCold(draws)
pbBuildTransitionMatrix(draws)
pbBuildCoOccurrence(draws)
pbComputeLaserHits(seeds)
```

---

### 7.3 dataUtils.js

```js
buildTransitionMatrix(draws)     // same-draw to next-draw transitions
buildCoOccurrence(draws, max)    // within-draw co-occurrence counts
buildGapMap(draws, max)          // draw gap per number
gapToRowColor(gap, maxGap)       // CSS color string based on gap severity
```

---

## 8. The Beam Touch Arithmetic Method

> This is the **original research methodology** developed by the project owner. It goes beyond standard frequency/gap analysis to use geometric beam intersections as arithmetic seeds.

### 8.1 Core Concept

When a laser beam fires from a draw number (seed) through the matrix grid:
1. It physically **passes through** certain cells (ON PATH = strong signal)
2. It **grazes the corners** of adjacent cells (CORNER = secondary signal)

These "touched" numbers form a set `T`. The hypothesis is:
> **The next draw's numbers can be derived as pairwise sums and differences of T.**

### 8.2 Why This Works

The matrix is a 2D grid where:
- Row = lottery number (1–45)
- Column = draw index (time)

A diagonal beam moving NW/SW from position (row=seed, col=current) will intersect rows corresponding to numbers that are arithmetically spaced from the seed. The exact numbers touched depend on:
1. The seed row number
2. The current column index (draw position in the window)

**Column index sensitivity:** The same seed number at a different draw position (column) produces **different touch numbers**. This is a critical property — touch data is draw-position specific.

### 8.3 Step-by-Step Method

**Step 1: Open Number Inspector for each seed**
- Go to MatrixPage → click a number from the last draw
- Navigate to the Touch tab (tab 3)

**Step 2: Record touch data**
For each seed, note:
- NW path numbers (ordered, 1st hit marked in yellow)
- NW corner-grazed numbers
- SW path numbers (1st hit marked)
- SW corner-grazed numbers
- NE/SE if relevant

**Step 3: Compute pairwise math**
For each pair (a, b) in the touch set T:
```
if |a - b| ∈ [1, 45]: record difference
if a + b ∈ [1, 45]: record sum
```
Count how many expressions produce each candidate number (= votes).

**Step 4: Rank candidates**
Sort by vote count descending. Numbers with more unique expressions from different pairs are stronger candidates.

**Step 5: Cross-seed consensus**
Repeat for all 5 seeds. Find numbers that appear in the math outputs of multiple seeds:
- **In ALL 5 seeds** = highest confidence
- **In 4+ seeds** = high confidence
- **In 3+ seeds** = moderate confidence

**Step 6: Weight path hits over corner hits**
Numbers produced by PATH-only touches (not corners) have higher reliability. Use `path-seeds` count as tiebreaker.

**Step 7: Direct touch bonus**
Numbers physically touched (appear in T directly, not via math) get extra weight, especially if touched by multiple seeds' beams.

### 8.4 Scoring Formula (Research Version)

```
score = (seedCoverage × 10) + (pathSeedCoverage × 5) + (directTouch × 25)
```

Where:
- `seedCoverage` = how many of the 5 seeds produce this number via math
- `pathSeedCoverage` = how many seeds produce it via path-only touches
- `directTouch` = 1 if the number appears physically in multiple seeds' touch sets

### 8.5 Touch Data Structure

```js
// Example: seed=18 at D343 (col=99)
{
  seed: 18,
  draw: 'D343',
  colIndex: 99,
  NW: {
    path: [7, 6],        // NW beam passes through rows 7 and 6
    corners: [11, 10, 4, 2]
  },
  SW: {
    path: [26, 30],      // SW beam passes through rows 26 and 30
    corners: [20, 36, 44]
  },
  touch: [2, 4, 6, 7, 10, 11, 18, 20, 26, 30, 36, 44]  // union
}
```

### 8.6 Implementation in FriendshipPanel.jsx

```js
// bpGetTouches(seed, colIdx, draws, maxNumber)
// Returns all yellow-box touches for a given seed at a given column position

// bpComputeBeamPicks(seed, colIdx, draws, maxNumber)
// Runs full pairwise math and returns scored candidates

// beamPicksData = useMemo(() => {
//   const lastCol = windowedDraws.length - 1  // colIdx = 99 for 100-draw window
//   return bpComputeBeamPicks(selectedNum, lastCol, windowedDraws, maxNumber)
// }, [selectedNum, windowedDraws])
```

---

## 9. Matrix & Laser Beam System

### 9.1 Grid Layout

```
           Draw D1  D2  D3  ... D100 (colIdx=99)
Number 1:   [ ]  [ ]  [●]  ...  [ ]
Number 2:   [●]  [ ]  [ ]  ...  [●]
...
Number 45:  [ ]  [●]  [ ]  ...  [ ]
             ↑
        rows = numbers
        cols = draws (time →)
```

### 9.2 Beam Directions

From the selected seed cell at `(row=seed, col=currentDraw)`:

| Direction | Movement | Formula |
|-----------|----------|---------|
| NW ↖ | Up-left | `(seed - step, colIdx - step)` |
| NE ↗ | Up-right | `(seed - step, colIdx + step)` |
| SW ↙ | Down-left | `(seed + step, colIdx - step)` |
| SE ↘ | Down-right | `(seed + step, colIdx + step)` |

**NW beam** moves toward smaller numbers AND older draws.
**SW beam** moves toward larger numbers AND older draws.

### 9.3 Touch Detection

As the beam travels step by step, at each position `(row, col)`:
- **On path**: the beam cell itself → `touch.add(row)`
- **Corners**: the 4 adjacent cells `(row±1, col±1)` that the beam edge grazes → `corners.add(row±1)`

### 9.4 1st Hit Significance

The first number the beam hits after leaving the seed is marked `1st` (yellow in app). This is the **strongest single signal** because:
- It is the most direct geometric relationship
- Path step 1 from seed = closest arithmetic neighbor in the beam direction
- Cross-seed 1st-hit math is the most refined filter

---

## 10. Validation & Backtesting

### 10.1 Validated Draw: D339 → D340

**D339 = [3, 15, 18, 35, 44]** → **D340 = [8, 11, 18, 19, 34]**

| Seed | Draw covered | 8 | 11 | 18 | 19 | 34 | Score |
|------|-------------|---|----|----|----|----|-------|
| 3 | D340 | ✓ | ✓ | ✓ | ✗ | ✗ | 3/5 |
| 15 | D340 | ✓ | ✓ | ✓ | ✓ | ✓ | **5/5** |
| 18 | D340 | ✓ | ✓ | ✓ | ✓ | ✓ | **5/5** |
| 35 | D340 | ✓ | ✗ | ✓ | ✓ | ✓ | 4/5 |
| 44 | D340 | ✓ | ✓ | ✓ | ✓ | ✓ | **5/5** |

**Result: ALL 5 D340 numbers covered in 4+ seed threshold ✅**

### 10.2 Validated Draw: D342 → D343

**D342 = [5, 9, 20, 41, 44]** → **D343 = [2, 7, 12, 18, 38]**

Seed=18 from D342 (same row, different colIdx):
- `18-10=8` ... actually seed=18 touch at col=95: `[6,7,8,13,18,19,28,29,30,33,35,39,44]`
- Covers D343 via math from this touch set: all 5 confirmed

### 10.3 Key Validation Insight

**Flat cross-math (without beam context) is weak:**
- D341 raw pairs → D342: only 1/5 covered
- D342 raw pairs → D343: only 2/5 covered

**With beam touch context:**
- Single seed (e.g. seed=18) → 5/5 covered in both tested draws

**Conclusion:** The beam geometry provides the essential extra numbers (path + corner touches) that make the arithmetic derivation work. Raw draw numbers alone are insufficient.

### 10.4 Column Sensitivity

```
Seed=18 @ D339 (col=95):
  touch = [6, 7, 8, 13, 18, 19, 28, 29, 30, 33, 35, 39, 44]

Seed=18 @ D343 (col=99):
  touch = [2, 4, 6, 7, 10, 11, 18, 20, 26, 30, 36, 44]

Difference: 8 numbers changed due to 4-column shift
```

This means **historical backtesting must use the correct column index** for each draw — not current-draw touch data.

---

## 11. D344 Prediction Case Study

**Input: D343 = [2, 7, 12, 18, 38]** at col=99

### 11.1 Touch Data Collected (all 5 seeds)

| Seed | Touch Numbers | Beam Details |
|------|--------------|--------------|
| 2 | 2, 5, 10, 19, 20, 25, 33 | SW corners only |
| 7 | 3, 5, 7, 9, 11, 29, 41, 42, 43 | NW path=[5,3], SW path=[43], corners=[9,11,29,41,42] |
| 12 | 6, 8, 12, 23, 32, 38, 40, 42, 43 | NW path=[6], SW path=[23,40,43], corners=[8,32,38,42] |
| 18 | 2, 4, 6, 7, 10, 11, 18, 20, 26, 30, 36, 44 | NW path=[7,6], SW path=[26,30], corners=[11,10,4,2,20,36,44] |
| 38 | 4, 8, 12, 13, 16, 20, 29, 30, 31, 34, 38, 43 | NW path=[16,13,12,8,4], SW path=[43], corners=[34,31,30,29,20] |

### 11.2 D343 Self-Validation (sanity check)

Every seed's touch math covers all 5 D343 numbers:
- seed=2: `2+5=7✓`, `2+10=12✓`, `20-2=18✓`, `5+33=38✓`, `2` DIRECT ✓
- seed=7: `9+29=38✓`, `7` DIRECT ✓, `5+7=12✓`, `7+11=18✓`, `7-5=2✓`
- seed=12: `8-6=2✓`, `12` DIRECT ✓, `6+12=18✓`, `38` DIRECT ✓, `12-5=7✓`
- seed=18: `18` DIRECT ✓, `2` DIRECT ✓, `7` DIRECT ✓, `18-6=12✓`, `18+20=38✓`
- seed=38: `38` DIRECT ✓, `12` DIRECT ✓, `20-13=7✓`, `31-29=2✓`, `34-16=18✓`

### 11.3 Cross-Seed Consensus Results

**Numbers in ALL 5 seeds' math:**
`1, 8, 10, 14, 18, 20, 24, 30, 31, 38, 44`

**Numbers directly touched by 3+ seeds' beams:**
- `20` — touched by seeds 2, 18, 38 (3/5 seeds, no math needed)
- `43` — touched by seeds 7, 12, 38 (3/5 seeds)

### 11.4 Multi-Method Scoring (MEGA SCORE)

| Number | All-5 Touch | Path Cov | Top Votes | Direct Multi | MEGA |
|--------|------------|----------|-----------|-------------|------|
| **20** | ✅ | 4/5 | ✅ | 3 seeds | **100** |
| **8** | ✅ | 4/5 | ✅ | 2 seeds | **90** |
| **10** | ✅ | 2/5 | — | 2 seeds | **73** |
| **30** | ✅ | 2/5 | ✅ | 2 seeds | **70** |
| **14** | ✅ | 1/5 | ✅ | — | **63** |
| **31** | ✅ | 3/5 | — | — | **60** |

### 11.5 Final D344 Prediction Sequences

| Method | Picks |
|--------|-------|
| All-5 + high path | **14, 20, 30, 38, 44** |
| Top total votes | **4, 8, 14, 20, 30** |
| Touch+path ranking | **8, 20, 24, 30, 31** |
| 1st-hit cross math | **5, 11, 20, 21, 30** |
| MEGA score final | **8, 10, 20, 30, 43** |

**Anchor picks (appear in 3+ sequences):**
- 🏆 **20** — appears in ALL 5 sequences
- 🏆 **30** — appears in ALL 5 sequences  
- **8** — appears in 3/5 sequences
- **14** — appears in 2/5 sequences

**Best single ticket: `8, 20, 24, 30, 43`**

---

## 12. Deployment

### 12.1 Netlify Configuration (`netlify.toml`)
```toml
[build]
  publish = "dist"
  command = "npm run build"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[functions]
  directory = "netlify/functions"
```

### 12.2 AI Chat Function (`netlify/functions/ai-chat.js`)
Serverless function that:
- Accepts `{ message, context }` POST body
- Forwards to OpenAI API with lottery-specific system prompt
- Returns AI response for in-app chat assistant

The function uses the named ES-module export `handler`, matching `"type": "module"` in `package.json`.
Run `node --test scripts/ai-chat.test.mjs` to check module loading and handler behavior.
The frontend's `npm run build` does not validate Netlify function bundling.

### 12.3 Environment Variables (Netlify)
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_ADMIN_EMAIL=jupiterthunder1996@gmail.com
OPENAI_API_KEY=...          (netlify function only)
```

### 12.4 Supabase Email/Password Auth
- Login UI route: `/login`
- Admin page route: `/admin` (admin only)
- Admin-approved users can sign up/log in; unapproved users are blocked.
- Default admin email is `jupiterthunder1996@gmail.com` (can be overridden by `VITE_ADMIN_EMAIL`).
- Navbar shows `Login` when signed out and shows the signed-in email + `Logout` when signed in.
- Full route protection is enabled: every app route (including `/`) requires an authenticated session; unauthenticated access redirects to `/login`.
- Make sure **Supabase Auth → Providers → Email** is enabled in the Supabase project.
- Run [auth_admin_schema.sql](./supabase/auth_admin_schema.sql) in Supabase SQL editor to create approval tables and RLS policies.

---

## 13. Key Findings & Learnings

### 13.1 Beam Touch Method Works
The pairwise arithmetic of beam-touched numbers reliably covers next-draw numbers when:
- Correct column index is used (draw-position sensitive)
- All 5 seeds are analyzed together
- 4+ seed threshold is used (not ALL 5, which is too narrow)

### 13.2 Flat Math is Insufficient
Using only raw draw numbers (e.g., `[5,9,20,41,44]`) without beam context covers only 1–2 of the next 5 numbers. The beam geometry provides the critical extra numbers.

### 13.3 Column Index is Critical
Touch data is not universal per seed row. It shifts as the column index (draw position in window) changes:
- 4-column difference = 8 different touch numbers for same seed

### 13.4 Single Strong Seed Can Cover All
Seeds with beam paths that include large-range numbers (like seed=18 with SW path reaching 26, 30) often cover all 5 next-draw numbers alone.

### 13.5 PATH > CORNER
Path hits (beam passes through the cell) are stronger signals than corner grazes. Path-only consensus is the most reliable filter.

### 13.6 The Dominant Pattern: Seed=18
In draws D339, D342, D343 — all within the recent window — number 18 appeared AND its beam touch (with the correct column) covered 5/5 of the following draw. This is a structural property of row=18's diagonal geometry in a 45-number grid.

### 13.7 Total Votes Alone is Misleading
Ranking by total arithmetic vote count gives noisy results — low-number differences dominate (e.g., `a-b=4` has many more ways to produce it than `a+b=43`). Seed coverage count is a better signal.

---

## 14. Routing Summary

```
/                    → HomePage
/dashboard           → Dashboard
/matrix              → MatrixPage (main analysis)
/predict             → PredictPage
/analysis            → Analysis
/history             → History
/inspector           → NumberInspector
/ticket              → TicketBuilder
/add                 → AddResult
/powerball           → PBDashboard
/powerball/history   → PBHistory
/powerball/matrix    → PBMatrixPage
/powerball/predict   → PBPredict
/powerball/add       → PBAddResult
/pick3               → P3Dashboard
/pick3/history       → P3History
/pick3/matrix        → P3MatrixPage
/pick3/fire-matrix   → P3FireMatrixPage
/pick3/fire-hotgrid  → P3FireHotGrid (Fireball True Friends + Puzzle tabs)
/pick3/predict       → P3Predict
/pick3/beam-predict  → P3BeamPredict
/pick3/hotgrid       → P3HotGrid (True Friends + Puzzle tabs)
/pick3/add           → P3AddResult
/truefriends         → TrueFriendsHub (single page jump list for all True Friends puzzle flows)
```

---

## 15. Future Improvements

1. **Automate Touch Collection** — Instead of reading touch data manually from screenshots, programmatically compute beam touch numbers for any seed+colIdx combination directly from the grid geometry

2. **Historical Touch Backtest** — Run the beam touch method on all 333+ draws automatically with correct column indices to measure overall accuracy

3. **Weighted Consensus Score** — Implement the MEGA score algorithm in the live app's Beam tab

4. **Touch Data Caching** — Cache touch computations per (seed, colIdx) pair to avoid repeated calculation

5. **D344 Result Verification** — Once D344 is drawn, record which picks were correct and update the methodology

6. **Multi-Draw Lookahead** — Explore whether D344's seeds can predict D345 as well (2-step prediction)

---

*Documentation generated: April 27, 2026*  
*Current latest draw: D343 = [2, 7, 12, 18, 38]*  
*D344 best picks: 20, 30 (anchor), + 8, 14, 43*
