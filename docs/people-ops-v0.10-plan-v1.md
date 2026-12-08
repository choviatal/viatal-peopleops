# People Ops v0.10 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (Cho said "build" with no further questions, and asked for no subagents). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship People Ops v0.10: a report that shows attention by subject and who dealt with each item, playtest login and admin in one HTML file, the 16 comment fixes, shared icons and names.

**Architecture:** Two new source files on top of v0.9, same wrapper pattern (`var f0 = E.fn; E.fn = function () {...}`): `src/engine-v10.js` (DOM-free rules and report data) and `src/ui-v10.js` (screens, store, login, admin). v0.9 report internals (`E.report9`) are read, never rewritten. Tester records and run states sit behind one `Store` interface with a local implementation.

**Tech Stack:** Plain JS, no dependencies. `node build.js` to `dist/people-ops-v0.10.html`. Tests: `node test/actions.js`, `node test/headless.js 30`, `python3 test/browser.py all|desk|phone|v8|v9|v10` (Playwright). jsPDF 4.2.1 from cdnjs, lazy, as in v0.9.

**Spec:** `docs/people-ops-v0.10-design-v2.md` (approved 4 Dec 2026). Mockups: `/home/claude/po-mock/project/*.dc.html`.

## Global Constraints

- No em dashes in any text. English only. Dummy data only.
- Report numbers are raw counts from the record. No opinion, no inference.
- Hidden numbers (morale, stress, a warning's cause) stay hidden until the run ends.
- v0.9 artifact, v0.9 save key `people-ops-v09-save` and `backup/src-v09-published` are never touched. v0.10 state has `S.v === 10`.
- Phone: at 390 px nothing scrolls sideways, each table is a stack of labelled cards, touch targets 44 px or more.
- Bot survival must not fall below: casual 25 of 30, sensible 30 of 30, builder 29 of 30. Floors stay 146 of 146 (or every game that did not run out of cash).
- Codes are 4 digits, numbers only. Presets: tester1 to tester9 = 1234, 2345, 3456, 4567, 5678, 6789, 7890, 8901, 9012.
- The admin PIN is set by Cho on first open and is never printed, logged or defaulted.
- Markers: `/*V10-RULES*/` (engine-v10.js), `/*V10-UI*/` (ui-v10.js), `/*V10-CSS*/` (style.css), `/*V10-TESTS*/` (test/actions.js, sections `// 16a` onward), `#V10-BROWSER` (test/browser.py, `run10`).
- Each task ends with: rules test green, browser check green for the screens it touched, one row in `V010-PROGRESS.md` (`python3 tools/prog10.py`), `cp -r src backup/src-v010-<task>`.
- Final gate green twice in a row, then publish as a NEW private artifact "People Ops v0.10" with downloads declared.

## Review Focus

1. Browser storage missing or throwing (private mode, sandboxed frame): login still works in memory and the screen says results will not be kept. Test in Task 6.
2. A tester closes the tab mid-run and comes back with the same code: same week, same calendar, play time not counted twice. Test in Task 6.
3. Importing a file that is not a v0.10 result (not JSON, a v0.9 save, wrong shape): refused with one plain line, nothing stored. Test in Task 7.
4. A name with markup or 200 characters: escaped in the admin table, report header, PDF and file name; trimmed to 60 characters. Test in Task 6.
5. A run that ends early (cash out in week 6) or a 1-year run: board, week chart and item list still render; 52 weeks group by 4. Test in Task 3 (data) and Task 4 (screen).

---

### Task 0: Scaffold

**Files:** Create `src/engine-v10.js`, `src/ui-v10.js`, `tools/prog10.py`, `tools/addtest10.py`, `V010-PROGRESS.md`. Modify `build.js` (add both files, output `dist/people-ops-v0.10.html`, title "People Ops v0.10"), `test/actions.js` (require engine-v10, add `/*V10-TESTS*/` after `/*V9-TESTS*/`), `test/bots.js` and `test/headless.js` (require engine-v10), `test/browser.py` (`run10`, `#V10-BROWSER`, target file, `v10` argument), `src/style.css` (`/*V10-CSS*/`), `src/ui-v7.js` (state check `v === 10`).

**Interfaces:** Produces `E.V10 = true`, `E.r10(S)` returning `S.r10 = { day: -1, blk: [], seenK: [], look: [], rev: {} }`, `S.v = 10` set in `E.newGame`. `window.PO_NO_LOGIN = true` makes `PO_UI.start()` skip login (legacy browser suites set it with an init script).

- [ ] Step 1: add the files and markers; `node build.js` prints `built dist/people-ops-v0.10.html`.
- [ ] Step 2: `node test/actions.js` ends `ACTIONS OK`; `node test/headless.js 30` unchanged; `python3 test/browser.py all` ends `ERRORS: 0`.
- [ ] Step 3: progress row, `cp -r src backup/src-v010-start`.

### Task 1: Capture (blocks, what was checked, items)

**Files:** Modify `src/engine-v10.js`. Test `test/actions.js` section `// 16a`.

**Interfaces:**
- `E.SUBJ10 = [{id, en, ic}]` ids `prob, hire, pay, grow, care, team, co, biz` (names as in spec 4.2).
- `E.subjOfBlock10(b)`, `E.subjOfDec10(j)`, `E.subjOfHead10(h)`: return a subject id or `null`.
- `E.WHO10 = ['you', 'gave', 'heads', 'nobody']`; `E.whoOfDec10(j)`: `gave` for `fixAssign, assignDiag, handWarn9, order, setCover, assignTasks`, and for `decide`/`decideTrain` whose text starts "Yes"; else `you`.
- Day record: `E.runDay` wrapper commits once per finished day into `R10.blk` rows `{t, w, d, k, subj, pids, dept}` (every block, `cont` skipped) and `R10.seenK` rows `{t, k: 'one'|'coffee'|'walk'|'meet', pid, dept}`.
- `E.items10(S)` returns `[{id, w, d, subj, who, x, by, blocks, cash, ppl, chk, chkBy, ty, open}]` built from: journal lines with `ty9` and no `skip10`; action blocks; `S.hd8`; warnings with outcome `none` or `chk_none` or no outcome; backlog and waiting candidates at the end. A warning that was acted on or given away is not a second item.

- [ ] Step 1: test `16a`: play 12 weeks with the builder bot (seed 352). Assert `R10.blk.length === 240 - (number of cont blocks)` per finished week rule: each finished week adds at most 20 rows; every row's `subj` is in `SUBJ10` ids or null; `one` blocks map to `care`, `own` to `biz`, `fix` to `prob`, `interview` to `hire`.
- [ ] Step 2: test `16a`: `E.items10(S)` every item has `who` in `WHO10` and `subj` in ids; a `handWarn9` line gives one item `who: 'gave', subj: 'prob'`; an ignored warning gives `who: 'nobody'`; sum of the four buckets equals `items.length`.
- [ ] Step 3: run, see it fail, implement, run to `16a capture ok`.
- [ ] Step 4: Auto: anything done while `U.state.auto9`/`S.auto10` is marked `auto: 1` and reported as `who: 'heads'` never `you` (spec 4.2 last line). Test in `16a` with the autopilot bot.

### Task 2: Decision rule, "Looked at", checked first

**Files:** Modify `src/engine-v10.js`, `src/ui-v6.js` (`journalCard` hides `skip10` lines). Test `// 16b`.

**Interfaces:**
- `E.REV10 = { toggleFocus, togglePolicy, setPolicy, followHq, copyPolicies, setBenefit, setDir, setObjective, applyPreset }`: each wrapped; first call of a key in a game day stores the value before. At day end (in the Task 1 wrapper): value unchanged: all its journal lines get `skip10 = 1` and one look line `tried N options, changed nothing`; changed: all but the last get `skip10 = 1`, the last gets `net10 = N`. `toggleFocus` lines always get `skip10 = 1` and a look line.
- `E.look10(S, { k: 'profile'|'cand'|'page'|'policy'|'focus'|'tried', id, x, ms, pid, dept, subj })`: ignores `ms < 3000` unless `k` is `focus` or `tried`; merges same `k + id` on the same game day (`n += 1`, `ms += ms`); caps at 400 rows (oldest dropped).
- `E.hire` wrapper: the journal line gets `chk9 = 1, chkBy10 = 'interview'`. `E.chkBy10(S, j)` returns `{k, w}` of the latest `seenK` row in the 20 days before, or null.

- [ ] Step 1: test `16b`: toggle a policy on then off in one day, run the day: no journal line without `skip10` for it, one look row `k: 'tried'`. Toggle on only: exactly one visible line.
- [ ] Step 2: test `16b`: `E.look10` with 2000 ms adds nothing; two 4000 ms profile looks at one person the same day make one row `n: 2, ms: 8000`; row 401 drops row 1.
- [ ] Step 3: test `16b`: a hire's line has `chk9 === 1` and `chkBy10 === 'interview'`; focus ticks never appear in `E.items10`.
- [ ] Step 4: implement, run to `16b decisions ok`.

### Task 3: Report data

**Files:** Modify `src/engine-v10.js`. Test `// 16c`.

**Interfaces:** `E.report10(S)` returns `E.report9(S)` plus:
- `board: { rows: [{subj, en, ic, items, you, gave, heads, nobody, blocks, wk: [n per week]}], tot: {...}, of: weeks * 20 }`
- `wbw: [{w, you, gave, heads, nobody, cash, blocks, auto}]` (a 52-week run groups by 4: `{w: '1-4', ...}`)
- `keys: { time: [{n, t}], deleg, judge, dev, rel, fair }` three each, `t` is 7 words or fewer, taken from facts `report9` already holds
- `impact: [{w, x, ic, cash, cashDir, ppl, pplDir, chk, chkBy, later}]` top 5 by size then cash
- `looked: [...]`, `items: [...]`, `guide: [{id, shows, counts, ends}]` (copy fixed in spec 4.4 point 2 and the lens guide mockup)

- [ ] Step 1: test `16c`: for seeds 352 and 77 after 12 weeks: every board row has `you + gave + heads + nobody === items`; `tot.blocks` equals the sum of rows and is at most 240; `wbw.length === 12` and its bucket sums equal the board totals.
- [ ] Step 2: test `16c`: every `keys[lens]` has 1 to 3 entries, each `t` has at most 7 words and no "because"; `impact.length <= 5`, sorted.
- [ ] Step 3 (Review Focus 5): a game that runs out of cash early still returns a report with `wbw.length === weeks played`; a 52-week game returns 13 groups.
- [ ] Step 4: implement, run to `16c report ok`.

### Task 4: Report screen

**Files:** Modify `src/ui-v10.js`, `src/style.css`. Browser checks in `run10`.

**Interfaces:** `U.reportCard10(S)` replaces `U.reportCard8`. Dialogs `rp10Guide`, `rp10Subj` (item list with subject switcher, tabs "Decisions and actions" and "Looked at"), `rp10Week` (one week opened, previous and next). Layout and copy follow `Main`, `LensGuide`, `MapC`, `Decisions` mockups, desktop and phone.

- [ ] Step 1: browser check: finish a 12-week game with the fast-forward hook; the report shows sections in spec order 4.1; the board has 8 rows plus total; tapping a row opens its list; the list has the two tabs; no `.rp9-map` element remains.
- [ ] Step 2: phone check (390): `document.documentElement.scrollWidth <= innerWidth`; board rows render as cards; the week stepper buttons are 44 px or more.
- [ ] Step 3: implement, run `python3 test/browser.py v10`.

### Task 5: Report PDF

**Files:** Modify `src/ui-v10.js`.

**Interfaces:** `U.reportPdf10(S, opts)` replaces `U.reportPdf8`; `opts.early` adds the mark "Early read, week N". Page order as spec 4.1, appendix lists every item by subject.

- [ ] Step 1: browser check: Export PDF produces a download named `people-ops-report-*.pdf` larger than 20 KB with no console error.
- [ ] Step 2: implement, run.

### Task 6: Store, login, resume, result file

**Files:** Modify `src/ui-v10.js`, `src/ui-v7.js` (save key per code), `src/ui-v8.js` (setup shows only the modes allowed), `src/style.css`.

**Interfaces:**
- `U.store10 = { ok, testers(), putTester(t), delTester(code), getRun(code), putRun(code, o), delRun(code), pin(), setPin(p) }`, all returning Promises. Local: testers and PIN in localStorage (`people-ops-v010-testers`, `people-ops-v010-pin`), runs in IndexedDB `people-ops-v010` store `runs`, falling back to localStorage `people-ops-v010-run-<code>`, then to memory with `ok = false`.
- Tester: `{ id, code, modes: ['q'|'y'|'a'], min, name, mode, state: 'new'|'playing'|'done'|'clock', week, weeks, playMs, startedAt, lastActive }`.
- Views `login`, `taken`; `UI.me10` is the active tester. Autosave after every finished day and at the end. `U.resultFile10()` downloads `people-ops-result-<code>-<safe name>.json` = `{ v: 10, kind: 'people-ops-result', tester, run }`.

- [ ] Step 1: browser check: code `4567`, name, tick: Start is disabled until all three are in; wrong code says "No such code"; start reaches the game in the allowed mode.
- [ ] Step 2 (Review Focus 2): play 2 weeks, reload, enter `4567`: "This code is already in use", Continue resumes at week 3; a different name is refused.
- [ ] Step 3 (Review Focus 1, 4): with storage stubbed to throw, login works and shows "Results will not be kept on this device"; a name of `<b>x</b>` plus 200 characters shows escaped and trimmed to 60.
- [ ] Step 4: implement, run.

### Task 7: Admin, early read, import, Results locked

**Files:** Modify `src/ui-v10.js`, `src/ui-v9.js` or `src/ui-v8.js` where Results is offered, `src/style.css`.

**Interfaces:** View `admin` (hash `#admin`): PIN set on first open, asked after; tiles; Add tester (next id, unused 4-digit code, modes); rows with Open report or Early read (week 5 on), PDF, Reset, Remove, Change modes; Import a result file; duplicate flag "2 runs on this code" with "Counts" choice. `U.resultsLocked10(S)` true until `S.over` or the clock ended.

- [ ] Step 1: browser check: first open asks to set a PIN; wrong PIN refused; add `tester10` with code `2468`; a used code is refused; Reset wipes after a confirm.
- [ ] Step 2: browser check: a tester at week 3 sees the locked Results card, no report; the admin sees no Early read before week 5 and one from week 5 with PDF.
- [ ] Step 3 (Review Focus 3): import of `not json`, of a v0.9 save and of `{}` each show "This is not a People Ops v0.10 result file" and store nothing; importing a second file for a code flags both.
- [ ] Step 4: implement, run.

### Task 8: Fixes on the Dashboard and warning card (8, 9, 10, 11, 13)

**Files:** Modify `src/ui-v5.js`, `src/ui-core.js` (`flowHtml`), `src/ui-v9.js` (`U.warnCard9`), `src/ui-v10.js`, `src/style.css`.

- [ ] Step 1: browser checks: Skills opens a list by skill, a skill opens person, team, has, needs, task, with `?` for an unseen level; the Compliance tile has a tip naming 60 and 78; each flow bar shows a number and unit and the legend line; "Needs you" is the first card; a warning card shows a team dot and name.
- [ ] Step 2: implement, run.

### Task 9: Rule fixes (12, 14, 15, 16, 19)

**Files:** Modify `src/engine-v10.js`, `src/data.js` (own-work line `network`, `OWN_PLUS.network`), `src/ui-cal.js` or `src/ui-v10.js` (chips), `src/engine-v8.js` only through wrappers. Test `// 16d`.

**Interfaces:** `E.WARN10 = { quiet, payq, seat, handoff, comply, openseat }` added to `E.WARN9`; detectors run after `detectWarn9`, skipped under `S.legacy9`, one per 4 weeks per key. `D.CEO_TASKS` gains `{ id: 'network', name: 'Networking and outreach', need: 0 }`: 1 or 2 blocks give a lead chance and stronger next candidates, 3 or more lower alignment. `E.secAdopt10(S)` turns `S.series`/`S.reps` into Secretary rules once. Notice: hire starts `S.week + 1`; resignation `leaveAt = S.week + 4`; forced resignation in week 7.

- [ ] Step 1: test `16d`: each of the six triggers fires from a hand-built state and not twice within 4 weeks; none fires under `S.legacy9`.
- [ ] Step 2: test `16d`: a hired candidate is not active until the next week; `E.dealResign9` sets `leaveAt === S.week + 4`; in 30 seeds the forced resignation lands in week 7 and the person leaves by week 11.
- [ ] Step 3: test `16d`: repeats present before the Secretary arrives become rules and are not booked twice; 3 network blocks lower alignment, 1 does not.
- [ ] Step 4: `node test/headless.js 30`: survival at or above the floor in Global Constraints. Tune numbers until it is.

### Task 10: Org chart and Directory (17, 18, 20)

**Files:** Modify `src/ui-views.js` (`clampPan`, resize, layers), `src/style.css` (`.ro-tbl .ro-who`).

- [ ] Step 1: browser checks: the chart drags when it fits the stage until the outer box is centred; after a resize the centred column stays centred (within 4 px); two layers named "Reporting and workload" and "Relationships and mood"; a Directory row's cells share one baseline (name cell height equals row height).
- [ ] Step 2: implement, run desk and phone.

### Task 11: Icons and names

**Files:** Modify the icon table (`src/ui-core.js` `IC`), strings across `src/ui-*.js`, `src/style.css` (stroke 1.75). Test `// 16e`. Source of truth: project doc `claude/viatal-icon-set-v1.md` and `claude/people-ops-icons-prompt-v1.md` sections 1 to 3.

- [ ] Step 1: test `16e`: no two icon keys share one glyph; no game-only glyph equals a shared one.
- [ ] Step 2: browser checks: menu reads Directory, Recruitment, Company Hub; the profile-drawer note is one normal line under the header at 1440 and 390.
- [ ] Step 3: implement, run.

### Task 12: Gate and publish

- [ ] Step 1: `node test/actions.js && node test/headless.js 30 && python3 test/browser.py all`, twice in a row, all green.
- [ ] Step 2: publish `dist/people-ops-v0.10.html` as a new private artifact "People Ops v0.10", declare downloads, confirm v0.9 is unchanged.
- [ ] Step 3: report to Cho: headline, numbered points, test and bot counts, anything not done and why, link, what to check by hand.
