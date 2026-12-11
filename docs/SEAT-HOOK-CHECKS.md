# Player seat hook: every check (v0.13, Build 9 section 5)

The player is the seat in `S.playerSeat`. In this build it is always the CEO seat, so nothing a player sees changes.
Three helpers in `src/engine-core.js` replace the hard-coded `'ceo'` wherever the rules meant "the player":
`E.meId(S)` (the person in the player's seat), `E.me(S)` (their record), `E.isMe(S, x)` (is this person or id the player).

Proof that it changes nothing: 20 seeds played by the sensible bot for 12 weeks give the same state and the same six-lens report as v0.12 (commit 1e56585). `test/theory.js` repeats the check with the switch `E.SEAT_FIXED`.

## Replaced: 102 checks in the rule files

| Where | Now reads |
|---|---|
| engine-core.js:28 | `!E.isMe(S, k)` |
| engine-core.js:42 | `!E.isMe(S, k))` |
| engine-core.js:46 | `E.me(S)` |
| engine-core.js:49 | `E.me(S)` |
| engine-core.js:57 | `E.isMe(S, mgrOf(S, p))` |
| engine-core.js:274 | `E.isMe(S, m))` |
| engine-core.js:281 | `E.me(S)` |
| engine-core.js:289 | `E.isMe(S, m))` |
| engine-core.js:336 | `!E.isMe(S, sm))` |
| engine-core.js:372 | `!E.isMe(S, p))` |
| engine-core.js:383 | `E.me(S)` |
| engine-core.js:384 | `E.isMe(S, lead)` |
| engine-core.js:407 | `!E.isMe(S, cast[i].p)` |
| engine-core.js:407 | `!E.isMe(S, cast[j].p))` |
| engine-core.js:410 | `E.isMe(S, lead))` |
| engine-core.js:410 | `!E.isMe(S, c.p))` |
| engine-core.js:421 | `!E.isMe(S, c.p))` |
| engine-hub.js:148 | `E.me(S)` |
| engine-hub.js:173 | `E.isMe(S, E.mgrOf(S, p))` |
| engine-hub.js:176 | `E.isMe(S, E.mgrOf(S, p))` |
| engine-hub.js:180 | `!E.isMe(S, E.mgrOf(S, p))` |
| engine-hub.js:300 | `E.isMe(S, p))` |
| engine-hub.js:308 | `!E.isMe(S, o.oldMgr)` |
| engine-hub.js:312 | `!E.isMe(S, o.newMgr)` |
| engine-hub.js:340 | `!E.isMe(S, newMgr)` |
| engine-insight.js:11 | `E.me(S)` |
| engine-insight.js:15 | `!E.isMe(S, p))` |
| engine-insight.js:65 | `!E.isMe(S, m)` |
| engine-insight.js:163 | `!E.isMe(S, mm)` |
| engine-insight.js:217 | `E.isMe(S, dg.owner)` |
| engine-insight.js:229 | `E.isMe(S, h)` |
| engine-insight.js:291 | `E.isMe(S, who)` |
| engine-insight.js:295 | `E.isMe(S, d.owner))` |
| engine-insight.js:304 | `!E.isMe(S, pid)` |
| engine-insight.js:304 | `!E.isMe(S, pid)` |
| engine-insight.js:305 | `E.meId(S)` |
| engine-insight.js:326 | `!E.isMe(S, d.owner))` |
| engine-insight.js:328 | `E.meId(S)` |
| engine-insight.js:334 | `E.meId(S)` |
| engine-insight.js:346 | `E.isMe(S, mgrOf(S, m))` |
| engine-more.js:11 | `E.me(S)` |
| engine-more.js:22 | `E.meId(S)` |
| engine-more.js:33 | `E.isMe(S, p)` |
| engine-more.js:42 | `E.isMe(S, who)` |
| engine-more.js:43 | `E.isMe(S, who)` |
| engine-more.js:54 | `!E.isMe(S, who))` |
| engine-more.js:55 | `E.isMe(S, who)` |
| engine-more.js:61 | `E.isMe(S, pid))` |
| engine-more.js:219 | `!E.isMe(S, h))` |
| engine-more.js:290 | `!E.isMe(S, p)` |
| engine-more.js:298 | `!E.isMe(S, c)` |
| engine-more.js:321 | `!E.isMe(S, id)` |
| engine-v10.js:400 | `E.me(S)` |
| engine-v5.js:10 | `E.me(S)` |
| engine-v5.js:102 | `E.isMe(S, m))` |
| engine-v6.js:9 | `E.me(S)` |
| engine-v6.js:196 | `!E.isMe(S, p)` |
| engine-v6.js:270 | `!E.isMe(S, m)` |
| engine-v6.js:444 | `!E.isMe(S, mg))` |
| engine-v6.js:600 | `!E.isMe(S, p)` |
| engine-v6.js:607 | `!E.isMe(S, p)` |
| engine-v6.js:681 | `!E.isMe(S, p)` |
| engine-v6.js:682 | `!E.isMe(S, p)` |
| engine-v7.js:9 | `E.me(S)` |
| engine-v7.js:37 | `E.isMe(S, p)` |
| engine-v7.js:117 | `E.isMe(S, p))` |
| engine-v7.js:343 | `E.isMe(S, p)` |
| engine-v7.js:400 | `!E.isMe(S, m)` |
| engine-v7.js:405 | `E.isMe(S, p)` |
| engine-v8.js:9 | `E.me(S)` |
| engine-v8.js:27 | `!E.isMe(S, p)` |
| engine-v8.js:29 | `!E.isMe(S, p)` |
| engine-v8.js:109 | `E.isMe(S, pid))` |
| engine-v8.js:145 | `E.isMe(S, pid))` |
| engine-v8.js:170 | `E.isMe(S, k)` |
| engine-v8.js:293 | `E.me(S)` |
| engine-v8.js:295 | `!E.isMe(S, p)` |
| engine-v8.js:307 | `!E.isMe(S, p)` |
| engine-v9.js:9 | `E.me(S)` |
| engine-v9.js:78 | `E.isMe(S, k))` |
| engine-v9.js:82 | `E.isMe(S, k))` |
| engine-v9.js:157 | `!E.isMe(S, p)` |
| engine-v9.js:158 | `!E.isMe(S, who)` |
| engine-v9.js:158 | `!E.isMe(S, who)` |
| engine-v9.js:195 | `E.isMe(S, id))` |
| engine-v9.js:270 | `!E.isMe(S, p)` |
| engine-v9.js:319 | `!E.isMe(S, mg)` |
| engine-v9.js:342 | `E.isMe(S, a)` |
| engine-v9.js:342 | `E.isMe(S, b))` |
| engine-v9.js:559 | `E.isMe(S, k))` |
| engine-v9.js:610 | `E.isMe(S, k)` |
| engine-week.js:12 | `E.me(S)` |
| engine-week.js:193 | `!E.isMe(S, c.p))` |
| engine-week.js:340 | `E.isMe(S, m)` |
| engine-week.js:354 | `!E.isMe(S, m)` |
| engine-week.js:404 | `E.isMe(S, wm)` |
| engine-week.js:809 | `E.isMe(S, m)` |
| engine-week.js:876 | `!E.isMe(S, ma)` |
| engine-week.js:890 | `E.isMe(S, mgrOf(S, p))` |
| engine-week.js:908 | `E.isMe(S, m)` |
| engine-week.js:1026 | `E.isMe(S, pid))` |
| engine-week.js:1203 | `E.me(S)` |

## Kept as they are: these mean the company's top seat, not the player

| Where | Count | Why it stays |
|---|---|---|
| engine-core.js:54 | 1 | structure: reports to the top seat |
| engine-core.js:527 | 2 | makes the CEO person and the CEO seat at game start |
| engine-core.js:531 | 1 | makes the CEO person and the CEO seat at game start |
| engine-core.js:532 | 6 | makes the CEO person and the CEO seat at game start |
| engine-core.js:533 | 2 | makes the CEO person and the CEO seat at game start |
| engine-core.js:571 | 1 | the hook itself |
| engine-core.js:572 | 2 | the hook itself |
| engine-hub.js:289 | 1 | structure: reports to the top seat |
| engine-insight.js:95 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-insight.js:226 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-insight.js:245 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-more.js:148 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-more.js:160 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-more.js:166 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v10.js:114 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v10.js:318 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v10.js:329 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v10.js:342 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v5.js:213 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v5.js:267 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v5.js:298 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v6.js:607 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v6.js:680 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v7.js:15 | 1 | the title shown for the top seat |
| engine-v7.js:65 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v8.js:19 | 2 | structure: reports to the top seat |
| engine-v8.js:27 | 1 | structure: reports to the top seat |
| engine-v9.js:104 | 1 | helper without the game state; its lists never hold the player. Build 10 passes the state in |
| engine-v9.js:462 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-v9.js:811 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-week.js:696 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-week.js:942 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-week.js:1068 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-week.js:1074 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-week.js:1091 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-week.js:1098 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |
| engine-week.js:1190 | 1 | a seat id: the top seat (never vacant, no tasks, cannot be moved or closed) |

## Not touched in this build

The screens (`src/ui-*.js`, `src/online-*.js`, `src/office-scene.js`) still say `'ceo'` in 66 places. They draw what the player sees, which must not change in this build. They move to the seat with the manager scenario.
