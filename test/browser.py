"""Browser test (v0.5.1): opens the built page in headless Chrome, walks every page and every v0.5 and v0.5.1 change, plays some weeks,
and fails on any page error. Usage: python3 test/browser.py [desk|phone|all]   (SEED=<n> pins the game seed)"""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = pathlib.Path(os.environ['PO_FILE']).resolve().as_uri() if os.environ.get('PO_FILE') else (ROOT / 'dist' / 'people-ops-v0.10.html').as_uri()
SHOTS = ROOT / 'shots'
SHOTS.mkdir(exist_ok=True)
errors = []
SEED = os.environ.get('SEED', '1429446257')  # pinned by default so the gate is repeatable; SEED=random plays a random game
if SEED == 'random': SEED = None
JS_PLACE_FREE = "(() => { const S = PO_UI.state, m = PO.slotMap(S, PO_UI.UI.place.b, PO_UI.UI.place.from); for (let i = %d; i < 20; i++) if (m[i] === 'free') return i; return -1; })()"


def run(width=1440, height=900, tag='desk'):
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        pg = br.new_page(viewport={'width': width, 'height': height})
        pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
        pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append(f'[{tag}] console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::' not in m.text else None)
        if SEED: pg.add_init_script(f"window.__rnd = Math.random; Math.random = () => {int(SEED)} / 2147483647;")
        pg.add_init_script("window.PO_LEGACY_START = true; window.PO_NO_LOGIN = true;")  # the v0.4 to v0.7 checks run on the 23-seat company; run8 checks the real start
        pg.goto(URL); pg.wait_for_selector('.app'); pg.evaluate("if (window.__rnd) Math.random = window.__rnd")  # the seed is drawn at start; a constant Math.random breaks the PDF library's handler ids
        phone = width < 900
        print(f'[{tag}] game seed', pg.evaluate("PO_UI.state.seed"), flush=True)
        def shot(n): pg.wait_for_timeout(260); pg.screenshot(path=str(SHOTS / f'{tag}-{n}.png'))
        def ev(js): return pg.evaluate(js)
        def tab(t): ev(f"PO_UI.ACT.tab({{tab: '{t}'}})"); pg.wait_for_timeout(100)
        def count(sel): return pg.locator(sel).count()
        def place(frm=0):
            i = ev(JS_PLACE_FREE % frm); assert i >= 0, 'no free slot to place into'
            pg.click(f'.cal-grid [data-act=slot][data-i="{i}"]'); pg.wait_for_timeout(60); return i
        def run_week():
            ev("PO_UI.UI.speed = 4"); pg.click('.top [data-act=run]')
            # one call in the page, so an urgent event that pops up between two checks is never mistaken for the end of the week
            for _ in range(160):
                pg.wait_for_timeout(120)
                st = ev("(() => { const t = PO_UI.UI.dlg && PO_UI.UI.dlg.type; if (t === 'urgent') { PO_UI.UI.dlg.mode = 'attend'; PO_UI.ACT.urgent(); return 'urgent'; } return PO_UI.UI.running ? 'run' : (t || 'idle'); })()")
                if st not in ('run', 'urgent'): break
            assert ev("!PO_UI.UI.running"), 'the week did not finish'
        def close_week():
            assert ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'week', 'the week ends in the report window'
            pg.click('.dlg [data-act=planNext]'); pg.wait_for_timeout(60)
        def close_drawer():
            if count('.drawer.open'): ev("PO_UI.UI.drawer = false; PO_UI.render()")

        # v0.8: the length picker comes first; the old checks play a year
        assert ev("PO_UI.UI.dlg.type") == 'setup'
        pg.click('[data-act=setupPick][data-v=y]'); pg.click('[data-act=setupGo]')
        # 1. tutorial (v0.8: seven cards, one idea each, an isometric picture with the game's own icon), then the objective with a sign on each choice
        assert ev("PO_UI.UI.dlg.type") == 'tut'
        for i in range(7):
            assert count('.tut8 .iso8') == 1 and count('.tut8-x') == 1, 'one card with a picture'
            assert len(pg.locator('.tut8-x').inner_text().split()) <= 25, 'at most 25 words'
            k = ev(f"PO_UI.TUT8[{i}].ic"); assert ev(f"(() => {{ const ic = PO_UI.IC['{k}'], d = document.createElement('div'); if (!ic) return false; d.innerHTML = '<svg>' + ic + '</svg>'; return document.querySelector('.tut8-ic svg').innerHTML === d.firstChild.innerHTML; }})()"), 'the icon is the game icon: ' + k
            if i in (0, 6): shot(f'00-tutorial-{i + 1}')
            pg.click('.dlg-f .btn.primary')
        assert ev("PO_UI.UI.dlg.type") == 'objective' and count('.obj svg') == count('.obj') >= 3
        shot('01-objective'); pg.click('[data-act=objPick][data-id=revenue]')
        assert ev("PO_UI.UI.dlg.type") == 'commit9' and 'this year' in pg.locator('.commit9 h2').inner_text(), 'v0.9: the commitment screen after the objective'
        pg.click('[data-act=closeDlg]'); assert ev("PO_UI.UI.dlg.type") == 'commit9', 'v0.9: one tap to start, no way round it'
        pg.click('[data-act=commit9]'); assert ev("PO_UI.UI.dlg") is None and ev("!!PO_UI.state.commit9")
        # v0.7 items 7 and 8: before any management meeting, what the heads report is unknown
        tab('dashboard'); assert pg.locator('.stat', has_text='Morale').first.locator('.stat-v').inner_text() == '?' and pg.locator('.stat', has_text='Client satisfaction').first.locator('.stat-v').inner_text() == '?', 'v0.7 item 7: unknown at the start'
        assert 'credit line' not in pg.locator('.stat', has_text='Cash').first.inner_text() or 'unknown' in pg.locator('.stat', has_text='Cash').first.inner_text(), 'v0.7 item 7: the credit line is the Finance head\'s news'

        # 2. shell: icon menu without Directory, no tagline, no day chips, runway, speed toggle, icon buttons
        assert count('.side .side-list .side-item') == 5 and count('.side-item[data-tab=directory]') == 0 and count('.side-item[data-g=company]') == 1, 'v0.9: five menu items, Clients under Company, Directory gone'
        assert count('.side-item span.lbl') == 0 and count('.nav-tog') == 0, 'the menu is always icons only'
        assert count('.org-pick span') == 0 and count('.top .days') == 0 and count('.top .seg.speed') == 0, 'tagline, day chips and the three speed buttons are gone'
        icons = ev("[...document.querySelectorAll('.side-list .side-item svg')].map(s => s.innerHTML)"); assert len(set(icons)) == len(icons), 'one icon per page'
        sp = [ev("PO_UI.UI.speed")]
        for _ in range(3): pg.click('.spd'); sp.append(ev("PO_UI.UI.speed"))
        assert sp == [2, 4, 1, 2], sp
        assert count('.tb.auto') == 1 and count('.top [data-act=run]') == 1 and count('.tb.bellb') == 1
        if phone: assert pg.locator('.tb small').first.is_visible() and pg.locator('.bt-item span').first.is_visible(), 'phone: small labels under the icons'
        else: assert not pg.locator('.tb small').first.is_visible(), 'desktop: icons only'

        # 3. the bell opens one list with four views
        w = ev("PO.waiting(PO_UI.state).n"); assert (count('.bellb .badge') == 1) == (w > 0)
        pg.click('.tb.bellb'); assert count('.bellp') == 1 and count('.bellp .lv-tabs button') == 4
        shot('02-bell')
        for v in ['problem', 'people', 'activity', 'warning']:
            pg.click(f'.bellp [data-act=logView][data-v={v}]'); assert ev("PO_UI.UI.logView") == v
        pg.click('.bell-wrap', position={'x': 4, 'y': height - 120 if not phone else 70}); assert count('.bellp') == 0, 'a click outside closes the bell'

        # 4. Dashboard: objective with scores, three groups, market strip, nothing that was cut
        tab('dashboard')
        assert count('.hero-kpis') == 0 and count('.obj-scores') == 1
        assert [count(f'.grp-card.{g} .stat') for g in ['money', 'people', 'ops']] == [5, 7, 6], 'v0.9: Workload joins People, Clients joins Operations (v0.10: Skills sits inside People too)'
        assert ev("[...document.querySelectorAll('.grp-card.people .grp-tiles, .grp-card.ops .grp-tiles')].every(g => { const l = g.querySelector('.stat:last-child').getBoundingClientRect(), r = g.getBoundingClientRect(), pr = parseFloat(getComputedStyle(g).paddingRight) || 0; return Math.abs(l.right - (r.right - pr)) < 2; })"), 'v0.9: the last tile ends the row, no empty cell (v0.10: People has 7 tiles, so its last row is a full pair)'
        assert [count(f'.grp-card.{g} .stat.wide') for g in ['money', 'people', 'ops']] == [1, 1, 1]
        hs = [round(pg.locator(f'.grp-card.{g}').bounding_box()['height']) for g in ['money', 'people', 'ops']]
        if not phone: assert max(hs) - min(hs) <= 1, f'v0.5.1: the three groups are one size: {hs}'
        assert count('.mk-strip') == 0 and count('.grp-card.market .stat.foc') == 4, 'v0.5.1: the market has its own card, and every tile in it can be a focus'
        mk = pg.locator('.grp-card.market').bounding_box(); op = pg.locator('.grp-card.ops').bounding_box(); assert mk['y'] >= op['y'] + op['height'] - 1, 'the market sits on a line below the three groups'
        assert count('.card.probs') == 0 and count('.card.needs') == 1 and count('table.teams') == 1
        pg.click('.stat[data-k=demand]'); pg.click('.stat[data-k=marketpay]'); assert ev("PO_UI.state.focus.join()") == 'demand,marketpay', 'market tiles take a focus'
        pg.click('.stat[data-k=cash]'); pg.click('.stat[data-k=morale]'); pg.click('.stat[data-k=costs]')
        assert ev("PO_UI.state.focus.join()") == 'morale,costs', 'two focus tiles at most'
        assert ev("PO_DATA.FOCUS.length") == 20 and ev("PO_DATA.MARKET_KEYS.length") == 4
        shot('03-dashboard')

        # 5. Calendar: signs for stress, blocks and review period; own work shows what one more block does
        tab('calendar')
        assert count('.cal-head .stress') == 1 and count('.cal-head .pill') == 2 and count('.legend.ic span') == 8
        assert count('.own-row.v5') == 4 and count('.oplus i') == 8 and count('.cal-side .card.probs') == 0
        pg.click('.own-row.v5 >> nth=2 >> [data-act=book]')  # bank: need 1, the standing week has 1
        if ev("PO_UI.UI.place"): place()
        pg.wait_for_timeout(80)
        assert ev("PO.ownPlanned(PO_UI.state).bank") == 2 and count('.own-row.v5 >> nth=2 >> .oplus i.on.good') == 1, 'one block over the need lights the buff'
        shot('04-calendar')
        # v0.5.1: the page keeps the spot you were looking at through a booking, down and across
        if phone:
            ev("(() => { document.querySelector('.cal-main .cal-grid').scrollLeft = 240; document.querySelector('.cal-wrap').scrollTop = 140; })()"); pg.wait_for_timeout(60)
            p0 = ev("[document.querySelector('.cal-wrap').scrollTop, document.querySelector('.cal-main .cal-grid').scrollLeft]"); assert p0[0] > 100 and p0[1] > 100, p0
            pg.click('.cal-main [data-act=slot][data-i="14"]'); assert ev("PO_UI.UI.dlg.type") == 'pick'
            pg.click('[data-act=pickAct][data-k=relax]'); pg.wait_for_timeout(80)
            p1 = ev("[document.querySelector('.cal-wrap').scrollTop, document.querySelector('.cal-main .cal-grid').scrollLeft]")
            assert ev("PO_UI.state.cal[14].t") == 'relax' and p1 == p0, f'v0.5.1: Thursday 13:30 is still where you left it: {p0} {p1}'
            assert pg.locator('.cal-main [data-act=slot][data-i="14"]').is_visible(); shot('04b-calendar-kept')
            ev("PO.rawClear(PO_UI.state, 14); PO_UI.render(); document.querySelector('.cal-wrap').scrollTop = 0; document.querySelector('.cal-main .cal-grid').scrollLeft = 0")

        # 6. booking: fewer entries; a 1:1 with a direct report goes straight to the time
        pg.click('[data-act=addAny]')
        ks = ev("[...document.querySelectorAll('.pick[data-act=pickAct]')].map(b => b.dataset.k)")
        assert 'interview' not in ks and 'train' not in ks and 'rollout' not in ks and 'learn' in ks and 'embed' in ks, ks
        shot('05-booking-list')
        pg.click('[data-act=pickAct][data-k=one]')
        dr = ev("PO.directReports(PO_UI.state)[0].id"); pg.click(f'[data-act=pickWho][data-id={dr}]')
        assert ev("PO_UI.UI.place && PO_UI.UI.place.b.t") == 'one', 'a direct 1:1 books with defaults'
        ev("PO_UI.ACT.placeCancel()")
        # below your direct reports: four choices; "tell first" books a heads-up before the session
        unit0 = ev("PO.unitOrder(PO_UI.state)[0]")
        skip = ev("(() => { const S = PO_UI.state; return PO.people(S).filter(p => p.dept === '%s' && PO.skipRisk(S, p))[0].id })()" % unit0)
        pg.click('[data-act=addAny]'); pg.click('[data-act=pickAct][data-k=one]'); pg.click(f'[data-act=pickGrp][data-v={unit0}]'); pg.click(f'[data-act=pickWho][data-id={skip}]')
        assert count('.skipc') == 4; shot('06-skip-level')
        pg.click('.skipc[data-v=tell]')
        if count('[data-act=pickSet][data-f=opts]'): pg.click('[data-act=pickSet][data-f=opts]')  # topics sit behind "Set a topic or make it repeat"
        assert count('.topic-chips') == 2 and count('.topic-chips >> nth=1 >> .chip') == 4, 'v0.5.1: the market is a topic of its own'
        assert count('[data-act=pickTopic][data-k=grow]') == 1, 'v0.6 note 14: Develop yourself is a 1:1 topic'
        pg.click('[data-act=pickTopicOk]'); at = place(8)
        assert ev("PO_UI.UI.place && PO_UI.UI.place.b.t") == 'heads', 'the heads-up is placed next'
        hat = place(0); assert hat < at and ev("PO_UI.state.cal.filter(b => b && b.t === 'heads').length") == 1
        # bring the manager: the block carries it
        pg.click('[data-act=addAny]'); pg.click('[data-act=pickAct][data-k=coffee]'); pg.click(f'[data-act=pickGrp][data-v={unit0}]')
        two = ev("(() => { const S = PO_UI.state; return PO.people(S).filter(p => p.dept === '%s' && PO.skipRisk(S, p)).slice(0, 2).map(p => p.id) })()" % unit0)
        for x in two: pg.click(f'[data-act=pickWho][data-id={x}]')
        pg.click('[data-act=pickMulti]'); assert ev("PO_UI.UI.pick.step") == 'skip'
        pg.click('.skipc[data-v=with]'); pg.click('[data-act=pickSkipOk]'); place(8)
        assert ev("PO_UI.state.cal.some(b => b && b.t === 'coffee' && b.skip === 'with')")
        # the manager does it: no block of yours, one order per manager a week
        pg.click('[data-act=addAny]'); pg.click('[data-act=pickAct][data-k=coach]'); pg.click('[data-act=pickSet][data-f=by][data-v=mgr]'); shot('07-manager-does-it')
        pg.click(f'[data-act=pickWho][data-id={skip}]')
        assert ev("PO_UI.state.orders.length") == 1 and ev("PO_UI.UI.dlg") is None and count('.cal-side [data-act=orderCancel]') == 1
        # learn: one entry, two kinds
        pg.click('[data-act=addAny]'); pg.click('[data-act=pickAct][data-k=learn]'); assert count('[data-act=pickKind]') == 2
        pg.click('[data-act=pickKind][data-k=train]'); assert ev("PO_UI.UI.pick.k") == 'train'; ev("PO_UI.ACT.closeDlg()")
        # a booked block still opens its window: edit, copy, move, remove
        bi = ev("PO_UI.state.cal.findIndex(b => b && b.t === 'coffee')"); pg.click(f'.cal-grid [data-act=slot][data-i="{bi}"]'); pg.wait_for_timeout(500)
        assert ev("PO_UI.UI.dlg") is None and ev("PO_UI.UI.calSel") == bi and count('.cal-grid .blk.ksel') >= 1, 'v0.7 item 1: one click only picks the block'
        pg.dblclick(f'.cal-grid [data-act=slot][data-i="{bi}"]')
        assert ev("PO_UI.UI.dlg.type") == 'block' and count('[data-act=blockRemove]') == 1 and count('[data-act=blockCopy]') == 1 and count('[data-act=moveFrom]') == 1
        pg.click('[data-act=blockRemove]'); assert ev("PO_UI.state.cal.every(b => !b || b.t !== 'coffee')")
        # v0.7 item 2: a block says the position of the person in it
        f2 = ev("PO_UI.state.cal.findIndex((b, i) => !b && i >= PO.minIndex(PO_UI.state))")
        if f2 >= 0:
            p2 = ev(f"(() => {{ const S = PO_UI.state, p = PO.people(S).filter(x => x.id !== 'ceo' && PO.working(x) && !PO.canPlace(S, {{ t: 'one', pid: x.id }}, {f2}).warn)[0]; PO.setBlock(S, {f2}, {{ t: 'one', pid: p.id }}); PO_UI.render(); return PO.titleOf(S, p); }})()")
            assert pg.locator(f'.cal-grid [data-act=slot][data-i="{f2}"] small').inner_text().startswith(p2), 'v0.7 item 2: the block shows the position'
            ev(f"PO.rawClear(PO_UI.state, {f2}); PO_UI.render()")

        # ===== v0.6, calendar group =====
        ev("PO_UI.UI.place = null; PO_UI.UI.dlg = null; PO_UI.UI.pick = null; PO_UI.render()")
        # note 1: the prepare counter counts the blocks you booked, and stops at two
        ev("(() => { const S = PO_UI.state; S.inbox.push({ id: 'eT6', ev: 'big_deal', day: 4, slot: 2, mode: 'attend', delegate: null, prep: 0, noise: .5, done: false }); PO_UI.render(); })()")
        card = pg.locator('.ev-card').last; assert card.locator('.prep-n').inner_text() == '0 of 2'
        card.locator('[data-act=book][data-t=prep]').click(); pg.wait_for_timeout(60); assert pg.locator('.ev-card').last.locator('.prep-n').inner_text() == '1 of 2', 'v0.6 note 1: one booked, the counter says so'
        pg.locator('.ev-card').last.locator('[data-act=book][data-t=prep]').click(); pg.wait_for_timeout(60)
        card = pg.locator('.ev-card').last; assert card.locator('.prep-n').inner_text() == '2 of 2' and card.locator('[data-act=book][data-t=prep]').is_disabled() and ev("PO_UI.state.cal.filter(b => b && b.t === 'prep').length") == 2
        # note 10: the chance of a big event is a word; who moves it is an arrow; no percentage anywhere on the card
        assert card.locator('.odds.words').count() == 1 and card.locator('.arw').count() >= 1 and not ev("/\\d\\s?%/.test([...document.querySelectorAll('.ev-card')].pop().innerText)"), 'v0.6 note 10: no percentage on a big event'
        shot('08a-event-words')
        ev("(() => { const S = PO_UI.state; S.cal.forEach((b, i) => { if (b && b.t === 'prep') PO.rawClear(S, i); }); S.inbox = S.inbox.filter(x => x.id !== 'eT6'); PO_UI.render(); })()")
        # note 11: a site visit can be put off from its card; it leaves the calendar and comes back in a week or two
        it11 = ev("(() => { const S = PO_UI.state, it = PO.addEventThisWeek(S, PO_DATA.EVENT.client_visit); PO_UI.render(); return it ? it.id : null; })()")
        if it11:
            assert count(f'.ev-card [data-act=evPostpone][data-item={it11}]') == 1
            shot('08f-postpone'); pg.click(f'.ev-card [data-act=evPostpone][data-item={it11}]'); pg.wait_for_timeout(60)
            assert count(f'[data-act=evPostpone][data-item={it11}]') == 0 and not ev(f"PO_UI.state.cal.some(b => b && b.item === '{it11}')") and ev("(PO_UI.state.later || []).some(l => l.ev === 'client_visit')"), 'v0.6 note 11: put off'
            ev("PO_UI.state.later = []; PO_UI.render()")
        # note 2: Ctrl+C copies the block you picked, you paste by clicking, Esc stops
        if not phone:
            fr = ev("PO_UI.state.cal.map((b, i) => b ? -1 : i).filter(i => i >= 0)"); assert len(fr) >= 3
            ev(f"PO.setBlock(PO_UI.state, {fr[0]}, {{ t: 'own', task: 'bank' }}); PO_UI.render()")
            pg.click(f'.cal-main [data-act=slot][data-i="{fr[0]}"]'); assert ev("PO_UI.UI.dlg") is None and ev("PO_UI.UI.calSel") == fr[0], 'v0.7 item 1: a click picks it, no window'
            pg.keyboard.press('Control+c'); pg.wait_for_timeout(60)
            assert ev("!!(PO_UI.UI.place && PO_UI.UI.place.copy)") and ev("PO_UI.UI.dlg") is None and count('.place-bar.copy') == 1, 'v0.6 note 2: Ctrl+C starts copy mode'
            pg.click(f'.cal-main [data-act=slot][data-i="{fr[1]}"]'); pg.click(f'.cal-main [data-act=slot][data-i="{fr[2]}"]'); pg.wait_for_timeout(60)
            assert ev(f"[{fr[1]}, {fr[2]}].every(i => PO_UI.state.cal[i] && PO_UI.state.cal[i].task === 'bank')") and ev("!!PO_UI.UI.place"), 'pasted twice, still copying'
            pg.keyboard.press('Escape'); pg.wait_for_timeout(60); assert ev("PO_UI.UI.place") is None and count('.place-bar') == 0, 'Esc stops it'
            pg.wait_for_timeout(500); pg.click(f'.cal-main [data-act=slot][data-i="{fr[1]}"]'); pg.wait_for_timeout(60); assert count('.cal-grid .blk.ksel') >= 1 and ev("PO_UI.UI.dlg") is None, 'the block you picked stays marked'
            ev(f"[{fr[0]}, {fr[1]}, {fr[2]}].forEach(i => PO.rawClear(PO_UI.state, i)); PO_UI.UI.calSel = null; PO_UI.render()")
        # note 13: eight people in a coffee chat; "tell first" is greyed out when nothing is free before the session
        ev("(() => { const S = PO_UI.state; if (S.cal[0] && !PO.fixedAt(S, 0)) PO.rawClear(S, 0); PO_UI.render(); })()")
        if ev("!PO_UI.state.cal[0]"):
            pg.click('.cal-main [data-act=slot][data-i="0"]'); pg.click('[data-act=pickAct][data-k=coffee]')
            ev("(() => { const S = PO_UI.state; PO_UI.UI.pick.pids = PO.people(S).filter(p => PO.skipRisk(S, p)).slice(0, 8).map(p => p.id); PO_UI.render(); })()")
            assert ev("PO_UI.UI.pick.pids.length") == 8 and count('.coffee-n .warn-t') == 1
            pg.locator('[data-act=pickWho]:not(.sel)').first.click(); assert ev("PO_UI.UI.pick.pids.length") == 8, 'v0.6 note 13: eight at most'
            pg.click('[data-act=pickMulti]'); assert ev("PO_UI.UI.pick.step") == 'skip' and pg.locator('.skipc[data-v=tell]').is_disabled() and 'Too early' in pg.locator('.skipc[data-v=tell]').inner_text(), 'tell first is greyed out for the first block of the week'
            shot('08b-coffee-eight'); ev("PO_UI.ACT.closeDlg(); PO_UI.UI.pick = null; PO_UI.render()")
        ev("(() => { const S = PO_UI.state, p = PO.people(S).filter(x => PO.skipRisk(S, x))[0]; PO_UI.startPlace({ t: 'one', pid: p.id, skip: 'tell' }, null, 1, { heads: [PO.skipRisk(S, p).id] }); })()")
        if ev("!PO_UI.state.cal[0]"):
            pg.click('.cal-main [data-act=slot][data-i="0"]'); pg.wait_for_timeout(60)
            assert ev("!PO_UI.state.cal[0]") and ev("!!PO_UI.UI.place"), 'a session with a heads-up cannot take a time with nothing free before it'
        ev("PO_UI.ACT.placeCancel()")

        # note 5: any block can repeat, from its own window: every day fills the rest of the week, the grid marks it, the side lists it
        s5 = ev("(() => { const S = PO_UI.state; for (let s = 0; s < 4; s++) if (!S.cal[s] && [1, 2, 3, 4].some(d => !S.cal[d * 4 + s])) return s; return -1; })()")
        if s5 >= 0:
            ev(f"PO.setBlock(PO_UI.state, {s5}, {{ t: 'walk', dept: PO.unitOrder(PO_UI.state)[0] }}); PO_UI.render()")
            pg.dblclick(f'.cal-main [data-act=slot][data-i="{s5}"]'); assert count('.dlg .rep-seg button') == 4 and pg.locator('.rep-seg button[aria-pressed=true]').inner_text() == 'Once'
            pg.click('.rep-seg [data-v=d]'); pg.wait_for_timeout(60)
            wi = ev("PO_UI.state.cal.map((b, i) => b && b.t === 'walk' && b.rep ? i : -1).filter(i => i >= 0)")
            assert len(wi) >= 2 and pg.locator('.rep-seg button[aria-pressed=true]').inner_text() == 'Every day', f'v0.6 note 5: every day fills the rest of the week ({wi})'
            ev("PO_UI.ACT.closeDlg()"); assert count('.cal-main .blk.rpt') >= len(wi) and count('.cal-side .sr-row.rep') == 1, 'the grid marks it and the side lists it'
            shot('08c-repeat-daily')
            pg.wait_for_timeout(500); pg.dblclick(f'.cal-main [data-act=slot][data-i="{s5}"]'); pg.click('.rep-seg [data-v="0"]'); pg.wait_for_timeout(60)
            assert ev("(PO_UI.state.reps || []).length") == 0 and count('.cal-side .sr-row.rep') == 0, 'Once stops it'
            ev(f"(() => {{ const S = PO_UI.state; PO_UI.ACT.closeDlg(); {wi}.forEach(i => PO.rawClear(S, i)); PO_UI.render(); }})()")

        # note 12: presets at the top of "Book your time": 1:1 with every direct report, with a topic and a repeat
        ev("(() => { const S = PO_UI.state; S.cal.forEach((b, i) => { if (b && b.t === 'one' && !PO.fixedAt(S, i)) PO.rawClear(S, i); }); S.series = []; PO_UI.render(); })()")
        # v0.7 item 6: presets need a Secretary; the seat opens from the lock; then the schedule board
        pg.click('[data-act=addAny]'); assert count('.sec-lock') == 1 and count('.pick.preset') == 0, 'v0.7 item 6: no Secretary, no presets'
        pg.click('.sec-lock [data-act=secHire]'); assert ev("PO_UI.UI.dlg.type") == 'addPos' and ev("PO_UI.UI.dlg.tpl") == 'secretary'
        pg.click('.dlg [data-act=addPosDo]'); pg.wait_for_timeout(60); ev("PO_UI.UI.sel = null; PO_UI.UI.drawer = false"); tab('calendar')
        ev("(() => { const S = PO_UI.state, id = S.order.filter(x => S.pos[x].tpl === 'secretary')[0], c = S.cands.filter(x => x.forPos === id)[0]; c.interviewed = true; PO.hire(S, c.id, id); const s = PO.secretary(S); s.ramp = 0; s.skills.pln = { l: 4, xp: 0 }; PO_UI.render(); })()")
        assert ev("!!PO.secretary(PO_UI.state)"), 'v0.7 item 6: a Secretary hired'
        pg.click('[data-act=addAny]'); assert count('.pick.preset') == 3 and count('.dlg [data-act=boardOpen]') == 1, 'v0.7 item 6: presets and the Secretary'
        pg.click('.dlg [data-act=boardOpen]'); assert ev("PO_UI.UI.dlg.type") == 'board' and count('.dlg .rule-row') >= 2, 'v0.8 item 7: the rules'
        pg.click('[data-act=ruleAdd]'); rid6 = ev("PO_UI.state.rules8[PO_UI.state.rules8.length - 1].id"); pg.select_option(f'select[data-id="{rid6}"][data-f=k]', 'one')
        pid6 = ev("PO.directReports(PO_UI.state)[0].id"); pg.select_option(f'select[data-id="{rid6}"][data-f=who]', 'p:' + pid6); pg.select_option(f'select[data-id="{rid6}"][data-f=topic]', 'morale'); pg.wait_for_timeout(60)
        assert ev(f"(() => {{ const r = PO_UI.state.rules8.filter(x => x.id === '{rid6}')[0]; return r.who === 'p:{pid6}' && r.topic === 'morale'; }})()"), 'v0.8 item 7: a focus per person'
        shot('08c2-secretary-rules'); ev("PO_UI.state.rules8 = []; PO_UI.ACT.closeDlg()")
        pg.click('[data-act=addAny]'); assert count('.pick.preset') == 3, 'three presets'
        shot('08d-presets')
        pg.click('[data-act=presetOpen][data-k=ones]'); nd = ev("PO.directReports(PO_UI.state).filter(PO.working).length")
        assert count('.preset-list .row:not(.off)') == nd and count('.preset-every button') == 3 and count('.dlg .topic-chips .chip') >= 10
        pg.click('[data-act=presetTopic][data-v=morale]'); pg.click('[data-act=presetEvery][data-v="1"]'); shot('08e-preset-ones')
        pg.click('[data-act=presetBook]'); pg.wait_for_timeout(60)
        got = ev("PO_UI.state.cal.filter(b => b && b.t === 'one' && b.series && b.topic && b.topic.v === 'morale').length")
        assert ev("PO_UI.UI.dlg") is None and got >= 1 and got + ev("0") <= nd and ev("PO_UI.state.series.length") == got, f'v0.6 note 12: booked {got} of {nd}, repeating weekly with the topic'
        assert count('.cal-side .sr-row') >= got, 'they show as repeating'
        ev("(() => { const S = PO_UI.state; S.cal.forEach((b, i) => { if (b && b.t === 'one' && b.series && !PO.fixedAt(S, i)) PO.rawClear(S, i); }); S.series = []; PO_UI.render(); })()")

        # 7. run the week: it jumps to the Calendar, a panel fills day by day, and ends with the headline
        tab('dashboard'); ev("PO_UI.UI.speed = 1"); pg.click('.top [data-act=run]'); pg.wait_for_timeout(500)
        assert ev("PO_UI.UI.tab") == 'calendar' and count('.runp') == 1 and count('.runp .runbar') == 1, 'run jumps to the Calendar with the panel'
        shot('08-week-running')
        ev("PO_UI.ACT.pause()"); run_week()
        assert ev("PO_UI.UI.dlg.type") == 'week' and ev("PO_UI.UI.run") is None and count('.runp') == 0, 'v0.5.1: the week ends in a window of its own'
        assert count('.dlg .rp-tiles > div') == 4 and count('.dlg .wr-day:not(.end)') == 5 and [pg.locator('.dlg .wr-day header b').nth(i).inner_text() for i in range(5)] == ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], 'the headline, then one section a day'
        assert count('.dlg .wr-day .rp-blocks span') >= 3 and ev("PO_UI.state.feed.some(f => / for you/.test(f.x))"), 'the days list what you did, and the manager did the coaching'
        assert count('.dlg .wr-day .f-x b') >= 1, 'v0.5.1: names are bold in the report'
        # v0.5.1: an event result fills the width of the report (it used to collapse into one narrow column)
        ev("""(() => { const S = PO_UI.state; S.lastResults = [{ out: 'part', title: 'Tax audit', word: 'Partial result', fx: 'Compliance risk +4.', odds: .62, lo: .5, hi: .7, skill: 'acc', parts: [{ name: 'A B.', role: 'Leads it', lvl: 3, delta: .05 }] }]; PO_UI.render(); })()""")
        rb = pg.locator('.dlg .result.o-part').bounding_box(); h5 = pg.locator('.dlg .result.o-part h5').bounding_box(); db = pg.locator('.dlg .dlg-b').bounding_box()
        assert h5['width'] > rb['width'] * .85 and rb['width'] > db['width'] * .8 and ev("getComputedStyle(document.querySelector('.dlg .result')).display") == 'block', f'the result card uses the full width: {rb} {h5}'
        ev("PO_UI.state.lastResults = []; PO_UI.render()")
        assert ev("PO_UI.state.feed.some(f => /seeing their people/.test(f.x))") and ev("!PO_UI.state.feed.some(f => /went over their head/.test(f.x) && f.w === 1)"), 'heads-up worked: no upset'
        shot('09-week-done')
        close_week(); assert count('.runp') == 0 and ev("PO_UI.UI.dlg") is None and ev("PO_UI.UI.tab") == 'calendar' and ev("PO_UI.state.week") == 2
        pg.click('.cal-head [data-act=weekReport]'); assert ev("PO_UI.UI.dlg.type") == 'week' and count('.dlg .wr-day') >= 5, 'the report can be opened again from the Calendar'
        ev("PO_UI.ACT.closeDlg()")

        # 8. stress costs blocks: two red days cost three
        ev("(() => { const S = PO_UI.state; PO.clearWeek(S); S.people.ceo.stress = 96; for (let i = 0; i < 20; i++) PO.addBlock(S, { t: 'own', task: i % 2 ? 'clients' : 'strategy' }); PO_UI.render(); })()")
        run_week(); close_week()
        assert ev("PO_UI.state.usable") == 17, ev("PO_UI.state.usable")
        assert '/17' in pg.locator('.cal-head .pill').first.inner_text(), 'the calendar shows the smaller week'
        ev("(() => { const S = PO_UI.state; PO.clearWeek(S); for (let i = 0; i < 20; i++) PO.addBlock(S, { t: 'relax' }); PO_UI.render(); })()")
        assert ev("PO.usedBlocks(PO_UI.state)") == 17
        free = ev("PO_UI.state.cal.findIndex(b => !b)"); pg.click(f'.cal-grid [data-act=slot][data-i="{free}"]'); pg.click('[data-act=pickAct][data-k=relax]')
        assert ev("PO.usedBlocks(PO_UI.state)") == 17, 'no block past the cap'
        ev("PO_UI.ACT.closeDlg(); PO.clearWeek(PO_UI.state); PO_UI.state.people.ceo.stress = 20; PO_UI.render()"); shot('10-worn-down')

        # 9. Org Explorer: chart and list, the drawer with its slide tab, one-scroll profile
        tab('org'); assert count('[data-act=orgMode]') == 2 and count('[data-act=orgView]') == 0 and count('.ox-bar [data-act=addPosAsk]') == 0
        assert count('.drawer') == 0, 'no pane until you pick someone'
        assert ev("[...document.querySelectorAll('.division .dl')].every(e => /×\\d\\.\\d\\d/.test(e.textContent))"), 'team frames show the teamwork multiplier'
        seat = ev("PO.directReports(PO_UI.state).filter(p => PO.posOf(PO_UI.state, p).tpl !== 'secretary')[0].pos")
        if not ev(f"(() => {{ const r = document.querySelector('.box[data-id=\"{seat}\"]').getBoundingClientRect(); return r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; }})()"):
            ev("PO_UI.UI.fitted = false; PO_UI.render()"); pg.wait_for_timeout(300)
        pg.click(f'.box[data-id="{seat}"]')
        assert count('.drawer.open') == 1 and count('[data-act=profTab]') == 0 and count('.pay-top') == 1 and count('.quick .qb') == 6
        assert 'busy' not in pg.locator('.drawer .kv').last.inner_text(), 'the busy-blocks line is gone'
        shot('11-org-drawer')
        bb = pg.locator('#drawer-tab').bounding_box(); pg.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(100)
        assert count('.drawer.open') == 0 and count('#drawer-tab') == 1, 'a click on the tab closes the drawer'
        bb = pg.locator('#drawer-tab').bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx - (0 if phone else 140), cy - (160 if phone else 0), steps=5); pg.mouse.up(); pg.wait_for_timeout(100)
        assert count('.drawer.open') == 1, 'a drag on the tab opens it'
        pg.click('.drawer [data-act=tog][data-k=skOpen]'); assert count('.drawer .sk-row .dots') > 3
        if phone:
            # v0.5.1: the sheet follows the finger, stays where you leave it, opens all the way when dragged high, closes when dragged low
            def drag_tab(to_y, check=None):
                b = pg.locator('#drawer-tab').bounding_box(); x, y = b['x'] + b['width'] / 2, b['y'] + 12
                pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, (y + to_y) / 2, steps=3); pg.mouse.move(x, to_y, steps=3)
                if check: check()
                pg.mouse.up(); pg.wait_for_timeout(260)
            def mid(): assert abs(pg.locator('.drawer').bounding_box()['y'] - (500 - 12)) < 6 and count('.drawer.dragging') == 1, 'the sheet is under the finger while it moves'
            drag_tab(500, mid); d1 = pg.locator('.drawer').bounding_box(); assert abs(d1['y'] - 488) < 8 and count('.drawer.open') == 1, f'it stays where you leave it: {d1}'
            top = pg.locator('.top').bounding_box(); drag_tab(110); d2 = pg.locator('.drawer').bounding_box(); assert d2['y'] < top['y'] + top['height'] + 12, f'dragged high, it opens all the way: {d2}'
            shot('11b-org-sheet-full')
            drag_tab(790); assert count('.drawer.open') == 0 and pg.locator('.drawer').bounding_box()['height'] <= 32, 'dragged low, it closes'
            b = pg.locator('#drawer-tab').bounding_box(); pg.mouse.click(b['x'] + b['width'] / 2, b['y'] + 12); pg.wait_for_timeout(260); assert count('.drawer.open') == 1, 'a tap on the handle opens it'
            b = pg.locator('#drawer-tab').bounding_box(); pg.mouse.click(b['x'] + b['width'] / 2, b['y'] + 12); pg.wait_for_timeout(260); assert count('.drawer.open') == 0, 'and a tap closes it'
            ev("PO_UI.UI.drawer = true; PO_UI.UI.drawerH = null; PO_UI.render()")
            sb = pg.locator('.box.sel').bounding_box(); db = pg.locator('.drawer').bounding_box(); assert sb['y'] + sb['height'] <= db['y'] + 2, 'the selected box stays in view above the sheet'
        close_drawer(); pg.click('[data-act=orgMode][data-v=report]'); assert count('.hint .hb') == 4; shot('12-org-heat')  # v0.10: workload sits on the reporting layer
        pg.click('[data-act=orgMode][data-v=rel]'); assert count('[data-act=relAll]') == 2
        assert count('.cv-top .seg.eyes button svg') == 2 and pg.locator('.cv-top .seg.eyes').inner_text().strip() == '', 'v0.5.1: Show all and Hide all are icons only'
        bar = pg.locator('.ox-bar').bounding_box(); ys = ev("[...document.querySelectorAll('.ox-bar button')].map(b => Math.round(b.getBoundingClientRect().top))")
        assert len(set(ys)) == 1 and bar['height'] < 72, f'v0.5.1: the chart bar is one line: {bar} {ys}'
        if phone: assert ev("(() => { const b = document.querySelector('.ox-bar .layers button'); return getComputedStyle(b).flexDirection === 'column' && parseFloat(getComputedStyle(b).fontSize) <= 10.5; })()"), 'phone: icon on top, small text below'
        pg.click('[data-act=orgMode][data-v=report]')
        # v0.5.1: zoom with the wheel and with two fingers, under the pointer; a chart that fits is shown whole
        cvb = pg.locator('#canvas').bounding_box(); z0 = ev("PO_UI.UI.zoom")
        pg.mouse.move(cvb['x'] + cvb['width'] / 2, cvb['y'] + cvb['height'] / 2)
        for _ in range(4): pg.mouse.wheel(0, 120); pg.wait_for_timeout(30)
        z1 = ev("PO_UI.UI.zoom"); assert z1 < z0 * .7, f'the wheel zooms out: {z0} {z1}'
        fitq = ev("(() => { const cv = document.getElementById('canvas'), st = document.getElementById('stage').getBoundingClientRect(), c = cv.getBoundingClientRect(); return { fitsW: st.width + 40 <= c.width, fitsH: st.height + 70 <= c.height, l: st.left - c.left, r: c.right - st.right, t: st.top - c.top, b: c.bottom - st.bottom } })()")
        if fitq['fitsW']: assert fitq['l'] >= 0 and fitq['r'] >= 0 and abs(fitq['l'] - fitq['r']) < 3, f'a chart that fits across is centred, not cut: {fitq}'
        if fitq['fitsH']: assert fitq['t'] >= 0 and fitq['b'] >= 0, f'a chart that fits down is not cut at the bottom: {fitq}'
        for _ in range(4): pg.mouse.wheel(0, -120); pg.wait_for_timeout(30)
        assert ev("PO_UI.UI.zoom") > z1 * 1.4, 'and back in'
        zp = ev("PO_UI.UI.zoom")
        ev("""(() => { const cv = document.getElementById('canvas'), r = cv.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 3;
          const pe = (t, el, id, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
          pe('pointerdown', cv, 31, cx - 40, cy); pe('pointerdown', cv, 32, cx + 40, cy); pe('pointermove', window, 31, cx - 100, cy); pe('pointermove', window, 32, cx + 100, cy); pe('pointerup', window, 31, cx - 100, cy); pe('pointerup', window, 32, cx + 100, cy); })()""")
        zq = ev("PO_UI.UI.zoom"); assert zq > zp * 1.5 or zq >= 1.59, f'two fingers moving apart zoom in: {zp} {zq}'
        ev("""(() => { const cv = document.getElementById('canvas'), r = cv.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 3;
          const pe = (t, el, id, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
          pe('pointerdown', cv, 41, cx - 120, cy); pe('pointerdown', cv, 42, cx + 120, cy); pe('pointermove', window, 41, cx - 40, cy); pe('pointermove', window, 42, cx + 40, cy); pe('pointerup', window, 41, cx - 40, cy); pe('pointerup', window, 42, cx + 40, cy); })()""")
        assert ev("PO_UI.UI.zoom") < zq * .5, 'and together zoom out'
        for _ in range(8): pg.click('[data-act=zoom][data-v="0.87"]')
        fitq = ev("(() => { const cv = document.getElementById('canvas'), st = document.getElementById('stage').getBoundingClientRect(), c = cv.getBoundingClientRect(); return { fitsW: st.width + 40 <= c.width, l: st.left - c.left, r: c.right - st.right, t: st.top - c.top, b: c.bottom - st.bottom } })()")
        assert fitq['fitsW'] and abs(fitq['l'] - fitq['r']) < 3 and fitq['b'] >= 0 and fitq['t'] >= 0, f'zoomed out with the buttons, the whole chart is in view: {fitq}'
        shot('12b-org-zoomed-out'); ev("PO_UI.UI.fitted = false; PO_UI.render()")
        # v0.5.1: people with no team of their own stack under their manager, also when a team stands beside them
        ev("""(() => { const S = PO_UI.state, hd = PO.headPos(S, PO.unitOrder(S)[1]).id, hs = PO.headPos(S, PO.unitOrder(S)[0]).id, r = PO.addPosition(S, 'team_lead_delivery', hd);
          PO.reportsOf(S, hd).filter(id => id !== r.id).slice(0, 3).forEach(id => PO.setManager(S, id, r.id)); PO.setManager(S, r.id, hs); window.__tl = r.id; window.__hs = hs; PO_UI.UI.fitted = false; PO_UI.render(); })()""")
        lay = ev("""(() => { const S = PO_UI.state, pos = id => { const b = document.querySelector('.box[data-id="' + id + '"]'); return [parseFloat(b.style.left), parseFloat(b.style.top)]; };
          const kids = PO.reportsOf(S, window.__hs), leaves = kids.filter(id => !PO.reportsOf(S, id).length), xs = [...new Set(leaves.map(id => pos(id)[0]))], ys = [...new Set(leaves.map(id => pos(id)[1]))];
          const tl = pos(window.__tl), tk = PO.reportsOf(S, window.__tl).map(pos); return { kids: kids.length, leaves: leaves.length, cols: xs.length, rows: ys.length, tlRight: tl[0] > Math.max(...xs), teamCols: new Set(tk.map(p => p[0])).size, teamRows: new Set(tk.map(p => p[1])).size, paths: document.querySelectorAll('svg.wires path').length, seats: S.order.length - 1 }; })()""")
        assert lay['leaves'] >= 4 and lay['cols'] == -(-lay['leaves'] // 4) and lay['rows'] > 1 and lay['tlRight'], f'the people without a team stack in a block and the moved team stands beside it: {lay}'
        assert lay['teamCols'] == 1 and lay['teamRows'] == 3 and lay['paths'] == lay['seats'], f'the moved team stacks too, and every seat has its line: {lay}'
        shot('12c-org-stacked')
        pg.click('[data-act=orgMode][data-v=rel]')
        tab('roster'); ro = '.ro-cards .ro-card' if phone else '.ro-tbl tbody tr'
        assert count(ro) == ev("PO.people(PO_UI.state).filter(p => p.id !== 'ceo').length"), 'v0.9: the Roster lists everyone'
        other = ev("(() => { const p = PO.directReports(PO_UI.state)[1]; return { id: p.id, pos: p.pos }; })()"); pg.click(f'{ro}[data-id="{other["id"]}"]'); assert count('.drawer.open') == 1 and ev("PO_UI.UI.sel") == other['pos']
        shot('13-roster'); close_drawer()
        tab('org'); pg.click('[data-act=orgMode][data-v=report]')

        # 10. Recruitment: red bubble, pay against market as a bar, needed skills highlighted, the interview sum
        tab('recruit')
        assert count('.rec-top .bubble') == 1 and count('.ask-bar .dot') == count('.cand') >= 1 and count('.sk-list .sk-row.req') >= count('.cand')
        assert count('.ib-row .ib') >= 5 and '%' in pg.locator('.ib-row .pill').last.inner_text() and count('.ib-row .info-btn') == 1
        pg.click('.ib-row .info-btn'); pg.wait_for_timeout(80); assert 'Interpersonal' in pg.locator('.tip').inner_text(), 'the info button shows the sum'
        shot('14-recruitment')
        pg.click('.ib[data-act=goOrg]'); pg.wait_for_timeout(150)
        assert ev("PO_UI.UI.tab") == 'org' and count('.box.sel') == 1 and count('.box.sel.ping') == 1, 'See on the chart selects and marks the seat'
        box = pg.locator('.box.sel').bounding_box(); cv = pg.locator('#canvas').bounding_box()
        assert cv['x'] <= box['x'] and box['x'] + box['width'] <= cv['x'] + cv['width'] and cv['y'] <= box['y'], 'the seat is in view'
        st = pg.locator('#stage').bounding_box()
        if st['width'] + 40 > cv['width']: assert abs(box['x'] + box['width'] / 2 - (cv['x'] + cv['width'] / 2)) < 60, 'and when the chart is wider than the space, the seat comes to the middle'
        tab('recruit'); n0 = ev("PO_UI.state.cands.length")
        pg.click('.ib[data-act=moreCands]'); assert count('.ib[data-act=moreCands]') == 0
        cid = ev("(() => { const S = PO_UI.state, c = S.cands[0]; PO_UI.UI.recTab = PO.openKey(S, S.pos[c.forPos]); PO_UI.render(); return c.id; })()")  # v0.9: open that candidate's opening first; the page shows the first opening in seat order
        pg.click(f'.cand [data-act=book][data-cid={cid}]'); place()
        assert ev("PO_UI.state.cal.some(b => b && b.t === 'interview')")
        run_week(); close_week(); tab('recruit')
        assert ev(f"PO_UI.state.cands.find(c => c.id === '{cid}').interviewed") and ev("PO_UI.state.cands.length") > n0 - 1, 'interviewed, and more candidates arrived'
        assert count('.cand.seen .cand-flag.yes') == count('.cand.seen') >= 1 and 'Interviewed' in pg.locator('.cand.seen .cand-flag').first.inner_text() and count('.cand:not(.seen) .cand-flag.no') == count('.cand:not(.seen)'), 'v0.5.1: an interviewed candidate carries a sign'
        shot('14b-interviewed')
        hd = ev("PO.people(PO_UI.state).length"); pg.click(f'.cand [data-act=hire][data-cid={cid}]'); assert ev("PO.people(PO_UI.state).length") == hd + 1
        g = ev("PO.openings(PO_UI.state)[0]")
        if g:
            for _ in range(4):
                if count('.cand [data-act=reject]'): pg.click('.cand [data-act=reject] >> nth=0')

        # 11. Company Hub: the Off / Loose / Tight control, benefits that say what they do, drawn offices, cities that differ
        tab('company-hub'); ev("PO_UI.ACT.hubTab({v: 'policies'})")
        assert count('.card.pol') == 10 and count('.lvl3') == 4 and count('.hub-sum .hsum') >= 2
        pg.click('.lvl3 [data-act=polLevel][data-id=conduct][data-v="2"]'); assert ev("PO.pol(PO_UI.state, 'hq', 'conduct')") == 2
        pg.click('.lvl3 [data-act=polLevel][data-id=conduct][data-v="0"]'); assert ev("PO.pol(PO_UI.state, 'hq', 'conduct')") == 0
        pg.click('.lvl3 [data-act=polLevel][data-id=handover][data-v="1"]'); assert ev("PO.pol(PO_UI.state, 'hq', 'handover')") == 1
        shot('15-hub-policies')
        ev("PO_UI.ACT.hubTab({v: 'benefits'})"); pg.click('[data-act=benefit][data-id=wellness][data-v="1"]')
        assert count('.card.ben') == 8 and 'Burnout' in pg.locator('.ben-now.on').last.inner_text()
        ev("PO_UI.ACT.hubTab({v: 'practices'})"); assert count('.card.prac') == ev("PO_DATA.SKILLS.length"); shot('16-hub-practices')
        ev("PO_UI.ACT.hubTab({v: 'office'})"); assert count('.ostep.v5 svg.iso') == 3 and count('.card.up') >= 8; shot('17-hub-office')
        ev("PO_UI.ACT.hubTab({v: 'branches'})"); assert count('.city.v5') == 3 and count('.city.v5 .cf.good') == 3 and count('.city.v5 .cf.bad') == 3
        ev("PO_UI.state.cash = 6000000; PO_UI.render()"); pg.click('.city.v5 >> nth=1'); assert 'Khon Kaen' in pg.locator('.dlg h2').inner_text(); shot('18-branch-city')
        pg.click('[data-act=branchDo]'); assert ev("PO_UI.state.branch.rent") == 40000 and ev("PO_UI.state.branch.pay") == 0.92
        assert count('.hub-sum .hsum') == 5; shot('19-branch-open')
        ev("PO_UI.ACT.hubGo({tab: 'policies'})"); assert ev("PO_UI.UI.hubLoc") == 'br1' and count('.exc-line') == 10 and count('.card.pol.exc') == 0
        pg.click('.lvl3 [data-act=polLevel][data-id=overtime][data-v="2"]'); assert count('.card.pol.exc') == 1 and ev("PO.isException(PO_UI.state, 'br1', 'overtime')")
        pg.click('[data-act=polFollow][data-id=overtime]'); assert count('.card.pol.exc') == 0, 'the branch follows head office again'
        ev("PO_UI.ACT.hubLoc({v: 'hq'})")

        # 12. a manager asks for backing: you can ask for the record first
        mgr = ev("(() => { const S = PO_UI.state, p = PO.people(S).filter(x => PO.skipRisk(S, x))[0], m = PO.mgrOf(S, p); S.backlog = S.backlog.filter(x => x.kind !== 'support'); PO.pushBacklog(S, { kind: 'support', pid: m.id, pid2: p.id, what: 'raise', due: S.week + 2 }); PO_UI.render(); return m.id })()")
        pg.click('.tb.bellb'); pg.click('.bellp [data-act=logView][data-v=warning]'); assert count('.bellp [data-act=decide][data-v="2"]') == 1
        shot('20-verify-first'); pg.click('.bellp [data-act=decide][data-v="2"]')
        assert ev("PO_UI.state.backlog.some(x => x.kind === 'support' && x.verify)") and count('.bellp [data-act=decide][data-v="2"]') == 0
        # v0.5.1: a manager asks for another seat: verify first, decline or approve
        ev("(() => { const S = PO_UI.state, hp = PO.headPos(S, PO.unitOrder(S)[2]), m = PO.holder(S, hp.id); S.backlog = S.backlog.filter(x => x.kind !== 'support'); const tp = S.pos[PO.reportsOf(S, hp.id)[0]].tpl; PO.pushBacklog(S, { kind: 'support', what: 'headcount', pid: m.id, tpl: tp, seat: hp.id, due: S.week + 2 }); PO_UI.render(); })()")
        pg.click('.bellp [data-act=logView][data-v=warning]')
        assert count('.bellp .bl-card.dec') == 1 and 'asks for another' in pg.locator('.bellp .bl-card.dec h4').inner_text() and count('.bellp .bl-card.dec [data-act=decide]') == 3
        shot('20b-seat-request'); n_pos = ev("PO_UI.state.order.length")
        pg.click('.bellp .bl-card.dec [data-act=decide][data-v="1"]'); pg.wait_for_timeout(80)
        assert ev("PO_UI.state.order.length") == n_pos + 1 and ev("(() => { const S = PO_UI.state, q = S.pos[S.order[S.order.length - 1]]; return q.relief === 1 && q.tasks.length === 0 && q.reliefTasks.length >= 1 && S.cands.some(c => c.forPos === q.id); })()"), 'approved: a seat with no work until it is filled, and candidates for it'
        # v0.6 note 4: a people case: three answers on the card
        ev("(() => { const S = PO_UI.state; S.backlog = S.backlog.filter(x => x.kind !== 'support'); const p = PO.people(S).filter(x => x.id !== 'ceo' && PO.working(x) && x.status === 'active' && !PO.posOf(S, x).isMgr)[0]; window.__c4 = PO.makeCase(S, 'family', p).id; window.__p4 = p.id; PO_UI.render(); })()")
        pg.click('.bellp [data-act=logView][data-v=warning]')
        assert count('.bellp .bl-card.case') == 1 and count('.bellp .bl-card.case [data-act=caseDo]') == 3 and 'family emergency' in pg.locator('.bellp .bl-card.case h4').inner_text()
        shot('20c-people-case')
        pg.click('.bellp .bl-card.case [data-act=caseDo][data-c=approve]'); pg.wait_for_timeout(60)
        assert count('.bellp .bl-card.case') == 0 and ev("PO_UI.state.people[window.__p4].offWhy") == 'family' and not ev("PO.working(PO_UI.state.people[window.__p4])"), 'v0.6 note 4: answered, and they are away'
        ev("(() => { const p = PO_UI.state.people[window.__p4]; p.sick = 0; delete p.offWhy; PO_UI.render(); })()")
        # v0.6 note 14: a training request: approve, coaching instead, or decline
        ev("(() => { const S = PO_UI.state; const p = PO.people(S).filter(x => x.id !== 'ceo' && PO.working(x) && x.status === 'active' && !PO.posOf(S, x).isMgr)[1]; window.__p14 = p.id; PO.makeTrain(S, p, false); PO_UI.render(); })()")
        assert count('.bellp .bl-card.train') == 1 and count('.bellp .bl-card.train [data-act=trainDo]') == 3 and 'asks to go on a' in pg.locator('.bellp .bl-card.train h4').inner_text()
        shot('20d-training-request'); c0 = ev("PO_UI.state.cash")
        pg.click('.bellp .bl-card.train [data-act=trainDo][data-c=approve]'); pg.wait_for_timeout(60)
        assert count('.bellp .bl-card.train') == 0 and ev("PO_UI.state.cash") < c0 and ev("PO_UI.state.people[window.__p14].trainWk") == ev("PO_UI.state.week + 1"), 'v0.6 note 14: approved, paid, the course is next week'
        # a problem: one window to hand it over, whichever kind it is
        ev("(() => { const S = PO_UI.state; PO.log(S, 'bad', 'Delivery: 5 of 30 tasks failed.'); PO_UI.render(); })()")
        pg.click('.bellp [data-act=logView][data-v=problem]'); assert count('.bellp .feed [data-act=fixAsk]') >= 1
        pg.click('.bellp .feed [data-act=fixAsk] >> nth=0'); assert 'Who takes this on?' in pg.locator('.dlg h2').inner_text() and count('.dlg .row[data-act=fixAssign]') >= 3
        shot('21-who-takes-this'); pg.click('.dlg .row[data-act=fixAssign] >> nth=0'); assert ev("PO_UI.state.fixes.length") >= 1
        if count('.bellp'): pg.click('.tb.bellb')

        # 13. Results: two charts, the months, one log with the same four views
        tab('results'); assert count('svg.chart') + count('.page .empty') >= 2 and count('.log-card .lv-tabs button') == 4 and count('[data-act=logFilter]') == 0 and count('[data-act=resTab]') == 0
        pg.click('.log-card [data-act=lv][data-v=people]'); assert ev("PO_UI.UI.lv") == 'people'
        feed_ok = ev("[...document.querySelectorAll('.feed li')].every(li => li.querySelector('.f-ic svg'))"); assert feed_ok, 'every log line has its sign'
        assert count('.feed li .f-x b') >= 3 and ev("(() => { const S = PO_UI.state, names = new Set(PO.people(S).map(p => p.name)); return [...document.querySelectorAll('.feed li .f-x b')].some(b => names.has(b.textContent)); })()"), 'v0.5.1: people are bold in the log'
        shot('22-results')
        assert count('.log-card .who-pos') >= 1, 'v0.7 item 2: names in the log carry their position'
        # v0.7 item 3: one save point: save, go back to it, delete it
        if phone: ev("PO_UI.UI.dlg = { type: 'more' }; PO_UI.render()"); pg.click('.dlg .more-list [data-act=saveMenu]')
        else: ev("PO_UI.UI.dlg = { type: 'saveMenu' }; PO_UI.render()")
        assert count('.dlg .save-box') == 1; pg.click('.dlg [data-act=saveGame]'); pg.wait_for_timeout(60)
        sv_w = ev("PO_UI.readSave() && PO_UI.readSave().week"); assert sv_w == ev("PO_UI.state.week"), 'v0.7 item 3: saved'
        c3 = ev("PO_UI.state.cash"); ev("PO_UI.state.cash = 12345; PO_UI.render()")
        ev("PO_UI.UI.dlg = { type: 'saveMenu' }; PO_UI.render()")
        pg.click('.dlg [data-act=saveLoadAsk]'); pg.click('.dlg [data-act=saveLoad]'); pg.wait_for_timeout(60)
        assert ev("PO_UI.state.cash") == c3 and ev("PO_UI.UI.dlg") is None, 'v0.7 item 3: back to the save'
        ev("PO_UI.UI.dlg = { type: 'saveMenu' }; PO_UI.render()"); pg.click('.dlg [data-act=saveDelAsk]'); pg.click('.dlg [data-act=saveDel]'); pg.wait_for_timeout(60)
        assert ev("PO_UI.readSave()") is None, 'v0.7 item 3: deleted'
        if phone: tab('dashboard'); assert count('.bt-item[data-g=company]') == 1, 'v0.9: Company (with Clients) is on the phone bar'; pg.click('.bt-item[data-act=more]'); assert count('.more-list .side-item') == 4; ev("PO_UI.ACT.closeDlg()")
        if not phone: assert count('.side-foot [data-act=saveMenu]') == 1
        tab('results')
        # v0.6 note 9: your decisions, with game time and real time, and a CSV
        nj = ev("PO_UI.state.journal.filter(j => !j.skip10).length"); kinds = ev("[...new Set(PO_UI.state.journal.map(j => j.k))]")  # v0.10: choices undone within the day are netted and not listed
        assert count('.jr-card') == 1 and count('.jr-row') == min(40, nj) and nj >= 3 and len(kinds) >= 2, f'v0.6 note 9: the journal shows: {nj} {kinds}'
        assert ev("PO_UI.state.journal.some(j => j.at && j.tk != null)"), 'v0.6 note 9: real clock time and seconds to decide are kept'
        pg.click('.jr-card [data-act=jrKind][data-v="Your week"]'); pg.wait_for_timeout(60)
        assert count('.jr-row') >= 1 and ev("[...document.querySelectorAll('.jr-row .jr-k')].every(e => e.textContent === 'Your week')"), 'v0.6 note 9: filter by kind'
        pg.click('.jr-card [data-act=jrKind][data-v=""]')
        with pg.expect_download() as dl9: pg.click('.jr-card [data-act=jrCsv]')
        csv9 = open(dl9.value.path(), encoding='utf-8-sig').read().splitlines()
        assert dl9.value.suggested_filename.endswith('.csv') and csv9[0].startswith('entry,game_week,game_day,kind,decision') and len(csv9) == ev("PO_UI.state.journal.length") + 1, f'v0.6 note 9: the CSV {dl9.value.suggested_filename} {len(csv9)} {nj}'  # the CSV stays the raw log, every line
        pg.click('.jr-card [data-act=jrView]'); assert count('.dlg textarea.jr-csv') == 1 and count('.dlg [data-act=jrCopy]') == 1, 'v0.6 note 9: copy as text'; ev("PO_UI.ACT.closeDlg()")
        assert ev("(() => { const g = document.querySelector('.page'); return g.scrollWidth <= g.clientWidth + 1; })()"), 'v0.6 note 9: nothing scrolls sideways'
        ev("document.querySelector('#the-journal').scrollIntoView()"); shot('22b-journal')

        # v0.9: the Clients page holds the clients and the flow; team directions sit on the Dashboard
        tab('clients'); n_act = ev("PO.activeClients(PO_UI.state).length")
        assert count('.flow9') == 1 and count('.cl-row') == n_act and count('.dir-row') == 0 and count('.cap-team') == 0, 'v0.9: the Clients page'
        assert count('.bt-item.on[data-g=company]' if phone else '.side-item.on[data-g=company]') == 1, 'v0.6 note 8: the nav shows where you are'
        assert ev("(() => { const g = document.querySelector('.page'); return g.scrollWidth <= g.clientWidth + 1; })()"), 'v0.6 note 8: nothing scrolls sideways'
        shot('21c-clients')
        tab('dashboard'); di = ev("PO.DIR_TEAMS.indexOf('sales')")
        hd = ev("(() => { const p = PO.dirHead(PO_UI.state, 'sales'); return p ? p.id : null; })()")
        cur = ev("PO_UI.state.dirs.sales.v"); alt = 'bigger' if cur != 'bigger' else 'new'
        tr0 = ev(f"(() => {{ const p = PO_UI.state.people['{hd}']; return p ? [p.trustCeo, p.stress] : null; }})()") if hd else None
        pg.click('.dir9 [data-act=dirOpen][data-d=sales]'); pg.click(f'.dlg [data-act=dirPick9][data-v={alt}]'); pg.wait_for_timeout(60)
        assert ev("PO_UI.state.dirs.sales.by") == 'you' and ev("PO_UI.state.dirs.sales.v") == alt and 'Your call' in pg.locator('.dir9 .dir9-row').nth(di).inner_text(), 'v0.6 note 8: you overrule the head (from the Dashboard)'
        if hd:
            tr1 = ev(f"[PO_UI.state.people['{hd}'].trustCeo, PO_UI.state.people['{hd}'].stress]")
            assert tr1[0] < tr0[0] or tr1[1] > tr0[1], 'v0.6 note 8: the head minds (trust, or stress if krengjai)'
            shot('21b-dashboard-overrule')
            pg.click('.dir9 [data-act=dirOpen][data-d=sales]'); pg.click('.dlg [data-act=dirPick9][data-v=head]'); pg.wait_for_timeout(60)
            assert ev("PO_UI.state.dirs.sales.by") == 'head' and 'Your call' not in pg.locator('.dir9 .dir9-row').nth(di).inner_text(), 'v0.6 note 8: hand it back'
        assert count('.stat[data-k=accounts]') == 1 and str(n_act) in pg.locator('.stat[data-k=accounts] .stat-v').inner_text(), 'v0.9: the Clients tile counts clients'
        # v0.7 item 10: the share your heads carry, and the objective
        if ev("(PO_UI.state.deleg || []).some(d => d.heads + d.you > 0)"): assert count('.card.needs .heads-share') == 1, 'v0.7 item 10: the share your heads handled'
        ev("PO_UI.UI.dlg = { type: 'objective' }; PO_UI.render()"); assert count('.dlg [data-act=objPick]') == 6 and count('.dlg [data-act=objPick][data-id=runs]') == 1, 'v0.7 item 10: Runs without you'; ev("PO_UI.ACT.closeDlg()")
        # v0.7 items 7 and 8: after a few weeks the heads have reported in the management meeting
        assert ev("PO_UI.state.feed.some(f => f.meet)"), 'v0.7 item 8: the management meeting reported'
        mv = pg.locator('.stat', has_text='Morale').first
        if ev("!!PO.dirHead(PO_UI.state, 'hr')"): assert mv.locator('.stat-v').inner_text() != '?' and 'week' in mv.inner_text(), 'v0.7 item 7: morale as reported, with its week'
        # v0.7 item 9: a head handles their team's issue, or passes it up with a tag
        ev("(() => { const S = PO_UI.state, h = PO.dirHead(S, 'delivery'); if (!h) return; const m = PO.deptMembers(S, 'delivery').filter(x => x !== h && PO.working(x) && x.status === 'active')[0]; h.skills.dec = { l: 5, xp: 0 }; h.traits = ['friendly']; for (let i = 0; i < 6; i++) PO.pushBacklog(S, { kind: 'pay', pid: m.id, due: S.week + 3 }); PO.delegateWeek(S); h.skills.dec = { l: 0, xp: 0 }; PO.pushBacklog(S, { kind: 'pay', pid: m.id, due: S.week + 3 }); const x = S.backlog[S.backlog.length - 1]; x.esc = h.id; PO_UI.render(); })()")
        if ev("!!PO.dirHead(PO_UI.state, 'delivery')"):
            assert ev("PO_UI.state.feed.some(f => /Your heads handled/.test(f.x))"), 'v0.7 item 9: you are told what your heads handled'
            assert ev("PO_UI.state.backlog.some(x => x.esc && /passed up by/.test(PO.backlogTitle(PO_UI.state, x)))"), 'v0.7 item 9: what comes up says who passed it'
        # v0.7 item 5: a temporary seat, the reminder, and the end of a contract
        ev("PO_UI.ACT.addPosAsk()"); pg.select_option('.dlg select[data-f=term]', '6'); assert count('.dlg .note') >= 1; pg.click('.dlg [data-act=addPosDo]'); pg.wait_for_timeout(60)
        q5 = ev("PO_UI.state.order.filter(x => PO_UI.state.pos[x].term === 6).pop()"); assert q5, 'v0.7 item 5: a 6-month seat is open'
        tab('recruit'); ev(f"(() => {{ const g = PO.openings(PO_UI.state).filter(o => o.seats.indexOf('{q5}') >= 0)[0]; PO_UI.UI.recTab = g.key; PO_UI.UI.recSeat = PO_UI.UI.recSeat || {{}}; PO_UI.UI.recSeat[g.key] = '{q5}'; PO_UI.render(); }})()")
        assert count('.rec-term button') == 4 and pg.locator('.rec-term button[aria-pressed=true]').inner_text() == '6 months', 'v0.7 item 5: the seat shows its contract'
        p5 = ev(f"(() => {{ const S = PO_UI.state, c = S.cands.filter(x => x.forPos === '{q5}')[0]; if (!c) return null; c.interviewed = true; const r = PO.hire(S, c.id, '{q5}'); PO.deptMembers(S, 'hr').forEach(h => h.skills.pln = {{ l: 4, xp: 0 }}); const p = S.people[r.pid], w = S.week; S.week = p.contract.end - 4; PO.contractWeek(S); S.week = w; PO_UI.UI.bell = true; PO_UI.UI.logView = 'warning'; PO_UI.render(); return p.id; }})()")
        if p5:
            assert count('.bellp .bl-card.contract') >= 1, 'v0.7 item 5: HR reminds you'
            shot('21d-contract-card'); pg.locator('.bellp .bl-card.contract [data-c=perm]').first.click(); pg.wait_for_timeout(60)
            assert ev(f"!PO_UI.state.people['{p5}'].contract"), 'v0.7 item 5: made permanent from the card'
        ev("PO_UI.UI.bell = false; PO_UI.render()")

        # 14. payroll at week 4: a thin window with one decision
        ev("(() => { const S = PO_UI.state; let g = 0; while (!S.over && !(S.payrun && !S.payrun.approved) && g++ < 60) { const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.render(); })()")
        assert ev("!!(PO_UI.state.payrun && !PO_UI.state.payrun.approved)"), 'payroll came up'
        ev("PO_UI.ACT.payOpen()"); assert count('.dlg .pay-line') == 1 and count('.dlg [data-act=payCheck]') == 1 and count('.dlg [data-act=payApprove]') == 1 and count('.dlg .grid.g3') == 0
        shot('23-payroll')
        # v0.6 note 7: you check it yourself, and it is approved when the week closes
        pm = ev("PO_UI.state.payrun.month"); tab('calendar'); ev("PO_UI.ACT.payOpen()"); pg.click('.dlg [data-act=payCheck]'); place(0); pg.wait_for_timeout(80)
        assert ev("PO_UI.state.payrun.checked") and not ev("PO_UI.state.payrun.approved") and count('.dlg .pay-auto') == 1, 'checked: the window says it will be approved at the end of the week'
        shot('23b-payroll-checked'); ev("PO_UI.ACT.closeDlg()")
        ev("(() => { const S = PO_UI.state, w = S.week; let g = 0; while (!S.over && S.week === w && g++ < 12) { const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.render(); })()")
        assert ev("PO_UI.state.feed.some(f => f.x.indexOf('Payroll for month %s is approved on your line-by-line check') === 0)" % pm) and not ev("PO_UI.state.feed.some(f => /everyone was paid late/.test(f.x) && f.w >= PO_UI.state.week - 1)"), 'approved on your check, nobody paid late'

        # 15. auto-run a few weeks through the screen, then to the end of the year in the engine
        ev("PO_UI.UI.auto = true; PO_UI.UI.speed = 4"); pg.click('.top [data-act=run]')
        w0 = ev("PO_UI.state.week")
        for _ in range(200):
            pg.wait_for_timeout(120)
            if ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'urgent': ev("PO_UI.UI.dlg.mode = 'attend'; PO_UI.ACT.urgent()")
            if ev("PO_UI.state.week") >= w0 + 3 or ev("!PO_UI.UI.running && !!PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'week'"): break
        ev("PO_UI.ACT.pause(); PO_UI.UI.auto = false; PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.render()")
        assert ev("PO_UI.state.week") > w0, 'auto-run moved on'
        for t in ['dashboard', 'calendar', 'org', 'roster', 'recruit', 'clients', 'policies', 'office', 'company-hub', 'results']: tab(t)
        ev("(() => { const S = PO_UI.state; let g = 0; while (!S.over && g++ < 400) { const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = { type: 'over' }; PO_UI.render(); })()")
        assert ev("!!PO_UI.state.over") and count('.dlg .obj-card') == 1 and count('.dlg .obj-scores') == 1
        shot('24-game-over'); ev("PO_UI.ACT.closeDlg()")
        tab('dashboard'); assert count('.dir9 [data-act=dirOpen]') == 4 and count('.dir9 [data-act=dirOpen]:disabled') == 4, 'v0.6 note 8: no directions once the year is over'
        for t in ['dashboard', 'calendar', 'org', 'roster', 'recruit', 'clients', 'policies', 'office', 'company-hub', 'results']: tab(t)
        shot('25-dashboard-end')
        tab('results'); assert count('#the-report .rp9-map') == 0 and count('#the-report .b10-r[data-act=rp10Subj]') == 8 and count('#the-report .rp9-lens') == 6 and 'full' in pg.locator('#the-report .pill').first.inner_text().lower(), 'v0.9: a full read after the year, six lenses (v0.10: the board by subject replaces the map)'
        shot('26-report-year')
        txt = ev("document.body.innerText"); assert '—' not in txt and '–' not in txt, 'no long dashes on screen'
        br.close()


def run8(width=1440, height=900, tag='desk8'):
    """v0.8 checks on the real start (a fresh page, no legacy flag)."""
    jspdf = (ROOT / 'test' / 'fixtures' / 'jspdf-4.2.1.umd.min.js').read_text()
    def route(r):
        u = r.request.url
        if u.startswith('file:'): r.continue_()
        elif u == 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js': r.fulfill(status=200, content_type='application/javascript', body=jspdf)  # the same file cdnjs serves, kept offline
        else: r.abort()
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        pg = br.new_context(viewport={'width': width, 'height': height}, accept_downloads=True).new_page()
        pg.route('**/*', route)
        pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append(f'[{tag}] console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::' not in m.text else None)
        pg.add_init_script("window.PO_NO_LOGIN = true;")
        if SEED: pg.add_init_script(f"window.__rnd = Math.random; Math.random = () => {int(SEED)} / 2147483647;")
        pg.goto(URL); pg.wait_for_selector('.app'); pg.evaluate("if (window.__rnd) Math.random = window.__rnd")  # the seed is drawn at start; a constant Math.random breaks the PDF library's handler ids
        phone = width < 900
        print(f'[{tag}] game seed', pg.evaluate("PO_UI.state.seed"), flush=True)
        def shot(n): pg.wait_for_timeout(260); pg.screenshot(path=str(SHOTS / f'{tag}-{n}.png'))
        def ev(js): return pg.evaluate(js)
        def tab(t): ev(f"PO_UI.ACT.tab({{tab: '{t}'}})"); pg.wait_for_timeout(100)
        def count(sel): return pg.locator(sel).count()
        # items 2 and 3: choose the length; an assessment of 15 minutes
        assert ev("PO_UI.UI.dlg.type") == 'setup' and count('.setup-card') == 3, 'three ways to play'
        pg.click('[data-act=closeDlg]'); assert ev("PO_UI.UI.dlg.type") == 'setup', 'the choice cannot be skipped'
        pg.click('[data-act=setupPick][data-v=a]'); assert count('[data-act=setupMin]') == 2 and count('[data-act=setupMin][aria-pressed=true]') == 1
        pg.click('[data-act=setupMin][data-v="15"]'); shot('00-setup'); pg.click('[data-act=setupGo]')
        assert ev("PO_UI.state.len") == 12 and ev("PO_UI.state.assess.min") == 15
        assert ev("PO_UI.UI.dlg.type") == 'tut'; ev("PO_UI.ACT.tutSkip()")
        assert ev("PO_UI.UI.dlg.type") == 'objective' and count('[data-act=objPick]') == 5 and count('[data-act=objPick][data-id=branch]') == 0, 'five objectives, no branch'
        assert '1.65M' in pg.locator('[data-act=objPick][data-id=revenue]').inner_text(), 'twelve-week target'
        pg.wait_for_timeout(1500); assert ev("PO_UI.state.assess.used") == 0, 'the clock waits for the objective'
        pg.click('[data-act=objPick][data-id=cash]'); assert ev("PO_UI.UI.dlg.type") == 'commit9' and 'this quarter' in pg.locator('.commit9 h2').inner_text()
        pg.wait_for_timeout(1500); assert ev("PO_UI.state.assess.used") == 0, 'v0.9: the clock waits for the commitment screen'
        shot('01b-commit'); pg.click('[data-act=commit9]'); pg.wait_for_timeout(2300)
        assert ev("PO_UI.state.assess.used") >= 1000 and count('.as-clock') == 1 and '14:5' in pg.locator('.as-clock').inner_text(), 'the clock runs: ' + pg.locator('.as-clock').inner_text()
        assert 'of 12' in pg.locator('.clock').text_content()
        # item 9: the icons: one drawing per name; the tutorial uses the game's icons
        assert ev("(() => { const IC = PO_UI.IC, M = PO_ICONS.map, by = {}; Object.keys(IC).forEach(k => (by[IC[k]] = by[IC[k]] || []).push(k)); return Object.values(by).every(ks => ks.length < 2 || (M[ks[0]] && ks.every(k => M[k] === M[ks[0]]))); })()"), 'no two concepts share a drawing (v0.10: two keys may name one shared concept, such as export)'
        assert ev("PO_UI.TUT8.length") == 7 and 'cohesion' in ev("PO_UI.TUT8.map(t => t.t.toLowerCase()).join(' ')"), 'seven cards, cohesion among them'
        # item 1: a smaller start
        assert ev("PO.people(PO_UI.state).filter(p => p.id !== 'ceo').length") == 10, 'ten people'
        assert ev("PO_UI.state.cash") == 1500000, 'cash 1.5M'
        tab('org'); pg.wait_for_timeout(300)
        assert count('.org-canvas .box.vacant') == 2 or count('.box.vacant') == 2, 'two open seats on the org chart'
        assert count('.flag.out') >= 2 or phone, 'contract flags on the chart'
        shot('01-org')
        tab('clients'); assert ev("PO.activeClients(PO_UI.state).length") == 4 and count('.cl-row') >= 4, 'four clients'
        tab('recruit'); assert ev("Object.keys(PO_UI.state.pos).filter(k => k !== 'ceo' && !PO_UI.state.pos[k].holder).every(k => PO_UI.state.cands.some(c => c.forPos === k))"), 'candidates for both open seats'
        shot('02-recruit')
        tab('dashboard'); shot('03-dashboard')
        # item 3: time runs out; play goes on, not counted
        ev("PO_UI.state.assess.used = 15 * 60000 - 1200"); pg.wait_for_timeout(2600)
        assert ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'timeup' and ev("PO_UI.state.assess.end.week") == 1, 'time is up'
        shot('04-timeup'); pg.click('.dlg-f .btn:not(.primary)')
        assert 'Ended' in pg.locator('.as-clock').inner_text()
        # item 5: letting someone go: what the law says, and the choice
        pid = ev("PO.people(PO_UI.state).filter(p => p.id !== 'ceo' && !p.contract && !PO.posOf(PO_UI.state, p).isMgr)[0].id")
        ev(f"PO_UI.state.people['{pid}'].tenure = 60; PO_UI.ACT.fireAsk({{pid: '{pid}'}})")
        assert count('.lg-terms tr') == 4 and '90 days' in pg.locator('.lg-terms').inner_text() and 's.17' in pg.locator('.lg-terms').inner_text(), 'severance and notice shown'
        assert count('[data-act=fireDo][data-how=nopay]') == 1 and count('[data-act=fireDo][data-how=pay]') == 1, 'pay or not'
        shot('05-letgo'); cash0 = ev("PO_UI.state.cash"); pg.click('[data-act=fireDo][data-how=pay]')
        assert ev(f"PO_UI.state.people['{pid}'].status") == 'gone' and ev("PO_UI.state.cash") < cash0 and ev("PO_UI.state.letgo.length") == 1, 'let go and paid'
        # item 6: movement lines in the log, with a filter
        ev("PO_UI.UI.bell = true; PO_UI.UI.logView = 'people'; PO_UI.render()")
        assert count('.mv-chips .chip') == 2 and count('.f-move.mv-letgo') == 1, 'the let-go is a movement line'
        pg.click('.mv-chips [data-v="1"]'); assert count('.feed li') == count('.feed li.f-move') >= 1, 'movements only'
        assert 'let go' in pg.locator('.f-move .mv-tag').first.inner_text().lower() and count('.f-move .mv-seat') >= 1
        shot('06-movements'); ev("PO_UI.UI.bell = false; PO_UI.UI.mvOnly = false; PO_UI.render()")
        # item 7: tell the Secretary what you want; one tap books the week
        ev("(() => { const S = PO_UI.state, r = PO.addPosition(S, 'secretary', 'ceo'), c = S.cands.filter(x => x.forPos === r.id)[0]; c.interviewed = true; const hd = PO.hire(S, c.id, r.id); S.people[hd.pid].sick = 0; delete S.people[hd.pid].offWhy; /* v0.10: a hire starts the week after; this check needs the Secretary at work now */ PO.secretary(S).ramp = 0; for (let i = 0; i < 20; i++) if (S.cal[i] && !PO.fixedAt(S, i)) PO.rawClear(S, i); PO_UI.render(); })()")
        tab('calendar'); assert count('[data-act=boardOpen]') >= 1, 'a Secretary button on the calendar'
        pg.click('.top-gap ~ [data-act=boardOpen], [data-act=boardOpen] >> nth=0')
        assert count('.rule-row') == 2, 'two likely picks to start'
        pg.click('[data-act=ruleAdd]'); assert count('.rule-row') == 3
        rid = ev("PO_UI.state.rules8[2].id")
        pg.select_option(f'select[data-id="{rid}"][data-f=team]', 'delivery'); pg.select_option(f'select[data-id="{rid}"][data-f=groups]', '2')
        assert ev("PO_UI.state.rules8[2].team") == 'delivery' and 'heads-up' in pg.locator('.rule-row >> nth=2').inner_text()
        r0 = ev("PO_UI.state.rules8[1].id"); pg.select_option(f'select[data-id="{r0}"][data-f=n]', '3'); pg.select_option(f'select[data-id="{r0}"][data-f=day]', 'any')
        shot('07-secretary'); pg.click('[data-act=ruleBook]')
        assert ev("PO_UI.UI.tab") == 'calendar' and ev("PO_UI.state.cal.filter(b => b && b.t === 'relax').length") == 3 and ev("PO_UI.state.cal.filter(b => b && b.t === 'coffee' && b.sec).length") >= 1, 'booked from the rules'
        shot('08-booked')
        # item 8: the decision report on Results; the clock ran out in week 1, so not enough to read; the PDF still comes out
        tab('results'); assert count('#the-report') == 1 and count('#the-report .ob9-t') >= 4 and 'not enough' in pg.locator('#the-report .pill').first.inner_text().lower(), 'the report, what happened only'
        assert count('#the-report .rp-map') == 0 and count('#the-report .rp9-lens') == 0, 'no map and no lenses before week 5'
        shot('09-report')
        with pg.expect_download(timeout=20000) as dl:
            pg.click('[data-act=rpPdf]')
        pdfp = SHOTS / f'{tag}-report.pdf'; dl.value.save_as(str(pdfp)); assert pdfp.read_bytes()[:5] == b'%PDF-' and ev("PO_UI.UI.lastPdf8.pages") >= 2, 'a real PDF'
        #V8-BROWSER
        txt = ev("document.body.innerText"); assert '—' not in txt and '–' not in txt, 'no long dashes on screen'
        br.close()


def run9(width=1440, height=900, tag='desk9'):
    """v0.9 checks on the real start."""
    jspdf = (ROOT / 'test' / 'fixtures' / 'jspdf-4.2.1.umd.min.js').read_text()
    def route(r):
        u = r.request.url
        if u.startswith('file:'): r.continue_()
        elif u == 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js': r.fulfill(status=200, content_type='application/javascript', body=jspdf)
        else: r.abort()
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        pg = br.new_context(viewport={'width': width, 'height': height}, accept_downloads=True).new_page()
        pg.route('**/*', route)
        pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append(f'[{tag}] console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::' not in m.text else None)
        pg.add_init_script("window.PO_NO_LOGIN = true;")
        if SEED: pg.add_init_script(f"window.__rnd = Math.random; Math.random = () => {int(SEED)} / 2147483647;")
        pg.goto(URL); pg.wait_for_selector('.app'); pg.evaluate("if (window.__rnd) Math.random = window.__rnd")  # the seed is drawn at start; a constant Math.random breaks the PDF library's handler ids
        phone = width < 900
        print(f'[{tag}] game seed', pg.evaluate("PO_UI.state.seed"), flush=True)
        def shot(n): pg.wait_for_timeout(260); pg.screenshot(path=str(SHOTS / f'{tag}-{n}.png'))
        def ev(js): return pg.evaluate(js)
        def tab(t): ev(f"PO_UI.UI.dlg = null; PO_UI.ACT.tab({{tab: '{t}'}})"); pg.wait_for_timeout(100)
        def count(sel): return pg.locator(sel).count()
        pg.click('[data-act=setupPick][data-v=q]'); pg.click('[data-act=setupGo]'); ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=people]'); pg.click('[data-act=commit9]')
        # A1: the menu
        if not phone: assert count('.side-list .side-item') == 5, 'five menu items'
        else: assert count('.bottom .bt-item') == 5 and 'More' in pg.locator('.bottom .bt-item').nth(4).inner_text(), 'phone bar: four and More'
        pg.click('[data-act=navGroup][data-g=people] >> visible=true'); assert ev("PO_UI.UI.tab") == 'org' and count('.subnav .sn-item') == 3, 'People opens Org Explorer with its sub-menu'
        assert count('.view-sw') == 0 and ev("PO_UI.UI.orgView") == 'chart', 'Org Explorer is the chart only'
        pg.click('.subnav [data-tab=roster]'); assert count('.subnav .sn-item.on[data-tab=roster]') == 1
        n = ev("PO.people(PO_UI.state).filter(p => p.id !== 'ceo').length")
        assert (count('.ro-tbl tbody tr') if not phone else count('.ro-cards .ro-card')) == n, 'one roster row per person'
        assert count('.cap-card') == 1, 'capacity sits on the Roster'
        shot('01-roster')
        pg.click('.subnav [data-tab=recruit]'); assert ev("PO_UI.UI.tab") == 'recruit'
        pg.click('[data-act=navGroup][data-g=company] >> visible=true'); assert ev("PO_UI.UI.tab") == 'clients' and [x.strip() for x in pg.locator('.subnav .sn-item').all_inner_texts()] == ['Clients', 'Policies', 'Office'], 'Company: Clients first'
        pg.click('.subnav [data-tab=policies]'); assert count('[data-act=hubTab]') == 3, 'Policies, Benefits, Practices'
        pg.click('.subnav [data-tab=office]'); assert count('[data-act=hubTab]') == 2, 'Office and systems, Branches'
        ev("PO_UI.ACT.tab({tab: 'company-hub', sub: 'benefits'})"); assert ev("PO_UI.UI.tab") == 'policies', 'old links land in the right part'
        if phone:
            pg.click('.bottom [data-act=more]'); assert count('.more-list .side-item') == 4, 'More: Results, Save point, Tutorial, New game'; ev("PO_UI.ACT.closeDlg()")
        # A3: Clients and Workload tiles can be a focus; team directions on the Dashboard
        tab('dashboard'); assert count('.stat[data-k=accounts]') == 1 and count('.stat[data-k=workload]') == 1, 'Clients and Workload tiles'
        pg.click('.stat[data-k=workload]'); assert 'workload' in ev("PO_UI.state.focus"), 'Workload is a focus'
        assert count('.dir9 .dir9-row') == 4, 'one direction line per team'
        pg.locator('.dir9 [data-act=dirOpen]').first.click(); assert count('.dir9-opt') == 3
        pg.locator('.dir9-opt:not(.on)').first.click(); assert 'Your call' in pg.locator('.dir9 .dir9-row').first.inner_text(), 'overruled from the Dashboard'
        shot('02-dashboard')
        # A4: Clients: the clients and one flow; no directions or capacity there
        tab('clients'); assert count('.flow9 .fl9-st') == 4 and count('.fl9-tank') == 1, 'lead to delivered'
        assert count('.dir-card') == 0 and count('.cap-card') == 0 and count('.deliv-card') == 0 and count('.cl-card') == 1, 'only clients and the flow'
        shot('03-clients')
        # A5: walk the floor: one whole-office walk while the office is Small
        tab('calendar'); pg.click('[data-act=addAny]'); pg.click('.pick[data-k=walk]')
        assert count('.dlg [data-act=pickVal][data-f=dept]') == 1 and 'Whole office' in pg.locator('.dlg [data-act=pickVal][data-f=dept]').first.inner_text(), 'one walk in a small office'
        ev("PO_UI.ACT.closeDlg()")
        # B1: a warning in the bell: the symptom, a way to look, a way to hand it on
        ev("(() => { const S = PO_UI.state; PO.dealWarn9(S, 'output'); PO_UI.render(); })()")
        ev("PO_UI.UI.bell = true; PO_UI.UI.logView = 'warning'; PO_UI.render()")
        assert count('.bellp .warn9-card') >= 1 and count('.bellp .warn9-card [data-act=book]') >= 1, 'B1: a warning card with a way to look into it'
        shot('04-warning')
        if count('.bellp .warn9-card [data-act=handWarn9]'):
            pg.locator('.bellp .warn9-card [data-act=handWarn9]').first.click(); pg.wait_for_timeout(80)
            assert ev("PO.r9(PO_UI.state).warn.some(w => w.out === 'handed')"), 'B1: handed to the head'
        ev("PO_UI.UI.bell = false; PO_UI.render()")
        # B3 and B4: the Runs-without-you gauge and the Skills tile
        tab('dashboard'); assert count('.gauge9') == 1 and count('.stat[data-k=skills]') == 1, 'B3/B4: gauge and skills tile'
        pg.click('.stat[data-k=skills]'); assert 'skills' in ev("PO_UI.state.focus"), 'B4: Skills is a focus'
        # the Policies page is noted when it is opened; Auto marks the weeks it runs
        tab('policies'); assert ev("Object.keys(PO.r9(PO_UI.state).pol).length") >= 1, 'B1: a policy page seen is recorded'
        ev("PO_UI.ACT.auto()"); assert ev("PO_UI.state.auto9") == 1; ev("PO_UI.ACT.auto()"); assert ev("PO_UI.state.auto9") == 0
        # B5: play to week 12, then the report
        ev("""(() => { const S = PO_UI.state; let g = 0; while (!S.over && g++ < 400) { if (S.day === 0 && S.phase === 'plan') { PO.openWarns9(S).forEach(w => { const p = S.people[w.subj.pids[0]]; if (p && PO.working(p)) PO.addBlock(S, { t: 'one', pid: p.id }); }); if (S.payrun && !S.payrun.approved) PO.payApprove(S); } const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.render(); })()""")
        assert ev("PO_UI.state.feed.some(f => f.drift9)"), 'B3: a drift line in the week results'
        tab('results'); assert count('#the-report .rp9-lens') == 6 and count('#the-report .rp9-map') == 0 and count('#the-report .b10-r[data-act=rp10Subj]') == 8 and count('#the-report .ob9-t') >= 4, 'B5: outcome band, the board by subject (v0.10), six lenses'
        assert count('#the-report .rp9-lens.wait') == 0, 'B5: every lens shows after 12 weeks'
        assert ev("(() => { const g = document.querySelector('.page'); return g.scrollWidth <= g.clientWidth + 1; })()"), 'B5: nothing scrolls sideways'
        shot('05-report')
        pg.locator('#the-report button.rp9-n').first.click(); assert ev("PO_UI.UI.dlg.type") == 'rp9Refs' and count('.rp9-refs li') >= 1, 'B5: a number opens the decisions behind it'
        ev("PO_UI.ACT.closeDlg()")
        with pg.expect_download(timeout=30000) as dl:
            pg.click('[data-act=rpPdf]')
        pdfp = SHOTS / f'{tag}-report9.pdf'; dl.value.save_as(str(pdfp)); pb = pdfp.read_bytes()
        assert pb[:5] == b'%PDF-' and ev("PO_UI.UI.lastPdf8.pages") >= 8 and len(pb) > 20000, 'B5: the PDF (v0.10 order: how to read, what happened, attention, weeks, lenses, decisions, hands-off, every item)'
        #V9-BROWSER
        txt = ev("document.body.innerText"); assert '\u2014' not in txt and '\u2013' not in txt, 'no long dashes on screen'
        br.close()


