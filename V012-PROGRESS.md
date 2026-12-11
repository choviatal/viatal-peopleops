# People Ops v0.12 progress (Build 8: the living office shell)

Prompt: "PEOPLE OPS BUILD 8 (v0.12): THE LIVING OFFICE SHELL", pasted by Cho 11 Dec 2026 16:56 with "Cut the test time in half". Conflicts round answered 17:27 and 17:41, design drafts approved, "Ok to all, build now" 17:51. Branch: build8-living-office. Merged to main on Cho's word ("just merge this", 11 Dec 2026 19:36); production deploys from main.

| Item | State | Note |
|---|---|---|
| Conflicts round | done | 23 points, all answered by Cho. The ones that changed the build are under "Cho's answers" below. |
| Design drafts | done | Canvas "People Ops Build 8: dashboard and report drafts" (8 boards). Boards 1 to 4 guide this build; boards 5 to 8 are the proposal for the later report build. |
| 1 The office is the background | done | src/office-scene.js. Isometric floor built from the game state: one desk per seat grouped by department, a vacant seat is a desk with no laptop, glass CEO office, huddle table with stools, one door. Head and teardrop torso only (the prompt's lathe formula, 29 points). Wheel and pinch zoom toward the pointer, drag pans, Fit button. three.js 0.187.0 (MIT) bundled into the game code, made only after sign-in. |
| 2 Pages pop up over the office | done | src/ui-shell12.js. Desktop: window about 85% of the viewport, office dimmed around it, 20 frames a second while a page is open. Phone (900 px or narrower, or touch-first): page full screen, no canvas and no loop while a page is open. Close by X, Esc or a click on the office; the menu and the top bar stay. A click on a person opens their profile, nothing else. |
| 3 Random office life | done | Own random generator seeded from the game seed (never S.rs). Desk work, visits inside and across departments weighted by shared tasks and good ties (state read only), walks to the huddle table and back, paths never cross a desk, a chair or the glass. Writes nothing. |
| 4 Run week view | done | The office replaces the calendar progress view. Week strip top centre (Mon to Fri, today in gold, thin bar) with Pause and speed beside it; everything else hides. Daily report docked at the right (bottom on a phone). Events open on their day. Week results open over the office, as before. |
| 5 Drag and drop calendar | done | src/ui-cal12.js. Palette at the left (1:1, Coach, Walk the floor, Own work, Learn, Relax, More with the full list, all draggable). Ghost block on the slot under the pointer, existing "no" state, two-slot actions show both slots and refuse a slot split by lunch. Drop opens the existing booking flow beside the slot with the time filled in; Cancel removes the ghost. Phone: tap, no drag. Three bars at the right: Business, People, Your development. |
| 6 Dashboard revamp | done | src/ui-dash12.js. Gold objective tile top left with Needs you beside it; Money, People, Operations each with four big numbers (2 by 2) and small boxes under them; Market as four small boxes; Focus, Runs without you, Team directions, work flow and Teams kept. Numbers count up in 0.7 s, bars grow in; none of it with reduced motion. |
| 7 Pitch mode | done | src/online-pitch.js, /admin/pitch, /api/admin/pitch. Button on the admin page opens a new tab: fixed seed 20261308, objective Grow the team, a bot really plays weeks 1 to 5 on load and buys Basic IT system in week 2, the prospect starts at week 6 with 4 heads in place and open items on the bell. No tutorial, no clock. Fully playable, nothing saved, "Pitch mode" tag on screen, on the report and on every PDF page. Exit returns to the admin page. |
| Report columns | done | src/report12.js. One column a week while 12 weeks or fewer are played, also in a 1-year game; 4-week columns after that. Online game only. The one report change in this build. |
| Offline v0.10 | unchanged | Not one shared file edited. dist/people-ops-v0.10.html md5 b888158b8e873d517f3254f7f9d6933d, the same as before the build. |
| Tests | done | New suite test/build8.py: 229 checks (136 desktop, 93 phone). test/api.js: 105 checks (9 new for pitch). Gate figures at the end. |
| Preview | built | Branch build8-living-office pushed 11 Dec 2026. Vercel preview READY: viatal-peopleops-git-build8-living-office-choviatals-projects.vercel.app. Build log: "migrate: done" (the database variable reaches previews). /api/admin/me and /api/admin/pitch answer 401 without a sign-in, not 503 (the admin variables reach previews). Whether the preview asks for a Vercel login: ยังไม่ verify, the project setting cannot be read from here. |
| Merge | done | Merged to main 11 Dec 2026 on Cho's instruction, before his hand test; he tests it together with the next build. Not verified by hand at merge time: frame rate on a real graphics card, pinch zoom on a real phone, the tester-side PDF download. Roll back, if needed: promote the previous production deployment (commit efcf29b) in Vercel. |

Cho's answers (conflicts round, 11 Dec)
- "Test time" is the automated checks during the build. Cut as agreed: offline walkthrough once (the checksum proves the frozen file), timed checks on a stepped clock, second pass only on the suites that changed.
- Business N and People N stay on the objective tile; "no score" covers the six lenses only.
- Decision map: already merged into the attention board in v0.10. Nothing to restore.
- Dashboard: objective top left, Needs you beside it. Each card: four big numbers in a 2 by 2 block and small boxes (not a line) in one row under them.
- Three bars: Business = own work. People = care, develop and organisation blocks. "Your development" = learn, train, relax. Events and fixed blocks show as a thin grey remainder.
- Pause and speed stay beside the week strip during the run.
- No meeting room and no pantry in this build: a huddle table with chairs; rooms appear when bought (Build 9).
- Pitch runs the 1-year game so it continues past week 12. Bot weeks read near zero for "minutes played" and "looked at". Pitch is served by the admin API, refused for a tester session, and never calls the play API; the v0.11 rule "the admin browser cannot play" is untouched.
- Office shows head office only; branch offices later. Top bar stays over the office with the menu.
- No graphics card in the build workspace: the cap is proven by counting frames; soft shadows switch off by themselves on a device that cannot hold 30 frames a second.

Rulings
- Ruling: Pause and speed on the week strip act on the press, not on the release. While a week runs the screen is redrawn every tick, and a button replaced between press and release never sees its click. Cost if wrong: none.
- Ruling: the close button stands beside the window, not inside it. Inside an animated box a fixed button is measured from the box and landed on top of the page. Cost if wrong: none.
- Ruling: phone palette is the six actions in one row, without More; the full list stays under Book your time. Seven 44 px buttons plus the close button do not fit 375 px. Cost if wrong: one line brings More back, on a second row.
- Ruling: Own work has no "who", so a drop opens "Own work: which?" beside the slot, then the existing flow. Relax snaps in on the drop. Cost if wrong: none.
- Ruling: a drop on a slot in the "no" state does nothing: no block, no dialog, no message. Cost if wrong: add one toast line.
- Ruling: the ghost block is gold with a dashed ink edge for every action; the block takes its own colour once booked. Cost if wrong: one CSS rule.
- Ruling: Needs you scrolls inside its card at 250 px on a desktop, so the objective row stays about a quarter of the page. Cost if wrong: one CSS value.
- Ruling: with reduced motion the office is drawn and stands still, numbers show at once, windows do not animate. Cost if wrong: none.
- Ruling: a device with no 3D drawing gets the game without the office (pages as windows over a plain background). The same switch (PO_OFFICE_OFF) lets the older online suite run without the office. Cost if wrong: none.
- Ruling: the pitch report PDF is named people-ops-pitch-report-week-N.pdf, N being the week the prospect is in, the same N as the "Early read, week N" heading. Cost if wrong: a file name.
- Ruling: the bot that plays weeks 1 to 5 is the test suite's "sensible" player, shipped inside the pitch code only (admin only). Testers never receive it. Cost if wrong: none.
- Ruling: the game shell holds no admin marker, so the v0.11 check "the game code holds no admin code" still passes unchanged. Cost if wrong: none.
- Ruling: the on/off and the 60-second checks compare the game state without the game's own clocks: time played (rt8), the assessment clock, and the real-time stamps of the journal (tk, at, jSeen.t). The office touches none of them. Cost if wrong: a clock-only side effect of the office would go unseen; none exists in the code.
- Ruling: More on the palette reuses the shared "more" glyph. Fit (the whole office) and Exit pitch mode had no icon anywhere, so each gets one new glyph in the game's own table. Cost if wrong: swap two glyphs.
- Ruling: package version 0.12.0. Preview deployments share the live database; Build 8 changes no table. Cost if wrong: none.

Measured
- Frame rate, cap proven in a small desktop window (940 x 520, where this machine draws faster than the cap): 32 to 36 frames a second with no page, 20.0 to 20.1 with a page open (cap 20); the game had switched its soft shadows off by itself.
- Full desktop window (1440 x 900) on this machine: about 8 frames a second with no page and about 8 with a page open. The workspace has no graphics card (CPU drawing), so it cannot reach either rate there. On a real graphics card: ยังไม่ verify, to be read on Cho's machine.
- Phone size (390 x 844), no page: 30 to 39 frames a second, CPU drawing.
- Code size sent after sign-in: 1,414,525 bytes (432 KB compressed), of which three.js is 530 KB. v0.11 was 808 KB (281 KB compressed).

Gate (11 Dec 2026, one build)
- Offline file: md5 b888158b8e873d517f3254f7f9d6933d, unchanged. Online build: game 1376 KB, admin 817 KB, pitch 1379 KB.
- Rules: ACTIONS OK, week 52 year. Bots: 30 seeds, floor 10/10. Offline walkthrough: ERRORS: 0 (205 s). Each once, as agreed.
- API: 105 checks, twice. Online walkthrough: ONLINE ERRORS: 0, twice. Build 8 suite: 229 checks, 0 failed, twice in a row on the final files (196 s each).
- Gate time with the agreed cut: 11 min 24 s. The same gate with every suite twice adds up to about 15 min 42 s, so the cut is 27%, not half. The offline walkthrough (3 min 25 s) is the rest: it tests a file the checksum already proves unchanged.
- After the first green gate two small edits followed (More reuses the shared "more" icon; five more checks in the suite), so the changed suites ran twice again: green.
- Test time over the whole build, added up from the run times: about 50 to 55 minutes against an estimate of 20. The Build 8 suite takes 3 minutes here because the office is drawn by CPU, and it was rerun after every fix.

Found and fixed during the build
- A click on a person did not reach the office: the page layer lay over the canvas and took the click.
- The close button landed on top of the page after a page was reopened (fixed button inside an animated window).
- Pause could miss its click while the week redrew the screen.
- Phone: the close button covered the last palette button; the objective tile wrapped badly.
- Two test faults, not app faults: the test browser sends one "dragover" per mouse move (a real browser repeats it), and the More list had to be scrolled before a press.

Later report build (proposal, approved in principle by Cho, not built)
- A 12-month game calendar: quarters of 13 weeks split 4-4-5, so a year is 12 pay months instead of 13 four-week months. Balance check needed first: 12 pay runs instead of 13 is about 8% less pay cost over the year.
- Report over a year: 12 month columns under four quarter bands; a month opens to its weeks; a phone picks a quarter.
- PDF: one year page plus one page per quarter.
- Drafts: boards 5 to 8 of the design canvas.

Not in this build (Build 9)
- Characters acting out report events, rooms and upgrades appearing in the space, slower days.
