# People Ops v0.13 progress (Build 9: the hidden people engine and lead times)

Prompt: people-ops-build9-prompt-v5.md, sent by Cho 11 Dec 2026 19:57. Conflicts round answered 20:06 and 20:10 ("Now build, reduce the idle and test time during the build"). Branch: build9-people-engine. Not merged.

| Item | State | Note |
|---|---|---|
| Stage 0 Offline frozen, baselines | done | offline-v0.10/ is the offline game's own copy; `node build.js` builds from it, md5 b888158b8e873d517f3254f7f9d6933d unchanged. test/baseline.js wrote test/fixtures/v012-ref.json (20 seeds) and v012-save-week5.json before any rule changed. |
| Stage 1 Player seat hook (section 5) | done | 102 checks now read S.playerSeat through E.meId, E.me, E.isMe; 37 lines kept (top seat). List: docs/SEAT-HOOK-CHECKS.md. Proof: same state and same report as v0.12 on 20 of 20 seeds. Commit 8e44190. |
| Stage 2 Lead times (section 4) | todo | |
| Stage 3 Theory engine T1 to T4 (sections 1, 2) | todo | |
| Stage 4 Report facts, floor, screens (section 3) | todo | |
| Stage 5 Bots, balance, tests, docs | todo | |
| Stage 6 Gate, preview, report | todo | |
| Admin: Play a copy, New unsaved game | todo | Cho 11 Dec 20:06 |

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

Weights (final values)
(filled in at the end)
