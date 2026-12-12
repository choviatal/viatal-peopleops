# People Ops: the hidden people engine (v0.13)

This file is written by `node scripts/theory-doc.js` from `src/theory-registry.js` and the weights in `src/engine-theory.js`. Do not edit it by hand: a test fails when it is out of date.

Nothing in this file is shown to a player, a tester or a report reader. The game shows the results as plain facts inside the six existing lenses; theory names live in the source and in this file only.

## T1 Expectancy theory

**Source:** Vroom, V. H. (1964). Work and Motivation. Wiley.

A person puts in effort when three things hold together: they believe they can do what is asked (E), they believe delivering it leads to what was promised (I), and what is on offer is something they want (V). If any one of the three is near zero, effort drops, whatever the other two are.

**Formula**

- `effE = clamp(skillFit(p, target) - 0.6 x overload + 0.1 x coachedLast4w, 0, 1); target shift: steady 0, stretch 0.1, extreme 0.25`
- `effI = 0.5 x promiseRecord + 0.3 x jProc / 100 + 0.2 x mgrFollowThrough; promiseRecord = (kept + 1) / (kept + broken + 2)`
- `effV = how far what was on offer lately matches p.motive, floor 0.3`
- `core = (effE x effI x effV) ^ (1/3)`
- `effortMult = clamp(0.7 + 0.5 x core + existing stress, morale and trait modifiers, 0.7, 1.2)`

**Variables on a person or the game:** `effE`, `effI`, `effV`, `target`, `promises`

**In the code:** `E.skillFit13`, `E.promiseRecord13`, `E.follow13`, `E.eff13`, `E.effort13`, `E.setTarget13`, `E.promise13`

**Shows up in:** Lens 2 Delegation, Lens 4 Developing people, Lens 6 Fair process

- Lens 2: stretch or extreme targets that went to someone whose skills did not yet cover the job
- Lens 4: people on a target above their skills who got coaching afterwards
- Lens 6: promises made, kept, broken, still open
- Lens 4: recognition that matched what drives the person (only once the driver was found)

A promise is a tick box on something specific in a 1:1: a problem from the last weeks (kept when it is put right), the person's own ask (kept when it is granted, or for pay when the answer is a no with the reason), their workload when over full hours (kept when they are at or under full hours in the due week), their pay when below market, a skill below what their seat needs (kept by coaching or a course), or the team's workload or an open seat (kept when fewer people are overloaded, or the seat is filled). It is broken when the due week passes. mgrFollowThrough is the share of the head's own items closed on time. A broken promise is also remembered for a few weeks as a higher chance of leaving (W13.T2.stingBroken).

**Weights (final values)**

| Weight | Value |
|---|---|
| `T1.shift.steady` | 0 |
| `T1.shift.stretch` | 0.1 |
| `T1.shift.extreme` | 0.25 |
| `T1.overload` | 0.6 |
| `T1.coached` | 0.1 |
| `T1.wPromise` | 0.5 |
| `T1.wProc` | 0.3 |
| `T1.wFollow` | 0.2 |
| `T1.vFloor` | 0.3 |
| `T1.vOffer` | 0.5 |
| `T1.vMotivator` | 0.1 |
| `T1.base` | 0.7 |
| `T1.core` | 0.5 |
| `T1.lo` | 0.7 |
| `T1.hi` | 1.2 |
| `T1.rewStart` | 0.42 |
| `T1.rewDecay` | 0.25 |
| `T1.rewJob` | 0.06 |
| `T1.rewHead` | 0.14 |
| `T1.dayOff` | 0.8 |

## T2 Organizational justice

**Source:** Adams, J. S. (1965). Inequity in social exchange. Colquitt, J. A. (2001). On the dimensionality of organizational justice. Journal of Applied Psychology, 86(3).

People judge fairness three ways: is my share fair next to my peers (distributive), are the rules applied the same way and can I have a say (procedural), and am I treated with respect and told the truth (interactional). Trust in the top seat is built from the three.

**Formula**

- `jDist, jProc, jInter: 0 to 100, held by every person toward the player's seat`
- `trustCeo = 0.3 x jDist + 0.35 x jProc + 0.35 x jInter (read only)`
- `jDist: a raise or promotion lifts the person; each same-team same-level peer moves by 60 x (their pay-for-results ratio - the receiver's), clamped -12 to +6`
- `jProc: -5 for the team (-2 others) when a case is decided differently from the last one of its kind with no reason given; an explained exception costs 0; -3 for a policy or benefit change made without asking, +2 when the team was asked first; +2 while an appeal process is in force`
- `jInter: +5 explain and take questions (2 blocks; -2 if the player's stress is high), +1 short announcement (1 block), -4 message only (-2 more for people driven by belonging); scales with the player's communication skill`
- `chance of leaving: +0.01 a week for each meter below 40`