def run10(width=1440, height=900, tag='desk10'):
    """v0.10 checks: the report by subject, login, admin, the comment fixes."""
    jspdf = (ROOT / 'test' / 'fixtures' / 'jspdf-4.2.1.umd.min.js').read_text()
    def route(r):
        u = r.request.url
        if u.startswith('file:'): r.continue_()
        elif u == 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js': r.fulfill(status=200, content_type='application/javascript', body=jspdf)
        else: r.abort()
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        ctx = br.new_context(viewport={'width': width, 'height': height}, accept_downloads=True)
        pg = ctx.new_page()
        pg.route('**/*', route)
        pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append(f'[{tag}] console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::' not in m.text else None)
        pg.add_init_script("window.PO_NO_LOGIN = true;")
        if SEED: pg.add_init_script(f"window.__rnd = Math.random; Math.random = () => {int(SEED)} / 2147483647;")
        pg.goto(URL); pg.wait_for_selector('.app'); pg.evaluate("if (window.__rnd) Math.random = window.__rnd")  # the seed is drawn at start; a constant Math.random breaks the PDF library's handler ids
        phone = width < 900
        print(f'[{tag}] game seed', pg.evaluate("PO_UI.state.seed"), flush=True)
        def shot(n): pg.wait_for_timeout(260); pg.screenshot(path=str(SHOTS / f'{tag}-{n}.png'))
        def ev(js): return pg.evaluate(js)
        def tab(t): ev(f"PO_UI.UI.dlg = null; PO_UI.ACT.tab({{tab: '{t}'}})"); pg.wait_for_timeout(100)
        def count(sel): return pg.locator(sel).count()
        def nosway(why): assert ev("document.documentElement.scrollWidth <= window.innerWidth + 1"), why + ': nothing scrolls sideways'
        FF = """(() => { const S = PO_UI.state; let g = 0; while (!S.over && g++ < 400) { if (S.day === 0 && S.phase === 'plan') { PO.openWarns9(S).forEach(w => { const p = S.people[w.subj.pids[0]]; if (p && PO.working(p)) PO.addBlock(S, { t: 'one', pid: p.id }); }); if (S.payrun && !S.payrun.approved) PO.payApprove(S); } const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.render(); })()"""
        pg.click('[data-act=setupPick][data-v=q]'); pg.click('[data-act=setupGo]'); ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=people]'); pg.click('[data-act=commit9]')
        # T8: the dashboard and warning-card fixes (8, 9, 10, 11, 13)
        ADV = """(n => { const S = PO_UI.state; const stop = S.week + n; let g = 0; while (!S.over && S.week < stop && g++ < 200) { if (S.day === 0 && S.phase === 'plan' && S.payrun && !S.payrun.approved) PO.payApprove(S); const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.render(); })(%d)"""
        ev(ADV % 1); tab('dashboard')
        assert ev("document.querySelector('.page .card').classList.contains('needs')"), 'T8 (11): Needs you is the first card on the page'
        tip = pg.locator('.stat .info-btn[data-tip*="Above 60"]'); assert tip.count() == 1 and '78' in tip.get_attribute('data-tip') and '120,000' in tip.get_attribute('data-tip') and '1 in 4' in tip.get_attribute('data-tip'), 'T8 (9): the Compliance tile explains itself'
        fl = pg.locator('.flow .fl'); assert fl.count() == 4
        assert all('a week' in fl.nth(i).locator('.fl-v').inner_text() for i in (0, 2, 3)) and 'weeks' in fl.nth(1).locator('.fl-v').inner_text(), 'T8 (10): each bar shows its number and unit'
        leg = pg.locator('.fl-leg').inner_text(); assert 'share one scale' in leg and 'full at 6 weeks' in leg, 'T8 (10): one legend line: ' + leg
        gp = ev("(() => { const S = PO_UI.state; const id = S.order.find(i => i !== 'ceo' && S.pos[i].holder && S.pos[i].tasks.some(t => PO.doerOf(S, S.pos[i], t) && PO.doerOf(S, S.pos[i], t).id === S.pos[i].holder)); const q = S.pos[id], p = S.people[q.holder], t = q.tasks.find(t => PO.doerOf(S, q, t).id === p.id); if (p.skills[t.skill]) p.skills[t.skill].l = 0; else p.skills[t.skill] = { l: 0, xp: 0 }; p.loadSeen = null; S.upgrades.hris = 0; PO_UI.render(); return { pid: p.id, name: p.name, skill: t.skill, seat: q.title }; })()")
        pg.click('.stat [data-act=skills10]'); assert ev("PO_UI.UI.dlg.type") == 'skills10' and count('.dlg .sk10-r') >= 1, 'T8 (8): Skills opens a list by skill'
        pg.click(f'.dlg .sk10-r[data-id="{gp["skill"]}"]'); heads = [x.strip() for x in pg.locator('.dlg .sk10-t thead th').all_inner_texts()]
        assert heads == ['Person', 'Team', 'Seat', 'Task', 'Has', 'Needs'], 'T8 (8): a skill opens person, team, seat, task, has, needs: ' + str(heads)
        rw = pg.locator(f'.dlg .sk10-t tr[data-pid="{gp["pid"]}"]').first; assert gp['name'] in rw.inner_text() and gp['seat'] in rw.inner_text() and rw.locator('td[data-label=Has]').inner_text().strip() == '?' and rw.locator('.grp-dot').count() == 1, 'T8 (8): a level never seen reads ?: ' + rw.inner_text()
        ev(f"PO_UI.state.people['{gp['pid']}'].loadSeen = 1; PO_UI.render()"); assert pg.locator(f'.dlg .sk10-t tr[data-pid="{gp["pid"]}"]').first.locator('td[data-label=Has]').inner_text().strip() == '0', 'T8 (8): a level that was seen shows'
        nosway('T8 skills'); shot('00-skills'); ev("PO_UI.ACT.closeDlg()")
        wc = ev("(() => { const S = PO_UI.state, d = PO_UI.h.units()[0], pid = S.order.map(i => S.pos[i].holder).filter(x => x && x !== 'ceo')[0]; return [PO_UI.warnCard9(S, { id: 'w-t8', w: 1, x: 'Something is off.', subj: { dept: d, pids: [] } }), PO_UI.h.unit(d).en, PO_UI.warnCard9(S, { id: 'w-t8b', w: 1, x: 'Something is off.', subj: { pids: [pid] } }), PO_UI.h.unit(PO.posOf(S, S.people[pid]).dept).en]; })()")
        assert 'wteam10' in wc[0] and 'grp-dot' in wc[0] and wc[1] in wc[0].split('wteam10')[1] and 'wteam10' in wc[2] and wc[3] in wc[2].split('wteam10')[1], 'T8 (13): a warning card names the team, with its colour dot'
        nosway('T8 dashboard'); shot('00-dashboard')
        # T9: own-work effect chips, the networking line, a hire who has not started (15, 16, 19)
        tab('calendar')
        assert count('.own-row .oplus i.c10-up') == 5 and count('.own-row .oplus i.c10-dn') == 5, 'T9 (16): every own-work line has a buff chip and a debuff chip'
        ups = pg.locator('.own-row .oplus i.c10-up').all_inner_texts(); dns = pg.locator('.own-row .oplus i.c10-dn').all_inner_texts()
        assert all(x.strip().startswith('▲') for x in ups) and all(x.strip().startswith('▼') for x in dns), 'T9 (16): green up arrow for a buff, red down arrow for a debuff: ' + str(ups + dns)
        labs = pg.locator('.own-row .oplus .c10-t').all_inner_texts(); assert len(labs) == 10 and all(1 <= len(x.split()) <= 4 for x in labs), 'T9 (16): chip text is 4 words or fewer: ' + str(labs)
        assert ev("[...document.querySelectorAll('.own-row .oplus i')].every(i => (i.getAttribute('data-tip') || '').length > 40)"), 'T9 (16): the long text is in the tip'
        assert ev("(() => { const g = getComputedStyle(document.querySelector('.own-row .oplus i.c10-up')).color, r = getComputedStyle(document.querySelector('.own-row .oplus i.c10-dn')).color; const n = s => s.match(/\\d+/g).map(Number); return n(g)[1] > n(g)[0] && n(r)[0] > n(r)[1]; })()"), 'T9 (16): buff chips are green, debuff chips are red'
        fr = pg.locator('.own-row.free10'); assert fr.count() == 1 and 'Networking and outreach' in fr.inner_text() and 'no weekly need' in fr.inner_text().lower(), 'T9 (15): a networking line with no weekly need'
        fr.locator('[data-act=book]').click(); assert ev("PO_UI.UI.place && PO_UI.UI.place.b && PO_UI.UI.place.b.task") == 'network' or ev("PO_UI.state.cal.some(b => b && b.t === 'own' && b.task === 'network')"), 'T9 (15): the line books a block'
        ev("PO_UI.UI.place = null; PO_UI.UI.dlg = null; if (!PO_UI.state.cal.some(b => b && b.t === 'own' && b.task === 'network')) PO.addBlock(PO_UI.state, { t: 'own', task: 'network' }); PO_UI.render()")
        assert pg.get_by_text('Networking and outreach').count() >= 2, 'T9 (15): the block shows by name on the calendar'
        assert '1' in pg.locator('.own-row.free10 .mono').first.inner_text(), 'T9 (15): the line counts its blocks'
        nosway('T9 calendar'); shot('00-ownwork')
        hp = ev("(() => { const S = PO_UI.state, c = S.cands.find(x => S.pos[x.forPos] && !S.pos[x.forPos].holder); c.interviewed = true; const r = PO.hire(S, c.id); PO_UI.render(); return r.ok ? S.people[r.pid].name : ''; })()")
        assert hp, 'T9 (19): a hire to look at'; tab('directory'); assert pg.locator('.pill.info', has_text='Starts next week').count() >= 1 and pg.locator('.pill.bad', has_text='Sick').count() == 0, 'T9 (19): a hire who has not started reads Starts next week, not Sick'
        tab('dashboard')
        # T10: org chart pan and layers, the Directory row (17, 18, 20)
        tab('org'); pg.wait_for_timeout(200); ev("PO_UI.UI.sel = null; PO_UI.UI.drawer = false; PO_UI.state.upgrades.hris = 1; PO_UI.render()"); pg.wait_for_timeout(120)
        assert [b.get_attribute('aria-label') for b in pg.locator('.ox-bar .layers button').all()] == ['Reporting and workload', 'Relationships and mood'], 'T10 (18): two layers, by name'
        assert count('.hint .hb') == 4 and count('#stage .box[class*=heat-]') >= 1 and count('#stage .box .flag.mood') == 0, 'T10 (18): reporting lines come with workload'
        pg.click('[data-act=orgMode][data-v=rel]'); assert count('[data-act=relAll]') == 2 and count('#stage .box .flag.mood') >= 1 and count('#stage .box[class*=heat-]') == 0, 'T10 (18): relationships come with mood'
        pg.click('[data-act=orgMode][data-v=report]'); ev("PO_UI.state.upgrades.hris = 0; PO_UI.render()"); pg.wait_for_timeout(120)
        OFF = "(() => { const cv = document.getElementById('canvas').getBoundingClientRect(), bs = [...document.querySelectorAll('#stage .box')].map(b => b.getBoundingClientRect()); const l = bs.reduce((a, b) => b.left < a.left ? b : a), r = bs.reduce((a, b) => b.right > a.right ? b : a); return [(l.left + l.width / 2) - (cv.left + cv.width / 2), (r.left + r.width / 2) - (cv.left + cv.width / 2)]; })()"
        cvb = pg.locator('#canvas').bounding_box(); px0 = ev("PO_UI.UI.panX"); gx, gy = cvb['x'] + 14, cvb['y'] + cvb['height'] - 60
        def drag(dx): pg.mouse.move(gx, gy); pg.mouse.down(); pg.mouse.move(gx + dx / 2, gy, steps=4); pg.mouse.move(gx + dx, gy, steps=4); pg.mouse.up(); pg.wait_for_timeout(80)
        drag(90); assert abs(ev("PO_UI.UI.panX") - px0 - 90) < 3, 'T10 (17): the chart drags even when it fits the stage: moved ' + str(ev("PO_UI.UI.panX") - px0)
        for _ in range(8): drag(cvb['width'] - 40)
        assert abs(ev(OFF)[0]) <= 4, 'T10 (17): dragging right stops with the outermost box in the centre: ' + str(ev(OFF))
        pg.mouse.move(cvb['x'] + cvb['width'] - 14, gy); gx = cvb['x'] + cvb['width'] - 14
        for _ in range(8): drag(-(cvb['width'] - 40))
        assert abs(ev(OFF)[1]) <= 4, 'T10 (17): and the same on the other side: ' + str(ev(OFF))
        if not phone:
            ev("PO_UI.UI.fitAll = false"); gx = cvb['x'] + 14; drag(260); col = "(() => { const cv = document.getElementById('canvas'); return (cv.clientWidth / 2 - PO_UI.UI.panX) / PO_UI.UI.zoom; })()"; c0 = ev(col)
            pg.set_viewport_size({'width': 1180, 'height': 900}); pg.wait_for_timeout(200); c1 = ev(col); pg.set_viewport_size({'width': width, 'height': height}); pg.wait_for_timeout(200); c2 = ev(col)
            assert abs(c1 - c0) * ev("PO_UI.UI.zoom") <= 4 and abs(c2 - c0) * ev("PO_UI.UI.zoom") <= 4, 'T10 (17): a resize keeps the same column centred: ' + str([c0, c1, c2])
            tab('directory'); assert ev("(() => { const tr = document.querySelector('.ro-tbl tbody tr'), r = tr.getBoundingClientRect(); return [...tr.children].every(td => getComputedStyle(td).display === 'table-cell' && Math.abs(td.getBoundingClientRect().height - r.height) < 1.5); })()"), 'T10 (20): every cell of a Directory row is as tall as the row'
            shot('00-directory')
        ev("PO_UI.UI.fitted = false"); tab('dashboard')
        # T11: the shared icon set, the same names as the HRIS, the profile note (v0.9.1 prompt 1 to 3)
        assert ev("document.querySelector('.app svg').getAttribute('stroke-width')") == '1.75' and count('.app svg[stroke-width="1.7"]') == 0, 'T11: icons are drawn at stroke 1.75'
        if phone:
            bt = pg.locator('nav.bottom').inner_text(); assert 'Company' in bt and 'Company Hub' not in bt, 'T11: the phone bar keeps the short label: ' + bt
        else:
            labs = [b.get_attribute('aria-label') for b in pg.locator('.side-list .side-item').all()]; assert 'Company Hub' in labs and 'Company' not in labs, 'T11: the menu says Company Hub: ' + str(labs)
        tab('org'); sub = pg.locator('.subnav').inner_text(); assert 'Directory' in sub and 'Recruitment' in sub and 'Roster' not in sub and 'Hiring' not in sub, 'T11: the People menu reads Org Explorer, Directory, Recruitment: ' + sub
        tab('directory'); assert pg.locator('.page h1').first.inner_text().strip() == 'Directory', 'T11: the page is called Directory'
        assert ev("PO_UI.IC.list === PO_ICONS.shared.directory && PO_UI.IC.pdf8 === PO_ICONS.shared.export && PO_UI.TABS.find(t => t.id === 'dashboard').icon === PO_ICONS.shared.home"), 'T11: shared glyphs are in use'
        un = ev("(() => { const S = PO_UI.state; const p = PO.people(S).find(x => x.id !== 'ceo' && !PO.knows(S, x) && x.traits.length > x.seen.length); if (!p) return ''; PO_UI.ACT.seePerson({ id: p.id }); return p.id; })()")
        assert un, 'T11: someone the player does not know yet'; pg.wait_for_timeout(150)
        geo = ev("(() => { const b = document.querySelector('.blurb.unk'), u = document.querySelector('.pill.unk'); if (!b) return null; const r = b.getBoundingClientRect(), q = u ? u.getBoundingClientRect() : null; return { w: r.width, h: r.height, pw: q ? q.width : 0, clash: q ? !(q.top >= r.bottom - 1 || q.bottom <= r.top + 1) : false, t: b.innerText }; })()")
        assert geo and geo['w'] > 180 and geo['h'] < 80 and 'know' in geo['t'], 'T11 (bug): the note is a normal line under the header: ' + str(geo)
        assert geo['pw'] > 50 and not geo['clash'], 'T11 (bug): the unknown-traits pill is a pill and sits clear of the note: ' + str(geo)
        nosway('T11 profile'); shot('00-profile'); ev("PO_UI.UI.dlg = null; PO_UI.UI.sel = null; PO_UI.UI.drawer = false; PO_UI.UI.dirSel = null; PO_UI.render()"); tab('dashboard')
        # T4: the report by subject
        ev("PO.look10(PO_UI.state, { k: 'page', id: 'recruit', x: 'Opened the Recruitment page', ms: 9000, subj: 'hire' })")
        ev(FF)
        tab('results')
        heads = [x.strip() for x in pg.locator('#the-report h4').all_inner_texts()]
        want = ['What happened', 'Where your attention went', 'Week by week', 'Six lenses', 'Most impactful decisions', 'Hands-off weeks']
        assert [h for h in heads if h in want] == want, 'T4: sections in order: ' + str(heads)
        assert count('#the-report .b10-r[data-act=rp10Subj]') == 8 and count('#the-report .rp9-map') == 0, 'T4: eight subjects, no decision map'
        assert count('#the-report .w10-c[data-act=rp10Week]') == 12 and count('#the-report .l10') == 6 and count('#the-report .kn10 > div') >= 8, 'T4: twelve weeks, six lens cards with key numbers'
        assert ev("(() => { const R = PO_UI.UI.rp10R, t = R.board.tot; return t.you + t.gave + t.heads + t.nobody === t.items && t.items > 10; })()"), 'T4: the board adds up'
        nosway('T4 report'); shot('01-report')
        pg.locator('#the-report .b10-r[data-act=rp10Subj]').nth(1).click(); assert ev("PO_UI.UI.dlg.type") == 'rp10Subj' and ev("PO_UI.UI.dlg.subj") == 'hire' and count('.dlg .t10 button') == 2, 'T4: a row opens its list with two tabs'
        assert count('.dlg .i10-r') >= 2 and count('.dlg .i10-r .tic') >= 1, 'T4: items with icons in the text'
        nosway('T4 item list'); shot('02-items')
        pg.click('.dlg .t10 button[data-v=looked]'); assert ev("PO_UI.UI.dlg.tab") == 'looked' and 'Opened the Recruitment page' in pg.locator('.dlg').inner_text(), 'T4: what was looked at is kept apart'
        if phone:
            assert pg.locator('.dlg .s10-sel select').is_visible() and not pg.locator('.dlg .s10-chips').is_visible(), 'T4 phone: the subject switcher is one drop-down'
            pg.select_option('.dlg .s10-sel select', 'all'); assert ev("PO_UI.UI.dlg.subj") == 'all'
        else:
            pg.click('.dlg .s10-chips [data-v=all]'); assert ev("PO_UI.UI.dlg.subj") == 'all'
        ev("PO_UI.ACT.closeDlg()")
        pg.click('#the-report [data-act=rp10Guide]'); assert ev("PO_UI.UI.dlg.type") == 'rp10Guide' and count('.dlg .g10-r') == 7 and count('.dlg .g10-rec > div') == 4, 'T4: the lens guide'
        nosway('T4 guide'); shot('03-guide'); ev("PO_UI.ACT.closeDlg()")
        if phone:
            assert ev("getComputedStyle(document.querySelector('#the-report .b10-h')).display") == 'none' and ev("getComputedStyle(document.querySelector('#the-report button.b10-r')).gridTemplateColumns.split(' ').length") == 4, 'T4 phone: board rows are cards'
            assert ev("[...document.querySelectorAll('#the-report .w10-step .btn')].every(b => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().width >= 44)"), 'T4 phone: the week stepper is 44 px or more'
            pg.click('#the-report .w10-step [data-act=rp10WeekStep][data-v="-1"]'); pg.click('#the-report .w10-step [data-act=rp10Week]')
        else:
            pg.locator('#the-report .w10-c[data-act=rp10Week]').nth(3).click()
        assert ev("PO_UI.UI.dlg.type") == 'rp10Week' and count('.dlg .w10-nav') == 1, 'T4: a week opens'
        nosway('T4 week'); shot('04-week'); ev("PO_UI.ACT.closeDlg()")
        pg.locator('#the-report .kn10 button.rp9-n').first.click(); assert ev("PO_UI.UI.dlg.type") == 'rp9Refs', 'T4: a key number opens its list'
        ev("PO_UI.ACT.closeDlg()")
        #V10-BROWSER
        txt = ev("document.body.innerText"); assert '—' not in txt and '–' not in txt, 'no long dashes on screen'
        br.close()

