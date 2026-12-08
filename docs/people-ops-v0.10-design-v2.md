# People Ops v0.10 design, v2

Status: DRAFT for Cho's approval. Nothing is built. Date: 4 Dec 2026.
Changed from v1: a second device is always refused (section 5), every new screen works on a phone (G7, section 4.5), login by code and name confirmed.
Mockups: https://claude.ai/artifact/EquHQmQVPsX7r9yiP598nR (round 3, checked at phone width). Numbers on the boards are illustrative.
Base: People Ops v0.9 (`/home/claude/peopleops`, published, stays live and untouched).

## 1. Why

1. The v0.9 report reads as "hiring and firefighting" whatever the player does. The decision map counts clicks only. Calendar blocks (1:1, coaching, walks, own work) never count. Bot check, 30 games each: a bot that coaches twice as much gets almost the same map.
2. The report is too much text, and the decision list mixes exploring with deciding, so it cannot be read as data.
3. Cho needs to run playtests: testers log in, he sees who played and how far, and opens their report.
4. Cho left 16 comments on v0.9.

## 2. Goals, non-goals, anti-goals

| | |
|---|---|
| Goals | G1 Report shows where attention went, by subject, time included, and who dealt with each item. G2 Less text: gauge plus key numbers. G3 Decision list reads as data: one row per decision, subject icons inside the text, who did it, "Looked at" kept apart. G4 Login and admin for playtests, HTML only, built so online storage can be switched on later. G5 The 16 comment fixes. G6 Icons and names from `claude/people-ops-icons-prompt-v1.md`. G7 Every new screen works on a phone. |
| Non-goals | Vercel deploy (waits for Cho's go). Real security. Thai language. CSV export. Rebalancing the 1-year game. Any mechanic not listed in section 6. |
| Anti-goals | A number in the report that is an opinion or a guess: raw counts only. A tester seeing hidden numbers or Results before the run ends. Touching the v0.9 artifact or its save. Client or real personal data in the build: dummy data only. |

## 3. Approaches considered

| Topic | Options | Picked | Why |
|---|---|---|---|
| Report | A attention board by subject. B heat grid by lens. C week by week. | A, with C inside it (Cho, 4 Dec) | A is the only one that counts time. C adds the trend. B dropped. |
| Tester storage | HTML only. Claude shared storage. Vercel. | HTML only first, storage behind a switch (Cho, 4 Dec) | Shared storage needs testers to hold a Claude account. Vercel when testers use their own devices. |

## 4. Report

### 4.1 Page order (screen and PDF)

1 How to read this report. 2 What happened. 3 Where your attention went. 4 Week by week. 5 Six lenses. 6 Most impactful decisions. 7 Hands-off weeks. 8 Appendix: every item by subject.

### 4.2 The record behind it

One **item** = anything that needed dealing with: it came up from the game (problem, warning, request, incident, interruption, contract end, resignation, payroll, candidates waiting) or the player started it. Each item stores: subject, week and day, who dealt with it, cash moved, people touched, checked first (big calls), blocks tied to it.

**Who dealt with it** (four buckets, one per item):

| Bucket | Rule, from the record |
|---|---|
| You did it yourself | You made the call and nobody else was named to do the work (hire, turn down, raise, let go, payroll, policy, seat and structure changes, "no" to a request), or one of your own blocks went on it (fix, diagnose, coach, review, pay talk, interview). Blocks are shown beside it. |
| You gave it to someone | The decision names a person or head who then does it: gave a problem, a diagnosis or a warning, gave an order, asked for cover, moved tasks, or said "yes" to a manager's or training request. |
| Heads did it without you | A head dealt with it before it reached you (`S.hd8`: delegation week, a head looking into a warning). "Sat on it" is shown as such. |
| Nobody yet | No outcome at the end, or a warning that ran out with no response. |

**Subjects** (eight, one per item and per block). My call, correct any row:

| Subject | Decisions | Your blocks |
|---|---|---|
| Problems and warnings | give a problem, give a diagnosis, give a warning to a head, every warning and incident whatever the team | fix, diagnose |
| Hiring and seats | hire, turn down, ask for candidates, open or close a seat, move someone to a seat, let someone go | interview, probation review |
| Pay and contracts | raise, payroll, benefit, contract, pay request | pay talk, payroll check |
| Growing people | training request, promotion and recognition requests | coach, review, promotion review, recognition |
| Relationships and care | people case, retention, 1:1 request | 1:1, coffee, walk, mediate, grievance, retention talk |
| Team set-up | move tasks, cover, who reports to whom, a head's direction, orders | time with a team, heads meeting |
| Company and policy | policy, system, office, branch, objective | town hall, union, branch visit, roll-out |
| Clients and strategy | client and market events | own work (strategy, clients, bank, management, networking), event prep |

Rest, mandatory and continuation blocks count in the 240 but belong to no subject. Anything Auto does in the player's name is listed as "On Auto" and kept out of "You did it yourself".

**Decision or "Looked at"**:

| Kind | Rule |
|---|---|
| Decision | A click that changes the company. Commit actions (hire, raise, let go, payroll, answer a request, give to someone, buy) are logged at the click, as today. |
| Free-to-reverse choices | Focus, policy, benefit, a head's direction, objective, calendar presets: logged once per game day as the net change. Tries that end where they started become one "Looked at" line ("tried 3 options, changed nothing"). Focus ticks leave the decision list; they stay in the Relationships lens. |
| Looked at (new capture) | Opened a person's profile, a candidate card, a page or tab, a policy, or ticked a focus. Counted when open 3 seconds or more. The same thing on the same game day merges into one line with a count and total time. Linked to the nearest decision on the same person, team or subject in that week ("before hiring X"). Never counted as a decision. |
| Checked first (big calls) | As v0.9: a 1:1, coffee chat, walk or meeting report on the same people or team in the 4 weeks before. New: for a hire, an interview with that candidate counts. "Looked at" does not count as checked first. |

### 4.3 Lens card

Dial as in v0.9 (two ends, counts, what each end means), or the two bars for Relationships. Under it up to 3 key numbers: a number and 7 words or fewer. The v0.9 sentences and mini charts move behind a tap on the card. Key numbers come from facts `E.report9` already holds; where one is missing the builder takes the nearest existing fact and invents no metric. Arrows on key numbers carry no colour unless up or down is plainly good or bad.

### 4.4 Other parts

1. "Biggest swings" becomes "Most impactful decisions": top 5 by what the decision moved directly (cash, people), with week, cash, people, checked first, and where things stood two weeks later.
2. "How to read this report" is page 1: what the game records (decisions, your time, looked at, what came up), the six lenses (what it shows, what it counts, the two ends), three rules.
3. The decision map (dots) is removed. Its job passes to the attention board, the week-by-week chart and the item list.
4. Results stays hidden from the tester until the run is finished or the assessment clock ends. The early read (from week 5) opens from the admin page only, marked "Early read, week N", with PDF export.

### 4.5 Phone

Every new screen (report, item list, lens guide, login, admin, the changed dashboard and calendar parts) works at 390 px wide: nothing scrolls sideways, each table becomes a stack of cards with its labels, touch targets are 44 px or more. The week-by-week chart keeps 12 columns on a phone: cash shows as an arrow only, and a week is opened with a previous and next stepper, since a column is too narrow to tap. The subject switcher becomes one drop-down. The phone browser suite covers every new screen. The mockups show the phone layout of each board.

## 5. Login and admin

1. One HTML file. Routes: login, game, admin. Admin opens from a link on the login page behind a PIN that Cho sets on first open (kept on the device). No other security.
2. Testers: tester1 to tester9 are preset with codes 1234, 2345, 3456, 4567, 5678, 6789, 7890, 8901, 9012. The admin adds tester10 onward with any unused 4-digit code. Per tester the admin sets the modes allowed (12 weeks, 1 year, Assessment with minutes). Default: 12 weeks.
3. Login: 4-digit code, name, the mode they will play (they pick if more than one is allowed), "What we record and who sees it" under an expansion arrow, a tick box. Start stays off until code, name and tick are in.
4. Code already in use, same device: the device holds one record per code (name, mode, week, last active). A code with a record shows who started it and the week, with "I am [name]. Continue" or "Use another code". A different name is refused until the admin presses Reset.
4a. Second device, HTML only: it cannot be refused, because two devices share nothing. Nothing is overwritten either: each device keeps its own run. An import never replaces a result: a second file for the same code is kept beside the first, flagged "2 runs on this code", and the admin marks which one counts.
5. Online later (not built now, the rule is fixed now): the server holds the record and ties a code to the first device that uses it. A second device is always refused, whatever the name. If a tester has to change device, the admin presses "Unlock device": the run is kept and the next login with that code and name takes it over. Reset still wipes the run.
6. Storage switch: one `Store` interface (tester records, run states) with a local version now and a remote version later. Run states go in IndexedDB, one per code, under a new v0.10 key. v0.9 saves are neither read nor changed. Size: about 129 KB per finished 12-week run (measured earlier today, not re-measured).
7. Result file: the tester's finish screen has "Send my result", which downloads one file. The admin's "Import a result file" reads it. This is how a result crosses devices in HTML only.
8. Admin table: tester, code, name entered, mode, status, weeks, time played, last active. Actions: Open report or Early read, PDF, Reset (wipes that run after a confirm), Remove and Change modes (not started only), Unlock device (online only). Add tester.
9. The tester's own report and PDF stay where they are, at the end of the game.
10. Personal data: a name plus a play record. Consent wording on the login board is a draft. Before real candidates or going online, Thai counsel reviews it against the PDPA. ยังไม่ verify.

## 6. The 16 comment fixes

| # | Where | Behaviour |
|---|---|---|
| 8 | Dashboard, Skills | List by skill. Open a skill: person, team, level held ("?" if never seen), level needed, seat. Biggest gap first. |
| 9 | Dashboard, Compliance risk | "?" explains it from the engine's own numbers: compliance tasks landing push it down, failing push it up; above 60 inspections go badly; above 78 each week carries a 1 in 4 chance of a ฿120,000 penalty (game values). |
| 10 | Dashboard, work flow | Each bar shows its number and unit. One legend line: the bars share one scale, the longest is the largest of new deals, capacity and revenue. Waiting box: weeks of work waiting, full at 6. |
| 11 | Dashboard, Needs you | First card on the page. |
| 12 | Warnings | Six new triggers, same rules as today (symptom shown, cause hidden, five outcomes, at most one per 4 weeks each): a strong performer going quiet; pay queries after payroll went through unchecked; the same task failing on one seat two weeks running; hand-offs slipping between two teams; compliance drifting up; a seat open 4 weeks with no decision. Bot survival must not fall below today's (casual 25 of 30, sensible 30, builder 29). |
| 13 | Warning card | Team colour dot and team name, small, under the text. |
| 14 | Repeating blocks | When the Secretary arrives, existing repeats become Secretary rules once. One message says so. |
| 15 | Own work | New line "Networking and outreach" (events, networking, reaching out). No weekly need. 1 or 2 blocks: chance of a lead, stronger candidates next request. 3 or more: you are away too much, alignment slips. |
| 16 | Own-work effects | Green ▲ chip for a buff, red ▼ chip for a debuff, 4 words or fewer. Long text in the tip. |
| 17 | Org chart | Always draggable. Limit: the outermost box can reach the centre. A resize keeps the same column centred. |
| 18 | Org chart layers | Two: "Reporting and workload", "Relationships and mood". |
| 19 | Notice | A hire starts 1 week after the offer. A resignation gives 4 weeks (now 2). The forced resignation moves from week 8 to week 7, so the person leaves in week 11, inside the 12 weeks. Game rule, not a statement of Thai law. |
| 20 | Directory row | Fix the misaligned row. |
| 21 | Report | See 4.4 point 1. |
| 22 | Report | See 4.2, Decision or "Looked at". |
| 23 | Results | See 4.4 point 4. |

## 7. Icons and names

Follow `claude/people-ops-icons-prompt-v1.md`: shared icon set, Roster to Directory, Hiring to Recruitment, Company to Company Hub, the profile-drawer note fix. Where that prompt says "publish as v0.9.1 on the v0.9 save key", this build overrides: one release, "People Ops v0.10", new save key.

## 8. Build order and gate

1. Capture: subjects, who dealt with it, looked at, the decision rule. Rules tests for each.
2. Report screens and PDF.
3. Store, login, admin, result file.
4. The 16 fixes.
5. Icons and names.
6. Gate, green twice: rules tests, bots (floors and survival), browser on desk and phone with 0 errors. Then publish as a new private artifact with downloads on. v0.9 stays live.

Each item: rules test, browser check, progress line, backup. Estimate: 6 to 8 hours of working time, likely two sittings.

## 9. Left to the builder

Exact key numbers per lens (within 4.3). Wording of tips. Numbers for the networking line and the six triggers, set in the balance pass. How "Looked at" links to a decision when two fit (nearest in time). In the 1-year game the week strip and the week-by-week chart group by 4 weeks. What happens if the admin PIN is forgotten.

## 10. Assumptions for Cho to confirm or correct

1. Confirmed by Cho: login is one 4-digit code plus a name. The code is the tester: 1234 is tester1.
2. One person per code, several codes in play at once. A second device is always refused once results are online; in HTML only it cannot be refused and nothing is overwritten (section 5, points 4a and 5).
3. Early read: admin page only, with PDF.
4. Icons and names ride in this build (section 7).
5. Fix 15: networking has no weekly need.
6. Fix 18: the two layers as named.
7. Fix 19: forced resignation at week 7 (week 8 today), leaving in week 11.
8. Ticking a focus, opening a page or a profile is "Looked at", never a decision, and does not count as checked first.
9. Warnings and incidents sit under "Problems and warnings" whatever the team or client.
10. Consent draft: results kept until the test round ends.
