# People Ops v0.5 build spec (confirmed by Cho 2026-11-30, one release)

Source: element audit (97 numbered elements) + Cho's comments + N1-N11 + G1-G4, all confirmed.
Build: `node build.js` -> dist/people-ops-v0.5.html. Save key `people-ops-v05`, state v:5.
Tests: `node test/actions.js`, `node test/headless.js 30`, `python3 test/browser.py all`.
Rules of the house: no em dashes, less text more icons, one icon per thing (same icon everywhere, never reused), phones have no hover so icons get a small label.

## Element verdicts (final)
Top bar / menu
- 1 tagline CUT. 2 week counter keep. 3 day chips CUT from top bar (N1). 4 cash keep + weeks of runway.
- 5 speed: one small toggle cycling 1x/2x/4x. 6 auto-run, run: icon buttons, text on hover (phone: small label).
- 7 bell: opens N2 panel. 8 menu items keep. 9 Directory leaves menu (List view in Org). 10 Results stays.
- 11 menu always collapsed, icons only, collapse button gone; desktop hover text, phone small label under icon.
Dashboard
- 12 objective card keep, icon different from Focus; scorecard (86) merges into it.
- 13/14 top KPI row gone: Cash+Profit -> Money, Morale -> People, Tasks landed -> Operations.
- 15 focus choices = tiles left (11: cash, revenue/profit, costs, morale, vacancies, cohesion, alignment, productivity, clients, compliance, objective).
- 16 problems card gone (Problem view N2). 17 CUT revenue, new deals, signed work waiting, delivery capacity tiles.
- 18 one Costs tile. 19/22 one tile people+desks+vacancies; workload tile cut. 20 stress keep. 21 cohesion AND alignment tiles keep (G2).
- 23 client satisfaction, compliance keep. 24/25 market strip under Operations: 3 icons (demand, market pay, uncertainty) with trend arrow, number on hover; market pay gap also raises a warning.
- 26 flow card keep. 27 needs-attention = Warning view. 28 read-only own work card CUT (N3). 29 teams table keep. 30 log preview gone (N2).
Calendar
- 31, 32 keep. 33 stress keep + N4. 34 pills + legend stay as icons. 35, 36 keep. 37 standing week = own work only.
- 38 own work rows show effect before adding (N3). 39 keep. 40 people backlog only items needing a block.
- 41 problems card gone. 42 bumped -> log line. 43 repeating 1:1s keep.
Booking
- 44 1:1/floor/town hall keep + N5. 45 coffee chat keep + N5. 46 coach/recognise/perf review/promotion review + N6.
- 47 interview out of booking list. 48 learning: four actions -> two (Learn, Embed) + N11. 49 relax, visit branch keep.
Org Explorer
- 50, 51 keep. 52 mood merged into heat map. 53 relationships view defaults to selected person. 54 empty side pane cut.
- 55 team frame shows teamwork multiplier, two numbers on hover. 56 profile = drawer, one scroll, slide tab to open/close.
- 57 one-line note only when it says something. 58-61 keep (skills collapsed). 62 relationships list keeps + depth of tie.
- 63 tenure + hired date keep; "busy n of 20 blocks" cut. 64 pay block: gap + exit cost first.
- 65 vacant seat buttons -> Recruitment only. 66 add position: one place. 67 keep.
- 68/69 Directory = views inside Org: Chart | List switch; in List: People | Positions (G3).
Recruitment
- 70-72 keep. 73 "See on the chart" stays (highlight + centre seat); interview pill + info button (N9). 74 keep.
- 75 all skills shown; required ones highlighted; red border when a required one is too low. 76 reject + N8.
- visuals: icon actions under each position; asking pay vs market as a bar with a market mark; vacancies count = red bubble.
Company Hub
- 77 keep all 10 policies, four get dial (N7). 78 benefits less text, show what each changed. 79 practices sorted by bottleneck, less text.
- 80 office sizes as three isometric drawings. 81 systems less text. 82 branch more icons + N10. 83 branch policies = exceptions only.
Results / windows
- 84 months table keep. 85 four charts -> two. 86 scorecard -> objective card. 87 one log. 88 eight filters -> four views (N2).
- 89 tutorial/objective choice/new game/game over: less text, more icons. 90 week results -> end of week-run view (N1). 91 keep.
- 92 1:1 books on one screen with defaults; skip-level choice only for non-direct reports. 93 payroll dialog thin, one decision.
- 94 "who puts this right" + "assign diagnosis" = one dialog. 95 keep. 96 info windows + mandatory block window cut (tooltips/popovers). 97 keep.