**Variables on a person or the game:** `jDist`, `jProc`, `jInter`, `peer`, `cases`

**In the code:** `E.blend13`, `E.sync13`, `E.meter13`, `E.peers13`, `E.case13`, `E.consult13`, `E.deliver13`, `E.news13`

**Shows up in:** Lens 5 Relationships, Lens 6 Fair process

- Lens 6: raises and promotions that left a peer at the same level on lower pay for the same or better results
- Lens 6: the same kind of case decided differently, and how often the reason was given
- Lens 6: policy and benefit changes made after asking the team
- Lens 5: how bad news was told

Colquitt (2001) separates four dimensions: distributive, procedural, interpersonal and informational. The game keeps three meters and merges the last two into jInter (fair treatment), because the player's one choice of how to tell news moves both at once. trustMgr stays one number toward the person's own head. What the older rules add to or take from trustCeo (a 1:1, a walk on the floor) lands in jInter first and spills into the other two only when jInter is full, so the blend moves by exactly what the older rule intended. Bad news told by message, or not told at all, is also remembered for a few weeks as a higher chance of leaving; explaining it lowers that chance.

**Weights (final values)**

| Weight | Value |
|---|---|
| `T2.wDist` | 0.3 |
| `T2.wProc` | 0.35 |
| `T2.wInter` | 0.35 |
| `T2.distK` | 60 |
| `T2.distGot` | 4 |
| `T2.distLo` | -12 |
| `T2.distHi` | 6 |
| `T2.inconsistent` | -5 |
| `T2.inconsistentAppeal` | -3 |
| `T2.inconsistentOthers` | -2 |
| `T2.noConsult` | -3 |
| `T2.consulted` | 2 |
| `T2.appealOn` | 2 |
| `T2.handedDown` | -4 |
| `T2.explainedNo` | 0 |
| `T2.flightLow` | 40 |
| `T2.flightPer` | 0.01 |
| `T2.explain` | 5 |
| `T2.short` | 1 |
| `T2.message` | -4 |
| `T2.messageAff` | -2 |
| `T2.stressed` | -2 |
| `T2.grapevine` | -4 |
| `T2.promiseKept` | 2 |
| `T2.promiseBroken` | -6 |
| `T2.stingFlight` | 0.012 |
| `T2.stingDecay` | 0.15 |
| `T2.stingBroken` | 1 |
| `T2.stingMessage` | 0.6 |
| `T2.stingMessageAff` | 0.25 |
| `T2.stingGrapevine` | 0.6 |
| `T2.stingResign` | 0.5 |
| `T2.stingMax` | 1.6 |
| `T2.explainRelief` | 0.0015 |

## T3 Acquired needs theory

**Source:** McClelland, D. C. (1961). The Achieving Society. Van Nostrand.

Each person is driven mainly by one of three needs: achievement (results, a hard job done well), affiliation (belonging, the team) or power (influence, a say, leading). A seat and a reward that fit the main need get more out of the person; a misfit wears them down.

**Formula**

- `p.motive in {ach, aff, pow}: from the Big Five dials plus noise (14), fixed at creation; old saves use a fixed seed`
- `seat fit: Sales ach or pow; Delivery ach; HR aff; Finance ach; a manager seat pow`
- `fit: effE + 0.05 and effV + 0.1; misfit: chance of leaving + 0.002 a week (lowered from 0.005 in tuning)`
- `the player never sees the tag: only a soft hint, found in a 1:1 (0.45), a coffee (0.3), coaching (0.25), a walk on the floor (0.1) or from the person's head (0.25 x how good the head is)`

**Variables on a person or the game:** `motive`, `motiveSeen`

**In the code:** `E.motiveOf13`, `E.fits13`, `E.hint13`, `E.reward13`

**Shows up in:** Lens 3 Diagnosis, Lens 4 Developing people

- Lens 3: moves and promotions made after learning what drives the person (counts as checked first)
- Lens 4: recognition that matched what drives the person

A match counts in the report only when the hint had been found before the decision.

**Weights (final values)**

| Weight | Value |
|---|---|
| `T3.noise` | 14 |
| `T3.fitE` | 0.05 |
| `T3.fitV` | 0.1 |
| `T3.misfitFlight` | 0.002 |
| `T3.hint.one` | 0.45 |
| `T3.hint.coffee` | 0.3 |
| `T3.hint.coach` | 0.25 |
| `T3.hint.walk` | 0.1 |
| `T3.hint.meet` | 0.25 |