def run10g(width=1440, height=900, tag='gate10'):
    """v0.10 checks: the playtest login, resume, the result file, the admin page."""
    import json
    jspdf = (ROOT / 'test' / 'fixtures' / 'jspdf-4.2.1.umd.min.js').read_text()
    def route(r):
        u = r.request.url
        if u.startswith('file:'): r.continue_()
        elif u == 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js': r.fulfill(status=200, content_type='application/javascript', body=jspdf)
        else: r.abort()
    FFN = """(n => { const S = PO_UI.state; let g = 0; const stop = S.week + n; while (!S.over && S.week < stop && g++ < 400) { if (S.day === 0 && S.phase === 'plan') { PO.openWarns9(S).forEach(w => { const p = S.people[w.subj.pids[0]]; if (p && PO.working(p)) PO.addBlock(S, { t: 'one', pid: p.id }); }); if (S.payrun && !S.payrun.approved) PO.payApprove(S); } const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.h.save(); PO_UI.render(); return PO_UI.flush10(); })(%d)"""
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        ctx = br.new_context(viewport={'width': width, 'height': height}, accept_downloads=True)
        def page(init=None):
            pg = ctx.new_page(); pg.route('**/*', route)
            pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: ' + str(e)))
            pg.on('console', lambda m: errors.append(f'[{tag}] console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::' not in m.text else None)
            if init: pg.add_init_script(init)
            if SEED: pg.add_init_script(f"window.__rnd = Math.random; Math.random = () => {int(SEED)} / 2147483647;")
            pg.goto(URL); pg.wait_for_selector('.gate10'); return pg
        pg = page()
        phone = width < 900
        def shot(n): pg.wait_for_timeout(260); pg.screenshot(path=str(SHOTS / f'{tag}-{n}.png'))
        def ev(js): return pg.evaluate(js)
        def count(sel): return pg.locator(sel).count()
        def nosway(why): assert ev("document.documentElement.scrollWidth <= window.innerWidth + 1"), why + ': nothing scrolls sideways'
        def tab(t): ev(f"PO_UI.UI.dlg = null; PO_UI.ACT.tab({{tab: '{t}'}})"); pg.wait_for_timeout(100)
        def fill(code, name, tick=True):
            pg.fill('#lg-code', code); pg.fill('#lg-name', name)
            if tick != pg.is_checked('#lg-ok'): pg.click('#lg-ok')
        def unpin(): ev("if (window.__rnd) Math.random = window.__rnd")
        # T6 step 1: Start stays off until code, name and tick are in
        assert pg.is_disabled('#lg-go'), 'T6: Start is off on an empty form'
        pg.fill('#lg-code', '45a67'); assert pg.input_value('#lg-code') == '4567', 'T6: the code takes digits only'
        assert pg.is_disabled('#lg-go'); pg.fill('#lg-name', 'Nicha K.'); assert pg.is_disabled('#lg-go'), 'T6: Start is off without the tick'
        assert count('.lg-consent[open]') == 0; pg.click('.lg-consent summary'); assert count('.lg-consent[open]') == 1 and 'Who sees it' in pg.locator('.lg-consent').inner_text(), 'T6: the details open under the arrow'
        pg.click('#lg-ok'); assert pg.is_enabled('#lg-go'), 'T6: Start is on with code, name and tick'
        pg.click('#lg-ok'); assert pg.is_disabled('#lg-go'); pg.click('#lg-ok')
        nosway('T6 login'); shot('01-login')
        if phone: assert ev("[...document.querySelectorAll('.gate10 input:not([type=checkbox]), .gate10 .btn')].every(b => b.getBoundingClientRect().height >= 44)"), 'T6 phone: login fields and buttons are 44 px or more'
        fill('0000', 'Nicha K.'); pg.click('#lg-go'); assert 'No such code' in pg.locator('.lg-err').inner_text() and count('.app') == 0, 'T6: a wrong code is refused'
        fill('4567', 'Nicha K.'); pg.click('#lg-go'); pg.wait_for_selector('.app'); unpin()
        assert ev("PO_UI.UI.dlg.type") == 'tut' and ev("PO.lenOf(PO_UI.state)") == 12 and ev("PO_UI.state.lenSet") is True and ev("PO_UI.UI.me10.code") == '4567', 'T6: the game starts in the allowed mode, with no length question'
        ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=people]'); pg.click('[data-act=commit9]')
        assert 'tester4' in pg.locator('.me10').first.inner_text(), 'T6: the tester is named in the top bar'
        tab('results'); assert count('.lock10') == 1 and count('#the-report') == 0 and count('[data-act=sendResult10]') == 0, 'T6: Results is locked while the run is going'
        nosway('T6 locked results'); shot('02-locked')
        seed = ev("PO_UI.state.seed"); ev("PO_UI.ACT.newDo()"); assert ev("PO_UI.state.seed") == seed, 'T6: a tester cannot wipe the run with New game'
        # T6 step 2: stop and come back
        ev(FFN % 2); assert ev("PO_UI.state.week") == 3
        pg.reload(); pg.wait_for_selector('.gate10'); assert count('.app') == 0, 'T6: every load starts at the login'
        fill('4567', 'nicha k. '); pg.click('#lg-go'); pg.wait_for_selector('.taken10')
        tk = pg.locator('.taken10').inner_text(); assert 'This code is already in use' in tk and 'Nicha K.' in tk and 'week 3' in tk, 'T6: a code in use says who started it and the week: ' + tk
        nosway('T6 taken'); shot('03-taken')
        pg.click('[data-act=lgContinue]'); pg.wait_for_selector('.app'); unpin(); assert ev("PO_UI.state.week") == 3 and ev("PO_UI.state.seed") == seed, 'T6: Continue resumes at the same week'
        pg.reload(); pg.wait_for_selector('.gate10'); fill('4567', 'Someone Else'); pg.click('#lg-go'); pg.wait_for_selector('.taken10')
        assert count('[data-act=lgContinue]') == 0 and 'Not you?' in pg.locator('.taken10').inner_text(), 'T6: a different name is refused'
        pg.click('[data-act=lgBack]'); pg.wait_for_selector('#lg-code'); assert count('.taken10') == 0
        # T6: finish the run, the report opens, the result file downloads
        fill('4567', 'Nicha K.'); pg.click('#lg-go'); pg.click('[data-act=lgContinue]'); pg.wait_for_selector('.app'); unpin()
        ev(FFN % 12); assert ev("!!PO_UI.state.over"), 'T6: the run finishes'
        tab('results'); assert count('.lock10') == 0 and count('#the-report') == 1 and count('[data-act=sendResult10]') >= 1, 'T6: Results opens when the run is finished'
        with pg.expect_download(timeout=20000) as dl: pg.locator('[data-act=sendResult10]').first.click()
        assert dl.value.suggested_filename == 'people-ops-result-4567-Nicha-K.json', 'T6: result file name: ' + dl.value.suggested_filename
        res = ROOT / 'shots' / f'{tag}-result.json'; dl.value.save_as(str(res)); rj = json.loads(res.read_text())
        assert rj['v'] == 10 and rj['kind'] == 'people-ops-result' and rj['tester']['code'] == '4567' and rj['tester']['name'] == 'Nicha K.' and rj['run']['state']['seed'] == seed, 'T6: the result file holds the run'
        # T6 step 3: storage that throws, and a name with markup
        pg.close(); pg = page("window.PO_STORE_FAIL = true;")
        assert 'Results will not be kept on this device' in pg.locator('.lg-warn').inner_text(), 'T6: the login says when nothing can be kept'
        fill('5678', '<b>x</b>' + 'y' * 200); pg.click('#lg-go'); pg.wait_for_selector('.app'); unpin()
        assert ev("PO_UI.UI.me10.name.length") == 60 and count('.me10 b.x, .me10 b:not([class])') == 0 and ev("PO_UI.UI.me10.name").startswith('<b>x</b>'), 'T6: the name is trimmed to 60 and shown as text'
        ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=people]'); pg.click('[data-act=commit9]'); ev(FFN % 1); assert ev("PO_UI.state.week") == 2, 'T6: the game plays with nothing kept'
        # T7: the admin page
        pg.close(); pg = page()
        def toast(): return ' | '.join(pg.locator('.toast').all_inner_texts())
        def login(code, name):
            fill(code, name); pg.click('#lg-go')
            if count('.taken10'): pg.click('[data-act=lgContinue]')
            pg.wait_for_selector('.app'); unpin()
            if ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'tut': ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=people]'); pg.click('[data-act=commit9]')
        def logout(): ev("PO_UI.ACT.logout10()"); pg.wait_for_selector('#lg-code')
        def admin(pin='2468'):
            pg.click('[data-act=lgAdmin]'); pg.wait_for_selector('.pin10'); pg.fill('#pin-a', pin); pg.click('[data-act=pinGo]'); pg.wait_for_selector('.adm10')
        def row(code): return pg.locator(f'.adm10 .at-r[data-code="{code}"]').first
        pg.click('[data-act=lgAdmin]'); pg.wait_for_selector('.pin10')
        assert count('#pin-b') == 1 and 'Set an admin PIN' in pg.locator('.pin10').inner_text(), 'T7: the first open asks the admin to set a PIN'
        pg.fill('#pin-a', '2468'); pg.fill('#pin-b', '2469'); pg.click('[data-act=pinGo]'); assert 'do not match' in pg.locator('.lg-err').inner_text() and count('.adm10') == 0, 'T7: two different PINs are refused'
        pg.fill('#pin-a', '12'); pg.fill('#pin-b', '12'); pg.click('[data-act=pinGo]'); assert '4 to 8 digits' in pg.locator('.lg-err').inner_text(), 'T7: a short PIN is refused'
        pg.fill('#pin-a', '2468'); pg.fill('#pin-b', '2468'); pg.click('[data-act=pinGo]'); pg.wait_for_selector('.adm10')
        assert ev("(localStorage.getItem('people-ops-v010-pin') || '').length > 3 && localStorage.getItem('people-ops-v010-pin').indexOf('2468') < 0"), 'T7: the PIN is kept, and not as plain text'
        tiles = [x.strip() for x in pg.locator('.adm10 .at-tile b').all_inner_texts()]; assert tiles == ['9', '0', '1', '8'], 'T7: tiles: testers, playing, finished, not started: ' + str(tiles)
        assert count('.adm10 .at-r') == 9, 'T7: nine preset testers'
        r4 = row('4567').inner_text(); assert 'tester4' in r4 and 'Nicha K.' in r4 and 'Finished' in r4 and '12 of 12' in r4 and 'Open report' in r4 and 'Reset' in r4, 'T7: a finished run in the table: ' + r4
        r5 = row('5678').inner_text(); assert 'Not started' in r5 and 'Change modes' in r5 and 'Remove' in r5 and 'Reset' not in r5, 'T7: a run played with storage off left nothing behind: ' + r5
        nosway('T7 admin'); shot('04-admin')
        if phone:
            assert ev("getComputedStyle(document.querySelector('.adm10 .at-head')).display") == 'none', 'T7 phone: the table is a list of cards'
            assert ev("[...document.querySelectorAll('.adm10 .btn, .adm10 input:not([type=checkbox]):not([type=file])')].every(b => b.getBoundingClientRect().height >= 44)"), 'T7 phone: admin buttons and fields are 44 px or more'
        # add a tester, change modes, remove
        assert 'tester10' in pg.locator('.adm10 .at-add').inner_text()
        pg.fill('#at-code', '1234'); pg.click('[data-act=admAdd]'); assert 'in use' in pg.locator('.adm10 .lg-err').inner_text() and count('.adm10 .at-r') == 9, 'T7: a code in use is refused'
        pg.fill('#at-code', '24'); pg.click('[data-act=admAdd]'); assert '4 digits' in pg.locator('.adm10 .lg-err').inner_text(), 'T7: a code needs 4 digits'
        pg.fill('#at-code', '2468'); pg.click('.adm10 .at-add [data-act=admAddMode][data-v=y]'); pg.click('[data-act=admAdd]')
        assert count('.adm10 .at-r') == 10 and 'tester10' in row('2468').inner_text() and '12 weeks, 1 year' in row('2468').inner_text(), 'T7: tester10 is added with two modes'
        row('2468').locator('[data-act=admModes]').click(); assert ev("PO_UI.UI.dlg.type") == 'admModes'; pg.click('.dlg [data-act=admModeTog][data-v=y]'); pg.click('.dlg [data-act=admModeTog][data-v=a]'); pg.click('.dlg [data-act=admModesDo]')
        assert 'Assessment, 20 minutes' in row('2468').inner_text() and '1 year' not in row('2468').inner_text(), 'T7: modes change for a tester who has not started'
        # the login offers the mode when more than one is allowed
        pg.click('[data-act=admLock]'); pg.wait_for_selector('#lg-code'); pg.fill('#lg-code', '2468'); assert count('#lg-mode [data-act=lgMode]') == 2, 'T7: the login lets the tester pick between the allowed modes'
        pg.fill('#lg-code', '')
        # a tester at week 3 (no early read yet) and one at week 6 (early read)
        login('2345', 'Ploy S.'); ev(FFN % 2); logout()
        login('1234', 'Somchai W.'); ev(FFN % 5); assert ev("PO_UI.state.week") == 6; logout()
        pg.click('[data-act=lgAdmin]'); pg.wait_for_selector('.pin10'); assert count('#pin-b') == 0, 'T7: later opens ask for the PIN once'
        pg.fill('#pin-a', '9999'); pg.click('[data-act=pinGo]'); assert 'Wrong PIN' in pg.locator('.lg-err').inner_text() and count('.adm10') == 0, 'T7: a wrong PIN is refused'
        pg.fill('#pin-a', '2468'); pg.click('[data-act=pinGo]'); pg.wait_for_selector('.adm10')
        assert row('2345').locator('[data-act=admOpen]').is_disabled() and 'Early read' in row('2345').inner_text(), 'T7: no early read before week 5'
        assert 'Playing, week 6' in row('1234').inner_text() and '6 of 12' in row('1234').inner_text()
        row('1234').locator('[data-act=admOpen]').click(); pg.wait_for_selector('.view10 #the-report')
        vt = pg.locator('.view10 .v10-bar').inner_text(); assert 'tester1' in vt and 'Somchai W.' in vt and 'Early read, week 6' in vt, 'T7: the early read is marked: ' + vt
        pg.locator('.view10 .b10-r[data-act=rp10Subj]').first.click(); assert ev("PO_UI.UI.dlg.type") == 'rp10Subj' and count('.dlg .i10-r') >= 1, 'T7: the item list opens inside the admin view'
        ev("PO_UI.ACT.closeDlg()"); nosway('T7 early read'); shot('05-early')
        with pg.expect_download(timeout=30000) as dl: pg.click('.view10 [data-act=admPdf]')
        assert dl.value.suggested_filename == 'people-ops-report-tester1-Somchai-W-early-read-week-6.pdf' and ev("PO_UI.UI.lastPdf8.pages") >= 8, 'T7: the early read exports as PDF: ' + dl.value.suggested_filename
        pg.click('[data-act=admBack]'); pg.wait_for_selector('.adm10')
        row('4567').locator('[data-act=admOpen]').click(); pg.wait_for_selector('.view10 #the-report'); assert 'Early read' not in pg.locator('.view10 .v10-bar').inner_text() and 'Open report' not in pg.locator('.view10').inner_text()
        pg.click('[data-act=admBack]'); pg.wait_for_selector('.adm10')
        # import: a second run on a code is kept beside the first and flagged; bad files are refused
        res = ROOT / 'shots' / f'{tag}-result.json'
        pg.set_input_files('#adm-file', str(res)); pg.wait_for_timeout(300); assert count('.adm10 .at-imp') == 0 and 'already on this device' in toast(), 'T7: the run that is on this device is not imported over itself: ' + toast()
        two = ROOT / 'shots' / f'{tag}-result-2.json'; rj2 = json.loads(res.read_text()); rj2['run']['state']['seed'] += 1; rj2['tester']['name'] = 'Nicha on a laptop'; two.write_text(json.dumps(rj2)); res = two
        pg.set_input_files('#adm-file', str(res)); pg.wait_for_selector('.adm10 .at-imp')
        assert '2 runs on this code' in row('4567').inner_text() and count('.adm10 .at-imp') == 1 and count('.adm10 .at-r[data-code="4567"] .counts10') == 1, 'T7: a second run is flagged and one is marked as the one that counts'
        pg.set_input_files('#adm-file', str(res)); pg.wait_for_timeout(300); assert count('.adm10 .at-imp') == 1 and 'already' in toast(), 'T7: the same file twice adds nothing: ' + toast()
        bad = ROOT / 'shots' / f'{tag}-bad.json'
        for body in ['hello', '{"v": 9, "kind": "people-ops-result"}', '{"v": 10, "kind": "people-ops-result", "tester": {"code": "4567"}, "run": {"state": {"v": 10}}}', '[1, 2, 3]', '']:
            bad.write_text(body); pg.set_input_files('#adm-file', str(bad)); pg.wait_for_timeout(250)
            assert 'This is not a People Ops v0.10 result file' in pg.locator('.adm10 .lg-err').inner_text() and count('.adm10 .at-imp') == 1, 'T7: a bad file is refused: ' + body[:30]
        pg.locator('.adm10 .at-imp [data-act=admCounts]').first.click(); assert count('.adm10 .at-imp .counts10') == 1 and count('.adm10 .at-r[data-code="4567"] > .at-main .counts10') == 0, 'T7: the admin marks which run counts'
        pg.locator('.adm10 .at-imp [data-act=admOpen]').first.click(); pg.wait_for_selector('.view10 #the-report'); assert 'Imported' in pg.locator('.view10 .v10-bar').inner_text(); pg.click('[data-act=admBack]'); pg.wait_for_selector('.adm10')
        rj = json.loads(res.read_text()); rj['tester']['code'] = '1357'; rj['tester']['id'] = 'tester12'; rj['tester']['name'] = '<i>Zed</i>' + 'z' * 100; rj['run']['at'] += 5
        bad.write_text(json.dumps(rj)); pg.set_input_files('#adm-file', str(bad)); pg.wait_for_selector('.adm10 .at-r[data-code="1357"]')
        assert count('.adm10 .at-r[data-code="1357"] i') == 0 and '<i>Zed</i>' in row('1357').inner_text() and ev("PO_UI.store10.testers().filter(t => t.code === '1357')[0].imp[0].name.length") == 60, 'T7: a file for a code this device does not know adds the tester, with the name as text'
        # reset wipes a run after a confirm; the code is free again
        row('2345').locator('[data-act=admReset]').click(); assert ev("PO_UI.UI.dlg.type") == 'admReset' and 'Ploy S.' in pg.locator('.dlg').inner_text(); pg.click('.dlg [data-act=admResetDo]'); pg.wait_for_function("document.querySelector('.adm10 .at-r[data-code=\"2345\"]').innerText.includes('Not started')", timeout=5000)
        assert 'Not started' in row('2345').inner_text() and 'Ploy S.' not in row('2345').inner_text() and ev("PO_UI.store10.getRun('2345')") is None, 'T7: Reset wipes the run'
        row('2468').locator('[data-act=admRemove]').click(); pg.click('.dlg [data-act=admRemoveDo]'); pg.wait_for_selector('.adm10 .at-r[data-code="2468"]', state='detached', timeout=5000); assert count('.adm10 .at-r[data-code="2468"]') == 0, 'T7: a tester who has not started can be removed'
        nosway('T7 admin, full'); shot('06-admin-full')
        pg.click('[data-act=admLock]'); pg.wait_for_selector('#lg-code')
        fill('2345', 'Another Person'); pg.click('#lg-go'); pg.wait_for_selector('.app'); unpin(); assert ev("PO_UI.state.week") == 1 and ev("PO_UI.UI.me10.name") == 'Another Person', 'T7: a reset code takes a new name'
        ev("PO_UI.ACT.tutSkip()"); logout()
        login('1234', 'Somchai W.'); assert ev("PO_UI.state.week") == 6, 'T7: an early read leaves the run as it was'
        tab('results'); assert count('.lock10') == 1 and count('#the-report') == 0, 'T7: the tester still cannot see Results early'
        pg.goto(URL + '#admin'); pg.reload(); pg.wait_for_selector('.pin10'); assert count('.adm10') == 0, 'T7: #admin opens the PIN, not the admin page'
        if not phone:
            # Review Focus 5: a 1-year run and a run that ends early
            pg.fill('#pin-a', '2468'); pg.click('[data-act=pinGo]'); pg.wait_for_selector('.adm10')
            row('3456').locator('[data-act=admModes]').click(); pg.click('.dlg [data-act=admModeTog][data-v=y]'); pg.click('.dlg [data-act=admModeTog][data-v=q]'); pg.click('.dlg [data-act=admModesDo]'); assert '1 year' in row('3456').inner_text()
            pg.click('[data-act=admLock]'); pg.wait_for_selector('#lg-code'); pg.fill('#lg-code', '3456'); assert count('#lg-mode [data-act=lgMode]') == 0 and '1 year' in pg.locator('#lg-mode').inner_text()
            login('3456', 'Anan P.'); assert ev("PO.lenOf(PO_UI.state)") == 52
            tab('results'); assert 'week 52' in pg.locator('.lock10').inner_text(), 'T7: the lock names the last week of a 1-year run'
            ev(FFN % 60); assert ev("!!PO_UI.state.over"), 'T7: the 1-year run ends'
            ng = ev("Math.ceil(PO_UI.state.over.week / 4)")  # this plain player runs out of cash before week 52: the report covers what was played
            tab('results'); assert count('.lock10') == 0 and count('#the-report .w10-c[data-act=rp10Week]') == ng and pg.locator('#the-report .w10-c[data-act=rp10Week] .l').first.inner_text().strip() == '1-4', 'T7: a 1-year report groups the weeks by four'
            nosway('T7 year report'); logout()
            login('5678', 'Cash Out'); ev("PO_UI.state.cash = -90000000"); ev(FFN % 1); assert ev("PO_UI.state.over && PO_UI.state.over.why") == 'cash', 'T7: a run can end early'
            tab('results'); assert count('.lock10') == 0 and count('[data-act=sendResult10]') >= 1, 'T7: Results opens when the run ends early'
            logout(); admin(); assert 'Out of cash, week' in row('5678').inner_text() and 'Open report' in row('5678').inner_text() and 'of 52' in row('3456').inner_text() and '1 year' in row('3456').inner_text(), 'T7: early end and 1-year runs in the table'
            tiles = [x.strip() for x in pg.locator('.adm10 .at-tile b').all_inner_texts()]; assert tiles == ['10', '2', '4', '4'], 'T7: tiles count by the run that counts: ' + str(tiles)
        # a browser whose IndexedDB never answers still opens the login at once and keeps the run (in localStorage)
        pg.close(); pg = page("indexedDB.open = () => ({});")
        fill('7890', 'Slow Disk'); pg.click('#lg-go'); pg.wait_for_selector('.app', timeout=12000); unpin()
        ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=people]'); pg.click('[data-act=commit9]'); ev(FFN % 1)
        pg.reload(); pg.wait_for_selector('.gate10', timeout=12000); fill('7890', 'Slow Disk'); pg.click('#lg-go'); pg.wait_for_selector('.taken10'); pg.click('[data-act=lgContinue]'); pg.wait_for_selector('.app', timeout=12000); unpin()
        assert ev("PO_UI.state.week") == 2 and ev("PO_UI.store10.ok") is True, 'T6: with a database that never answers, the run is still kept and resumed'
        #V10-GATE
        txt = ev("document.body.innerText"); assert '—' not in txt and '–' not in txt, 'no long dashes on screen'
        br.close()

which = sys.argv[1] if len(sys.argv) > 1 else 'all'
if which in ('desk', 'all'): run(1440, 900, 'desk')
if which in ('phone', 'all'): run(390, 844, 'phone')
if which in ('desk', 'all', 'v8'): run8(1440, 900, 'desk8')
if which in ('phone', 'all', 'v8'): run8(390, 844, 'phone8')
if which in ('desk', 'all', 'v9'): run9(1440, 900, 'desk9')
if which in ('phone', 'all', 'v9'): run9(390, 844, 'phone9')
if which in ('desk', 'all', 'v10'): run10(1440, 900, 'desk10')
if which in ('phone', 'all', 'v10'): run10(390, 844, 'phone10')
if which in ('desk', 'all', 'v10', 'gate'): run10g(1440, 900, 'gate10')
if which in ('phone', 'all', 'v10', 'gate'): run10g(390, 844, 'gatep10')
print('ERRORS:', len(errors))
for e in errors[:20]: print('  ', e)
sys.exit(1 if errors else 0)
