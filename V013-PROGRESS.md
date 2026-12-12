# People Ops v0.13 progress (Build 9: the hidden people engine and lead times)

Prompt: people-ops-build9-prompt-v5.md, sent by Cho 11 Dec 2026 19:57. Conflicts round answered 20:06 and 20:10 ("Now build, reduce the idle and test time during the build"). Branch: build9-people-engine. Not merged.

| Item | State | Note |
|---|---|---|
| Stage 0 Offline frozen, baselines | done | offline-v0.10/ is the offline game's own copy; `node build.js` builds from it, md5 b888158b8e873d517f3254f7f9d6933d unchanged. test/baseline.js wrote test/fixtures/v012-ref.json (20 seeds) and v012-save-week5.json before any rule changed. |
| Stage 1 Player seat hook (section 5) | done | 102 checks now read S.playerSeat through E.meId, E.me, E.isMe; 37 lines kept (top seat). List: docs/SEAT-HOOK-CHECKS.md. Proof: same state and same report as v0.12 on 20 of 20 seeds. Commit 8e44190. |
| Stage 2 Lead times (section 4) | done | src/engine-lead.js (E.LEAD13). Paid on order; working and costing upkeep from the ready week. Hires start by level; let go with 4 weeks' notice, now, or for cause the same week. test/theory.js lead: 235 checks. |
| Stage 3 Theory engine T1 to T4 (sections 1, 2) | done | src/engine-theory.js (weights E.W13, registry E.THEORY, effort, three meters and the trust blend, drivers, comfort needs, the weekly tick) and src/engine-people13.js (targets, promises, reasons, asking first, news, complaints, days off, hints). T5 deferred. |
| Stage 4 Report facts, floor, screens (section 3) | done | src/engine-report13.js: 12 facts on five lens cards, counted from event records and orders only. Floor: 4 new counts in E.FLOOR9. Screens: src/ui-people13.js plus hooks in ui-cal.js, ui-views.js, ui-v5.js, ui-v8.js, ui-v9.js, ui-hub.js. |
| Stage 5 Bots, balance, tests, docs | done | test/theory.js: 377 checks (lead, seat, engine, report, words, docs, save, bots). test/build9.py: 94 browser checks (47 desktop, 47 phone). src/theory-registry.js and scripts/theory-doc.js write docs/THEORY-ENGINE.md. |
| Stage 6 Gate, preview, report | done | Final pass on the committed code, 11 Dec: offline md5 b888158b8e873d517f3254f7f9d6933d unchanged; ACTIONS OK; older bots and floors as below; THEORY OK 377 checks; API OK 105 checks; ONLINE ERRORS 0; Build 8 suite 229 of 229; Build 9 screens 94 of 94 (run 3 times). The offline walkthrough was not run (frozen file, checksum instead). |
| Admin: Play a copy, New unsaved game | done | Both open in the pitch window (/admin/pitch#run=<id>, #new=q or y or a). Neither writes anything: checked in test/build9.py (no request other than GET, the tester's run identical before and after). |

Cho's answers (conflicts round, 11 Dec 2026)
- Offline: "just make the live version work". The offline file stays exactly as it is; only the live game changes.
- The three fairness meters are held by every person toward the player's seat (the CEO now). trustMgr stays the one number toward their own head. In the manager scenario the meters follow the player's seat.
- Bot bar: difficulty stays as today. Both new bots survive 20 of 20 and neither ends below today's objective progress on the same seeds (instead of "reach the objective on half of 20 seeds").
- "Theory beats it": comfort (pantry, wellness room, canteen, fair pay, fair workload) only removes a drag. Morale above its neutral point no longer adds effort. Above normal comes from E, I and V only.
- Gaps, all as recommended: a promise is kept when the raise or an explained "no", the review or the training happens by the due week, broken when that week passes; a day off is a one-click action, and a person can also ask for one themselves (Cho's addition); mgrFollowThrough = share of the manager's own items closed on time; "Ask the team first" on a policy change (1 block, effect next week) or "Change now"; new policy "Appeal process"; no salary leak, peers are same team and same level; a short announcement costs 1 block; bad news = client lost, fine, benefit or policy cut, someone let go or resigning; announcement = office move, new branch, new policy; letting go offers "leaves now" (as today) or "works 4 weeks", no law wording added.
- Admin page: "Play a copy" of any tester's run (nothing saved, the tester's record untouched) and "New unsaved game".
- Test time: bot tests without a browser; browser suites at the end only; the offline walkthrough is replaced by the checksum (the offline file is frozen).

Baseline on v0.12 (20 seeds, before any rule change)
- Sensible bot, 1-year Revenue game: average effort week 1 1.0260, week 6 1.0179, week 12 1.0144; objective progress 85.2%.
- Objective reached, 1-year game, sensible / builder: Runs without you 14 / 20 of 20; Revenue 5 / 7; Cash 3 / 4; People, Culture, Branch 0 / 0. Average progress: Revenue 85% / 89%, Runs 89% / 100%.
- Do-nothing bot went under on 20 of 20 seeds.

Rulings
- Ruling: the seat hook covers the rule files only. The screens still say 'ceo' in 66 places: they draw what the player sees, which must not change in this build. Cost if wrong: the manager scenario has to move them, which it has to do anyway.
- Ruling: one helper in engine-v9.js (clean) keeps its hard-coded check because it has no game state in reach; its lists never hold the player. Cost if wrong: one line in the manager scenario.

Rulings made during stages 2 to 5
- Ruling: v0.13 draws its own random numbers from a side stream (E.rnd13, seeded from the game seed), not from the game's main stream. Why: the older sequence of events stays what it was for a given seed. Cost if wrong: none for play; two streams to keep in mind.
- Ruling: what the older rules add to or take from trust in the top seat lands in fair treatment (jInter) first and spills into the other two meters only when that one is full or empty, so the blend moves by exactly what the older rule intended. Why: without the spill, trust could never rise above about 67 from 1:1s alone and the older thresholds would stop firing. Cost if wrong: fair rules and fair share drift up a little with contact; the report is not affected because it counts events.
- Ruling: leaving risk from a low meter or a seat that does not suit the driver is applied as a level that is replaced each week, not added up week after week. Misfit risk lowered from 0.005 to 0.002 a week (the base risk is 0.002). Cost if wrong: misfits leave less often than the prompt's starting value implied.
- Ruling: a broken promise, and bad news told by message or not told at all, are remembered for a few weeks as a higher chance of leaving (T2.sting*); explaining bad news lowers it. Why: with the prompt's starting values alone, the bots that break promises or send messages did not lose more people than the others inside 20 seeds. Cost if wrong: these two habits cost more people than the prompt's numbers alone would.
- Ruling: for the news test both bots get one extra piece of bad news every 4 weeks. Why: a year holds about 3 pieces of bad news on its own, too few for the habit to show against chance in 20 seeds. Cost if wrong: the test proves the direction under a steady stream of bad news, not at the natural rate.
- Ruling: mgrFollowThrough for a head is the share of their own work that landed on time last week (lastRate), as agreed; for the player's direct reports it is the player's own promise record.
- Ruling: the names and explanations of the theories are in src/theory-registry.js, which no build list includes. The game sent to a browser carries ids, weights and lens ids only; test/theory.js words checks every string and the built bundles.
- Ruling: a meeting the player chose (town hall, short announcement, asking the team) that is no longer on the calendar is booked again in the first free slot at the start of the day. After 2 weeks without it, the team hears the news in the corridor, or the change is dropped.
- Ruling: a complaint answered with the wrong kind of fix stays open until its date and each fix can be tried once; then it lapses with a small morale cost. An unanswered one costs more.
- Ruling: a new policy is an announcement and a cut benefit or an ended freedom (flexible hours, hybrid, open door) is bad news, unless the team was asked first. A fine is bad news. A resignation is softer news than a dismissal (half weight).
- Ruling: the older test bots now answer the new requests the way their kind of player would (casual: the quickest click; sensible and builder: a short announcement, the matching fix when it is cheap, the day off given). Why: they stand for players who answer what lands on the desk. Cost if wrong: their survival figures are not like for like with v0.12.
- Ruling: the hands-on bar is the v0.12 sensible bot (85.2%) and the delegating bar is the v0.12 builder bot (89%), each on the same 20 seeds. The delegating bot is the builder bot that asks the team before a policy change.
- Ruling: effort in week 1 was left at 1.035 (v0.12: 1.026) instead of being tuned down, and a good head was made to count for more (rewHead 0.10 to 0.14). Why: lead times and the new requests already cost the player; with both, the main bots end where they did in v0.12. Cost if wrong: effort late in a year runs higher than in v0.12 (1.06 to 1.09 against about 1.01).
- Ruling: S.v stays 10. An unfinished save takes the new hidden values when it is opened (E.migrate13); a finished run is never touched.

Bot results (final weights, 20 seeds, 1-year Revenue game)
| Bot | Survived | Avg end week | Resignations (20 games) | Effort at end | Tasks landed | Complaints | Fair-rules trust | Objective |
| promise keeper | 20 of 20 | 52 | 65 | 1.098 | 2750 | 553 | 68.5 | 89.3% |
| promise breaker | 18 of 20 | 50 | 120 | 1.017 | 2598 | 547 | 63.3 | 82.2% |
| comfort rooms bought | 18 of 20 | 49 | 80 | 1.072 | 2579 | 484 | 62.6 | 87.5% |
| no comfort rooms | 20 of 20 | 52 | 75 | 1.069 | 2767 | 553 | 63.3 | 90.2% |
| explains bad news | 20 of 20 | 52 | 68 | 1.080 | 2744 | 605 | 72.6 | 88.2% |
| message only | 19 of 20 | 51 | 125 | 1.066 | 2674 | 557 | 62.2 | 86.4% |
| by the book | 20 of 20 | 52 | 66 | 1.073 | 2749 | 583 | 65.3 | 87.9% |
| case by case, reasons given | 20 of 20 | 52 | 67 | 1.072 | 2720 | 583 | 65.6 | 84.3% |
| case by case, no reasons | 20 of 20 | 52 | 73 | 1.061 | 2722 | 588 | 56.1 | 87.2% |
| does nothing | 0 of 20 | 14 | 48 | 0.913 | 517 | 111 | 32.9 | 48.3% |
| hands-on | 20 of 20 | 52 | 57 | 1.090 | 2765 | 548 | 68.6 | 89.8% |
| delegating | 20 of 20 | 52 | 56 | 1.071 | 2734 | 564 | 63.7 | 89.9% |

Notes on the table: the two news bots get one extra piece of bad news every 4 weeks; the two comfort bots both move office and buy Basic IT first, so the rooms are the only difference.
Older bots, 30 seeds (v0.12 in brackets): nothing 0 (0), autopilot 6 (13), casual 23 (28), sensible 30 (30), builder 30 (28). Floors: 146 of 146 twelve-week games; 10 of 10 in the 1-year game.
Sensible bot, 1-year Revenue game: effort week 1 1.0348, week 6 1.0431, week 12 1.0577; objective progress 87.5% (v0.12: 1.0260, 1.0179, 1.0144; 85.2%).

Lead times (final)
| What | Weeks |
|---|---|
| Basic IT system, Meeting rooms | 1 |
| Workflow system, CRM, HRIS, Learning platform, Pantry & common area, Wellness & quiet room, Training room | 2 |
| Automation, Canteen | 3 |
| Office move to Medium office / Large office | 3 / 4 |
| New branch | 4 |
| Hire: staff / senior / manager | 1 / 1 to 3 / 2 to 4 |
| Let go | now, or works 4 more weeks; for cause the same week |

Test expectations changed, with the reason
- test/actions.js, 8 purchase checks and 2 hire checks: an upgrade, an office move or a branch is ordered, then ready; a hire starts by level (helper ready13).
- test/actions.js N5: the fixture picks a pair where both are active (the manager it used to pick is on notice in the new sequence).
- test/actions.js "the rest of the pool stays for the twin seat": checked by seat, not by count, because another seat of the same kind can open in the same week.
- test/actions.js icon checks: 7 new icons, 2 new block types.
- test/headless.js: floors now include bad news, a peer comparison, a comfort complaint and a growth complaint (E.FLOOR9).
- test/bots.js: the older bots answer the new requests (see the ruling above).
- test/browser.py (the offline walkthrough) is not part of the gate: the offline file is frozen and checked by its checksum.

Weights (final values; the same table is in docs/THEORY-ENGINE.md, written from the code)
| Weight | Value |
|---|---|
| T1.shift.steady | 0 |
| T1.shift.stretch | 0.1 |
| T1.shift.hard | 0.25 |
| T1.overload | 0.6 |
| T1.coached | 0.1 |
| T1.wPromise | 0.5 |
| T1.wProc | 0.3 |
| T1.wFollow | 0.2 |
| T1.vFloor | 0.3 |
| T1.vOffer | 0.5 |
| T1.vMotivator | 0.1 |
| T1.base | 0.7 |
| T1.core | 0.5 |
| T1.lo | 0.7 |
| T1.hi | 1.2 |
| T1.rewStart | 0.42 |
| T1.rewDecay | 0.25 |
| T1.rewJob | 0.06 |
| T1.rewHead | 0.14 |
| T1.dayOff | 0.8 |
| T2.wDist | 0.3 |
| T2.wProc | 0.35 |
| T2.wInter | 0.35 |
| T2.distK | 60 |
| T2.distGot | 4 |
| T2.distLo | -12 |
| T2.distHi | 6 |
| T2.inconsistent | -5 |
| T2.inconsistentAppeal | -3 |
| T2.inconsistentOthers | -2 |
| T2.noConsult | -3 |
| T2.consulted | 2 |
| T2.appealOn | 2 |
| T2.handedDown | -4 |
| T2.explainedNo | 0 |
| T2.flightLow | 40 |
| T2.flightPer | 0.01 |
| T2.explain | 5 |
| T2.short | 1 |
| T2.message | -4 |
| T2.messageAff | -2 |
| T2.stressed | -2 |
| T2.grapevine | -4 |
| T2.promiseKept | 2 |
| T2.promiseBroken | -6 |
| T2.stingFlight | 0.012 |
| T2.stingDecay | 0.15 |
| T2.stingBroken | 1 |
| T2.stingMessage | 0.6 |
| T2.stingMessageAff | 0.25 |
| T2.stingGrapevine | 0.6 |
| T2.stingResign | 0.5 |
| T2.stingMax | 1.6 |
| T2.explainRelief | 0.0015 |
| T3.noise | 14 |
| T3.fitE | 0.05 |
| T3.fitV | 0.1 |
| T3.misfitFlight | 0.002 |
| T3.hint.one | 0.45 |
| T3.hint.coffee | 0.3 |
| T3.hint.coach | 0.25 |
| T3.hint.walk | 0.1 |
| T3.hint.meet | 0.25 |
| T4.decay | 0.1 |
| T4.start | 30 |
| T4.recog | 25 |
| T4.learn | 15 |
| T4.promo | 40 |
| T4.lead | 20 |
| T4.complaint | 0.5 |
| T4.growLow | 25 |
| T4.growChance | 0.035 |
| T4.fix | 45 |
| T4.fixDecay | 0.1 |
| T4.morale | 60 |


# v0.13.1: Cho's review of the preview (12 Dec 2026)

Comments sent 08:33, 09:02 and 09:07 ("confirm, build"). Same branch (build9-people-engine), same preview. Not merged.

| Item | State | Note |
|---|---|---|
| Skill gauge drawn as wide bars | fixed | Build 8's dashboard grid class (.s4) clashed with the gauge's level-4 class. The grid is now .g4t. |
| "no weekly need" over the border on a phone | fixed | The note wraps inside its column; the add button stays on the row. |
| Calendar cells | fixed | One fixed size on the whole calendar (72 px desktop, 86 px phone). A long title shrinks, then is cut. |
| Org chart resets after a move | fixed | A move, an assignment, a hire or a new seat keeps position and zoom. Fit only on first open, the fit button, or a window resize before the player has zoomed. |
| New position window | done | Jobs in sections (CEO Office, Sales, Delivery, Finance, HR & Admin, IT); "Reports to" follows the job to its head; head jobs listed first. |
| CEO Office, IT | done | Groups of their own on the chart and the floor. Secretary to the CEO: CEO Office. IT Specialist and IT Manager: IT. Admin & IT Officer stays HR & Admin. Thai: สำนักงานประธานบริหาร, ฝ่ายไอที, ผู้จัดการฝ่ายไอที (Cho, 12 Dec). |
| A second head | done | Any head job can be opened where a head already is: reports to the CEO, stays in the department. Costs in ORG.* below. |
| Office floor | done | Fixed floor per office: 6x4, 8x5, 10x6 desk places, with the CEO's room and a meeting area. Spare places hold a cabinet. Over capacity the cabinets go and the rows close up. Walls never move. |
| Desk limit, crowding | done | Seats can be opened up to a quarter over capacity (30, 47, 75). Each person over: 15 points on the unmet need for space for the first two, 25 after. The older morale and task cost counts up to 6 over. |
| 1:1 window | done | Order: How often, Talk about, A recent event, Their team, About the person. Agree a target is a line with a switch (Steady, Stretch, Extreme). A figure from the dashboard is a line: list on desktop, drop-down on phone. |
| Promises | done | A tick box on the row it is about (a problem, their ask, their workload, pay or skills, the team's workload, an open seat), each with its own kept rule. The separate promise list is gone. |
| 1:1 from the calendar | done | A double click or double tap opens the editing window, with Move, Copy and Remove. |
| Office details | done | No chairs (stools stay), no door leaf (frame stays), a name under the mouse on a desktop, a three-position speed switch on a desktop, people move at the game speed. |

Rulings (v0.13.1)
- Ruling: IT has no weekly team direction. I had told Cho it would (gap check, point 5). Why: a direction needs three new options with their own effects in five rule functions and the direction screen: new game content, not a fix. What IT does get: its own group, its own manager, the manager as default for IT seats, and the IT Manager reporting for IT in the management meeting. Cost if wrong: one more build item.
- Ruling: CEO Office and IT are groups, not teams in the team-level rules (team events, alignment drift from the head, requests from heads). The four original departments and the branch stay the only teams there. Cost if wrong: IT people get person-level rules only.
- Ruling: the CEO Office has its own group id (co). The CEO's own record stays where it was (exec), so none of the CEO's own numbers change.
- Ruling: the sizes of the second-head costs (ORG.*) are starting values checked by rule tests only. No bot opens a second head, so they were not tuned with bots as I said they would be. Cost if wrong: the cost is too soft or too hard until someone plays it.
- Ruling: a promotion review can no longer be promised from the 1:1 window (it was not in the agreed table). The rule for it stays for 1:1s saved by the first preview.
- Ruling: the desk limit counts seats, filled or open; the crowding cost counts people, as before.
- Ruling: a floor beyond its limit (only possible in a save from before this build) closes up columns too; a seat beyond even that gets no desk.

Measured: crowding (sensible bot, 20 seeds, 1-year game, the office held at N people over capacity all year)
| Over capacity | Unmet need for space | Morale | Complaints about the workplace | Tasks landed | Survived |
|---|---|---|---|---|---|
| 0 | 27 | 71.8 | 3.0 | 2,733 | 20 of 20 |
| 2 | 50 | 69.2 | 21.9 | 2,670 | 20 of 20 |
| 4 | 91 | 62.9 | 31.2 | 2,486 | 17 of 20 |
| 6 | 100 | 59.4 | 26.1 | 2,183 | 14 of 20 |
Resignations did not rise with crowding (3.6, 3.9, 3.2, 3.0 a game).

Frames a second with 73 people on the large floor, drawn on the CPU of the test machine (no graphics card): 8.5 to 9.5 in a full desktop window, 15 to 18.5 at phone size. Build 8 measured about 8 and 30 to 39 with 13 people. Not measured on a real phone.

Bot results after v0.13.1 (20 seeds, 1-year Revenue game)
| Bot | Survived | Avg end week | Resignations (20 games) | Effort at end | Tasks landed | Complaints | Fair-rules trust | Objective |
| promise keeper | 20 of 20 | 52 | 81 | 1.100 | 2741 | 539 | 69.2 | 89.3% |
| promise breaker | 20 of 20 | 52 | 103 | 1.024 | 2732 | 599 | 63.7 | 84.4% |
| comfort rooms bought | 18 of 20 | 49 | 80 | 1.072 | 2579 | 484 | 62.6 | 87.5% |
| no comfort rooms | 20 of 20 | 52 | 75 | 1.069 | 2767 | 553 | 63.3 | 90.2% |
| explains bad news | 20 of 20 | 52 | 68 | 1.080 | 2744 | 605 | 72.6 | 88.2% |
| message only | 19 of 20 | 51 | 125 | 1.066 | 2674 | 557 | 62.2 | 86.4% |
| by the book | 20 of 20 | 52 | 66 | 1.073 | 2749 | 583 | 65.3 | 87.9% |
| case by case, reasons given | 20 of 20 | 52 | 67 | 1.072 | 2720 | 583 | 65.6 | 84.3% |
| case by case, no reasons | 20 of 20 | 52 | 73 | 1.061 | 2722 | 588 | 56.1 | 87.2% |
| does nothing | 0 of 20 | 14 | 48 | 0.913 | 517 | 111 | 32.9 | 48.3% |
| hands-on | 20 of 20 | 52 | 62 | 1.091 | 2770 | 540 | 69.0 | 93.1% |
| delegating | 20 of 20 | 52 | 56 | 1.071 | 2734 | 564 | 63.7 | 89.9% |
Older bots, 30 seeds: nothing 0, autopilot 6, casual 23, sensible 30, builder 30 (unchanged from v0.13).

Tests (final pass, 12 Dec): offline md5 unchanged; ACTIONS OK; THEORY OK 424 checks (new blocks: org, promise); API OK 105; ONLINE ERRORS 0; Build 8 suite 229 of 229; Build 9 screens 182 of 182, twice (desktop and phone, with the office floor checks and pictures of every floor full and over capacity).
Test expectations changed: test/build9.py 1:1 checks rewritten for the new window; test/theory.js names the top target Extreme; the Build 8 dashboard grid class is g4t.

## v0.13.2: a packed office also makes people leave (12 Dec 2026, Cho's point 16: "yes", "a small rise from 4 over")

Rule: from the fourth person over an office's capacity, everyone working there has an extra weekly chance of leaving: 0.006 for the fourth person over, and 0.006 more for each person after that (5 over = 0.012, 6 over = 0.018). 0 to 3 over: no change to leaving at all. Weights `E.W13.T4.crowdLeaveFrom = 4`, `crowdLeave = .006`; function `E.crowdLeave13(over)`; added to the weekly chance of leaving in `src/engine-theory.js`.
Ruling: the first value tried (0.003) moved resignations from 3.6 to 3.9 at 4 over, which a player would not notice against the normal spread; 0.006 gives a visible but small step at 4 and a clear one at 6. Cost if wrong: one number to change.

Measured (sensible bot, 20 seeds, 1-year game, crowding forced to the number in the first column all year):
| Over capacity | Resignations a game, before | Resignations a game, now | Survived, before | Survived, now | Tasks landed, now |
| 0 | 3.6 | 3.6 | 20 of 20 | 20 of 20 | 2,733 |
| 2 | 3.9 | 3.9 | 20 of 20 | 20 of 20 | 2,670 |
| 4 | 3.2 | 4.5 | 17 of 20 | 16 of 20 | 2,429 |
| 6 | 3.0 | 6.0 | 14 of 20 | 10 of 20 | 1,891 |
Side effect: a company held at 6 over all year now survives 10 of 20 games (14 before), because the people who leave also take their work with them.

Tests on the final code (12 Dec): offline md5 unchanged; ACTIONS OK; older bots nothing 0, autopilot 6, casual 23, sensible 30, builder 30 of 30 (unchanged); FLOOR OK 146 of 146 and 10 of 10; THEORY OK 426 checks (2 new in the org block); API OK 105; ONLINE ERRORS 0; Build 9 screens 182 of 182 (once). The Build 8 office suite was not run again: the change touches rules only, no screen.

## v0.13.3: departments stand apart with their names on the floor; the speed switch (12 Dec 2026, Cho's two comments of 12:20)

Branch `v0133-department-labels`, cut from main after the v0.13 merge. Not merged.

1. Speed switch (desktop): 1x, 2x and 4x sat 10 px left of the middle of their part. Cause: `style.css` left-aligns every button and the switch never said otherwise. Fix: `.spdsw button { text-align: center }` in `office.css`. New check measures the offset of each label and of the knob (was -10.07 px, now within 1 px).
2. Office floor, as built (not over capacity), `src/office-scene.js`:
   - The seats still fill column by column, department after department. After each department the plan now leaves the rest of the column (the next department starts a new column), or one place, or nothing: `spread()` takes the most the free places allow (a name counts 2, a new column 1.5, a one-place gap 1), so the gaps close one by one as the office fills.
   - With whole columns to spare, the first stays empty in front of the last column (CEO Office and cabinets), the others go between the departments from the left.
   - Each department's floor is one coloured mat with a channel of plain floor (0.4 m between columns) where it meets another department.
   - The name is painted flat on the floor in the department's colour, where desks, people and cabinets do not hide it from the front right (`band()`): a free place after the department's desks, or the strip along the front edge of the floor below the columns it reaches the end of. Letters are 0.5 m at full size; two words go on two lines when that comes out bigger. A department with less than 0.3 m of clear floor has no name.
   - Over capacity (the rows closed up): the old fill, no gaps, no names.
   - three.js bundle: `CanvasTexture` added to `office-three.entry.js`.
Rulings (mine, no question asked):
   - "Separate" read as: the departments are apart while there is room, not only labelled. Cost if wrong: the plan goes back to one block with names on it.
   - Names are painted on the floor, not floating tags, because "too packed to see the label" describes something in the room. Cost: on a phone at full view the letters are about 6 px, readable only after zooming in.
   - At exactly full capacity the departments that reach the front edge keep their name there (3 of 6 in the small test office); the others have none.
   - No change to the rules of the game, to the cabinets or to the over-capacity picture.
Tests (12 Dec, final code): offline md5 unchanged; ACTIONS OK; wording check OK; API OK 105; ONLINE ERRORS 0; Build 8 suite 229 of 229; Build 9 suite 202 of 202, twice (20 new checks: the switch, names at the start on both sizes, paint in the department's colour, the plan with room / full / one free place / too many seats, a bigger office with the same people, names at full, none over capacity). Engine files untouched, so the bot tables were not run again.
Not checked: the names in the game's own display font (the test machine cannot load web fonts, it draws them in the system font); a real phone.