## T4 Two-factor theory

**Source:** Herzberg, F., Mausner, B., & Snyderman, B. (1959). The Motivation to Work. Wiley.

Two different things are at work. Comfort factors (pay, workload, workplace, rules, tools) cause complaints when they are missing, but adding more of them does not make people work harder. Growth factors (recognition, learning, a job with more in it) are what lift effort. A complaint is answered only by a fix of the matching kind.

**Formula**

- `p.hyg = { pay, load, space, rules, tools }: 0 to 100, how far each comfort need is unmet, read from the game state each week`
- `p.motivator: 0 to 100, raised by recognition (25), learning (15), a promotion (40), a piece of work to lead (20); decays 10% a week`
- `complaint chance = trait propensity x max(p.hyg) / 100 x 0.5 a week; a growth complaint when p.motivator is below 25 (0.035 a week)`
- `a matching fix closes the complaint; the wrong kind does what it does, and the complaint stays open`
- `morale above 60 no longer adds effort (below it still costs): comfort removes a drag, it is not an engine`
- `workplace: each person over the office capacity adds 15 points to the unmet need for space for the first two and 25 for each one after; from the fourth person over, everyone there also has + 0.006 a week chance of leaving for each person over from that fourth one`

**Variables on a person or the game:** `hyg`, `motivator`

**In the code:** `E.hyg13`, `E.motivate13`, `E.answer13`, `E.people13Week`

**Shows up in:** Lens 3 Diagnosis, Lens 5 Relationships

- Lens 3: answers to a complaint that matched what the complaint was about
- Lens 5: money spent on comfort, with the share of tasks landed before and after

Comfort upgrades are the Pantry, the Wellness and quiet room and the Canteen. Systems (IT, CRM, HRIS, LMS) keep raising task success and answer "tools" complaints.

**Weights (final values)**

| Weight | Value |
|---|---|
| `T4.decay` | 0.1 |
| `T4.start` | 30 |
| `T4.recog` | 25 |
| `T4.learn` | 15 |
| `T4.promo` | 40 |
| `T4.lead` | 20 |
| `T4.complaint` | 0.5 |
| `T4.growLow` | 25 |
| `T4.growChance` | 0.035 |
| `T4.fix` | 45 |
| `T4.fixDecay` | 0.1 |
| `T4.morale` | 60 |
| `T4.crowd1` | 15 |
| `T4.crowd2` | 25 |
| `T4.crowdStep` | 2 |
| `T4.crowdLeaveFrom` | 4 |
| `T4.crowdLeave` | 0.006 |

## T5 Job characteristics model (deferred)

**Source:** Hackman, J. R., & Oldham, G. R. (1976). Motivation through the design of work. Organizational Behavior and Human Performance, 16(2).

Deferred: job design (variety, identity, significance, autonomy, feedback) is not built in v0.13.

Out of scope for Build 9.

## Departments and desks (v0.13.1)

Not a theory of its own: the rules for a second head in a department and for how many desks an office holds. Crowding itself is part of T4 (the unmet need for space: `T4.crowd1`, `T4.crowd2`, `T4.crowdStep`).

| Weight | Value |
|---|---|
| `ORG.limit` | 1.25 |
| `ORG.twoAlign` | 1.2 |
| `ORG.twoUnc` | 0.5 |
| `ORG.passedInter` | -8 |
| `ORG.passedDist` | -6 |
| `ORG.passedMorale` | -6 |
| `ORG.passedSting` | 1 |
| `ORG.tie` | -30 |

`limit`: desks may reach this many times the office capacity (24 to 30, 38 to 47, 60 to 75). `twoAlign`, `twoUnc`: what two heads in one department cost each week (alignment points, uncertainty points). `passed*`: what the head already there feels when a second head is opened. `tie`: how the two heads start with each other.

## Lead times

Paid when ordered; working, and costing upkeep, from the ready week. No lead time is above 4 weeks.

| What | Weeks |
|---|---|
| Basic IT system | 1 |
| Workflow system | 2 |
| CRM | 2 |
| HRIS | 2 |
| Learning platform | 2 |
| Automation | 3 |
| Meeting rooms | 1 |
| Pantry & common area | 2 |
| Wellness & quiet room | 2 |
| Training room | 2 |
| Canteen | 3 |
| Office move to Medium office | 3 |
| Office move to Large office | 4 |
| New branch | 4 |
| Hire, staff | 1 |
| Hire, senior | 1 to 3 |
| Hire, manager | 2 to 4 |
| Let go with notice | 4 (or leaves now; for cause, the same week) |