## New rules
- N1 Week-run view: Run jumps to Calendar; progress bar over grid; current day highlighted; panel beside grid (bottom third on phone) adds each day's lines as icons; special events marked on day+slot; stops only for urgent events; Friday ends with headline + what changed + Continue; stay on Calendar.
- N2 Bell + log: one list, four icon views: Warning (alerts, payroll due, manager requests, items needing a block), Problem, People, Activity. Bell opens it anywhere; red count = open Warnings + Problems. Dashboard shows Warning view. Results holds full history.
- N3 Own work past need (need: strategy 2, clients 2, bank 1, mgmt 1). need+1 = buff; need+2 or more = buff plus risk.
  strategy: alignment rises faster / direction keeps changing, uncertainty up.
  clients: chance of one extra deal / account managers feel bypassed, Sales morale down.
  bank: credit line up / bank asks questions, audit risk.
  mgmt: hand-offs fail less / managers lose working hours, load up.
- N4 Stress cuts blocks (green <58, yellow 58-74, red 75+; counted where each day ends): 2 days running yellow -> 1 fewer next week; any day red -> 2 fewer; 2 days running red -> 3 fewer; worst only. Calendar shows "18 of 20 usable"; player chooses empty slots. Policy blocks never lost.
- N5 Skip-level choices (1:1 and coffee chat, non-direct reports): alone (1 block, manager may be upset, full info) / tell manager first (2 blocks, extra one before the session, no upset, full) / bring manager (1 block, no upset, far less learned) / send manager (0 blocks, no upset, only what the manager reports).
- N6 Orders: coach, recognise, performance review, promotion review: "Do it myself" or "Manager does it" (no block, manager's skill, adds to manager load, one order per manager a week). Manager requests get "Verify first": manager returns in 2 weeks with the record. Same person may be raised again after 6 weeks.
- N7 Policy dial: conduct, handover, overtime, approvals: Off / Loose / Tight. Conduct Loose: a little less harmful gossip; Tight: far fewer blow-ups, morale dips. Handover Loose: hand-offs fail a little less; Tight: fail much less, each takes longer.
- N8 Reject: 3 rejections a week per opening free; each one past that adds stress to the HR team.
- N9 Interview: accuracy = practice level (55/90/95%) + the player's own skill; info button shows the sum (G4).
- N10 Branch cities differ: own cost, market size, one perk, one drawback (draft values sent to Cho, invented game values).
- N11 Learning from own people: 4 -> 6 blocks, free; fix "Slowest" label on online course.

## Readings
- G1 desktop icons + hover text; phone small label under icon (menu and run buttons).
- G2 Alignment keeps its tile. G3 Chart|List, List has People|Positions, no positions chart. G4 interview skill = player's.

## Progress log (update as stages land)
- [x] spec + backup + version bump (engine v:5; UI save key still to change)
- [x] rules N3-N11 + tests (src/engine-v5.js, tools/p1_rules.py; actions.js section 11d; headless level with v0.4)
- [x] shell N1 N2 (src/ui-v5.js: shell, bell, run panel, dashboard, calendar page, results, tutorial; tools/p3_shell.py, p4_fix.py; look: python3 tools/shot.py desk|phone a)
- [x] dashboard + calendar page (booking flow changes still to do with org stage)
- [x] org + booking + recruitment (tools/p5_booking.py, p6_org.py, p7_recruit.py; walks b c e)
- [x] hub + results + windows (tools/p8_hub.py; payroll + who dialogs appended to ui-v5.js; branch policies now exceptions-only in engine)
- [x] tests + publish (test/browser.py rewritten for v0.5, old one kept as test/browser-v04.py; actions + headless + browser all green twice; backup src-v05/)

## Delivered
- Published 2026-11-30 as a NEW private artifact "People Ops v0.5": slug 469dfc18-1c31-4181-b409-0c3afb83ee0f, version 1796015674-f5ed. v0.2, v0.3 (public) and v0.4 (private) left untouched.
- Balance, 120 simulated years per style, v0.4 vs v0.5: autopilot 76 vs 72, casual 117 vs 117, sensible 120 vs 120. Bots do not use the new v0.5 features.
- Open with Cho: confirm branch city values; which link to share; play-test feedback on stress cutting blocks.

## v0.5.1 notes from Cho (2026-11-30 13:46, "Build")
1. Desktop org chart cut off at the bottom by an invisible border (seen at about 946x543).
2. Zoom the chart with mouse wheel and pinch.
3. Org layer buttons on ONE line; phone: icon on top, text below, smaller text.
4. Desktop: Money, People, Operations cards the same overall size; more metrics allowed.
5. Market metrics: own card line below the three; everything outside the player's control sits there; can be a focus and a topic.
6. Calendar keeps the spot you were looking at through booking (desktop + phone), e.g. Thu 13:00 stays in view.
7. Interviewed candidates need an obvious sign (not just the "Again" button).
8. Org layout: people who report to the same manager and have no team stack, with lines to the manager (saves space after a move).
9. Show all / Hide all: icon only.
10. Phone drawer follows the finger: drag anywhere, down closes, up opens all the way, tap handle closes.
11. Week complete: per-day report pops up as its own window, desktop and phone.
12. Bold people names, skills, traits, key elements.
13. Event result card text placement wrong on phone (capture: narrow left column wraps word by word).
14. Learning from own people: 8 blocks. Online and onsite unchanged.
15. Managers can suggest another position for their team when workload is super high (or not). Right: load off, stress down, output up. Wrong time: other teams upset for reasons of their own.
Build: dist/people-ops-v0.5.1.html, same save key, republish into the v0.5 artifact (slug 469dfc18-1c31-4181-b409-0c3afb83ee0f).

## v0.5.1 delivered (2026-11-30)
- Republished into the v0.5 artifact (same link): slug 469dfc18-1c31-4181-b409-0c3afb83ee0f, version 1796024144-525b (was 1796015674-f5ed), title now "People Ops v0.5.1". Same save key (people-ops-v05), old saves load.
- Source backup: src-v051/. Build: node build.js -> dist/people-ops-v0.5.1.html (about 700 KB).
- Patches: tools/p9_rules.py (rules), p10_core.py (scroll, bold, result card, seat request card, week window), p11_org.py (chart), p12_screens.py (dashboard, report window, recruitment, topics, styles). Looks: tools/walk_g..m.py.
- Tests: test/actions.js section 11e (rules), test/browser.py (v0.5.1 checks on desk and phone). Green twice in a row plus SEED=4242.

### What each note became
1. Chart cut off: zoom now stays under the pointer or the middle, a chart that fits is centred and whole, soft edge where it goes on, refit on resize. Phone canvas fills the rest of the screen (no fixed height).
2. Wheel and two-finger zoom (25% to 160%).
3. Bar is one line. Phone: icon over 10px label (Lines, Relations, Workload). Layer note and Show/Hide sit on the chart.
4. Money, People, Operations: one wide tile + four, same size.
5. Market card on its own line: Demand, Client prices, Market pay, Uncertainty. Each is a focus and a 1:1 topic (D.MARKET_KEYS). Only people who sell can say where demand is heading.
6. Redraw keeps scroll both ways (render), calendar wrap and grid have scroll keys.
7. Interviewed banner on the candidate card.
8. Layout: two or more reports without a team stack in a block (four to a column); teams stand beside it.
9. Show all / Hide all: eye icons.
10. Phone sheet follows the finger on its handle; stays where left; high = full; low = closed; tap toggles.
11. Week ends in a window: headline, Monday to Friday, end of week. Reopen from the Calendar (document icon).
12. rich(): bold people, seats, skills, practices, traits, teams, quoted task names, amounts in log, report, alerts, insights, decisions, event text, odds.
13. Result card: class clash with .part fixed (o-win, o-part, o-lose, o-skip).
14. Learning from own people: 8 blocks.
15. Seat request: E.teamLoad, E.headcountWeek, E.addRelief, E.reliefCalc, E.sorePoints, E.headcountRecord, wrapped E.decide. Stretched = half the team heavy (over 102%) or anyone overloaded (over 115%), no vacancy, two weeks running: 40% a week. Not stretched: 1.2% a week for Big Ego, Office Politician, Go-getter managers, 0.2% for others. One open request at a time, 12 weeks between requests per manager.
   Approve when stretched: team morale +1.5, stress -2, seat opens; once filled it carries the core half of the role and takes hours over 38 a week off teammates.
   Approve when not: each other team with a reason of its own (own seat open 2+ weeks, heavier load, pay 5%+ under market) loses morale 2 (Envious 3.5), its head loses 3 trust, alignment -1.5.
   Decline when stretched: manager trust -4 (Big Ego -7), team morale -1.5, stress +2. Decline when not: trust -2 (Big Ego -5).

### Balance, 120 simulated years per style, rule off vs on
- autopilot 72 vs 69 survive; casual (approves everything) 117 vs 110, year-end cash 3.19M vs 2.02M; sensible (approves only a stretched team) 120 vs 120, cash 6.54M vs 6.12M.
- Controlled, team made 12% heavier, 24 weeks, 30 seeds, approved and filled vs declined: Accountant team stress 42.9 vs 51.2, cash -0.55M; Consultant stress 52.8 vs 55.4, revenue +68k a week, cash +1.28M; Account Executive stress 46.9 vs 55.3, cash -0.48M (delivery was the limit, so more selling did not turn into revenue).

### Assumptions taken without asking (no questions after "build")
- "Communication" in note 5 = focus and 1:1 topic. No new town hall rule.
- Client prices added to the Market card because it is the fourth figure the rules move without the player.
- Bold also covers seat titles and amounts ("key related element").
- A requested seat has no work while empty, so approving it never makes tasks fail.
- Phone list hides the load and pay chips that overflowed (they are in the profile).


## v0.6 notes from Cho (2026-12-01), not built yet
1. Big event: "+ Prepare block" adds to the calendar but the counter stays "0 of 2".
   Root cause (checked): the counter shows it.prep, which only goes up when the prep block is played (engine-week.js case 'prep'), not when it is booked. The cap uses the same number, so a third or fourth prep block can be booked and is wasted.
   Fix: count booked plus played blocks for the label and the cap.
2. Ctrl+C on a selected booked block starts the paste (place) mode; Esc cancels. Keep the Copy button for phones.
3. Own work over its need: more blocks = higher chance of a bigger reward and higher risk. The CEO's level in the linked skill moves the odds (Strategy: Strategic Thinking, Key clients: Client Care, Bank: Financial Acumen, Management meeting: Leadership). Today: +1 block = sure buff (clients 35% + 3% per level), +2 = fixed 30% risk, skill used only for clients.
4. More kinds of event. Today the unprompted people events a player meets in a year (20 bot years, sensible play): talked down ~8, open conflict ~8, pay talk ~14. Big events (audits, deals, visits) are rare.
5. Every booking can repeat: daily, weekly, every 2 weeks. Today only 1:1s repeat (weekly or 2 weeks).
6. Each person 2 to 3 traits, any mix of good and bad.
   Checked: everyone already has 2 (78%) or 3 (22%). Gaps: traits stay hidden until learned, and the mix: only 7% hold both a good and a bad trait, because traits come from personality scores and like clusters with like. 8 starting staff have hand-written traits.
7. Payroll: if you booked the line-by-line check, payroll is approved at the end of that week.
8. Clients and pipelines: number of clients, clear sales and delivery pipelines, capacity per person and team. A weekly direction per team (new clients, delivery, ...), delegated to the team head; you see what they chose and how it went; you can step in, at the risk of upsetting them.
9. Decision journal: what the player did, in detail, no score. Time to interview a candidate, what they focused on, how long each decision took, what kind of decision.
10. Big events: do not show an exact success rate when you send or bring someone.
    Today: the event window shows "62% to 71%" and +/- % per person (U.oddsHtml); the prepare block says "+6% odds".
11. More big events that need action, several in one week possible; some can be postponed.
    Measured (30 bot years): 14.4 scheduled big events a year (0.28 a week), never two in one week (rule: one roll a week at 50% from week 2, with cooldowns), plus about 7 urgent mid-week ones.
12. Calendar presets, e.g. "1:1 with all your team" books a 1:1 with every direct report, with settings for topic and repeat.
13. Coffee chat up to 8 people (today 2 to 4). Manager options in the setup: inform (1 block before the chat) or bring them in. Inform is greyed out when the chat is early in the week or there is no free block before it. A manager not informed is unhappy; bringing them avoids that but you learn less.
    Today: the four choices (go alone, tell first, bring, send) already exist for coffee chats and skip-level 1:1s; "tell first" asks you to place the heads-up after booking and refuses a slot that is not before. Missing: 8 people, and greying out in advance.
14. 1:1 focus "develop yourself": they may or may not take it up; it raises the chance they ask for training for themselves or their team. People with related traits ask on their own too.
    Today: no one asks for training; individual skills grow by coaching, work and company practices.

### Decisions on the v0.6 notes (Cho, 2026-12-01 22:50)
- Clients: about 12 named accounts (name, monthly value, satisfaction, account owner).
- Decision journal: game time and real time, plus a CSV download.
- People events: the 10 drafted (job offer from a competitor, credit taken, family emergency, breakdown, client praise, LINE pay leak, hidden mistake, side job, complaint about a manager's tone, merit-making day or team dinner).
- Big events: about 30 scheduled a year, 2 or more in about 1 week in 4; postpone for site visit, panel, bank review, deal closing; not for RFP, labour inspection, revenue audit.
- All readings in the two replies accepted as written (odds as words and arrows, 3 presets, coffee chat 8 with less learned per person, "Develop yourself" 1:1 topic and training requests).
