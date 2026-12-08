"""Browser test (v0.5.1): opens the built page in headless Chrome, walks every page and every v0.5 and v0.5.1 change, plays some weeks,
and fails on any page error. Usage: python3 test/browser.py [desk|phone|all]   (SEED=<n> pins the game seed)"""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'people-ops-v0.5.1.html').as_uri()
SHOTS = ROOT / 'shots'
SHOTS.mkdir(exist_ok=True)
errors = []
SEED = os.environ.get('SEED')
JS_PLACE_FREE = "(() => { const S = PO_UI.state, m = PO.slotMap(S, PO_UI.UI.place.b, PO_UI.UI.place.from); for (let i = %d; i < 20; i++) if (m[i] === 'free') return i; return -1; })()"


def run(width=1440, height=900, tag='desk'):
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        pg = br.new_page(viewport={'width': width, 'height': height})
        pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
        pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append(f'[{tag}] console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::' not in m.text else None)
        if SEED: pg.add_init_script(f"Math.random = () => {int(SEED)} / 2147483647;")
        pg.goto(URL); pg.wait_for_selector('.app')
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
            for _ in range(120):
                pg.wait_for_timeout(120)
                if ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'urgent': ev("PO_UI.UI.dlg.mode = 'attend'; PO_UI.ACT.urgent()")
                if ev("!PO_UI.UI.running"): break
            assert ev("!PO_UI.UI.running"), 'the week did not finish'
        def close_week():
            assert ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'week', 'the week ends in the report window'
            pg.click('.dlg [data-act=planNext]'); pg.wait_for_timeout(60)
        def close_drawer():
            if count('.drawer.open'): ev("PO_UI.UI.drawer = false; PO_UI.render()")

        # 1. tutorial (four pages of cards), then the objective with a sign on each choice
        assert ev("PO_UI.UI.dlg.type") == 'tut'
        for i in range(4):
            assert count('.tut .tcard') >= 3, 'tutorial page uses cards'
            if i == 1: shot('00-tutorial')
            pg.click('.dlg-f .btn.primary')
        assert ev("PO_UI.UI.dlg.type") == 'objective' and count('.obj svg') == count('.obj') >= 3
        shot('01-objective'); pg.click('[data-act=objPick][data-id=revenue]')

        # 2. shell: icon menu without Directory, no tagline, no day chips, runway, speed toggle, icon buttons
        assert count('.side .side-list .side-item') == 6 and count('.side-item[data-tab=directory]') == 0, 'six pages, Directory gone'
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
        assert [count(f'.grp-card.{g} .stat') for g in ['money', 'people', 'ops']] == [5, 5, 5], 'v0.5.1: one wide tile and four, in every group'
        assert [count(f'.grp-card.{g} .stat.wide') for g in ['money', 'people', 'ops']] == [1, 1, 1]
        hs = [round(pg.locator(f'.grp-card.{g}').bounding_box()['height']) for g in ['money', 'people', 'ops']]
        if not phone: assert max(hs) - min(hs) <= 1, f'v0.5.1: the three groups are one size: {hs}'
        assert count('.mk-strip') == 0 and count('.grp-card.market .stat.foc') == 4, 'v0.5.1: the market has its own card, and every tile in it can be a focus'
        mk = pg.locator('.grp-card.market').bounding_box(); op = pg.locator('.grp-card.ops').bounding_box(); assert mk['y'] >= op['y'] + op['height'] - 1, 'the market sits on a line below the three groups'
        assert count('.card.probs') == 0 and count('.card.needs') == 1 and count('table.teams') == 1
        pg.click('.stat[data-k=demand]'); pg.click('.stat[data-k=marketpay]'); assert ev("PO_UI.state.focus.join()") == 'demand,marketpay', 'market tiles take a focus'
        pg.click('.stat[data-k=cash]'); pg.click('.stat[data-k=morale]'); pg.click('.stat[data-k=costs]')
        assert ev("PO_UI.state.focus.join()") == 'morale,costs', 'two focus tiles at most'
        assert ev("PO_DATA.FOCUS.length") == 17 and ev("PO_DATA.MARKET_KEYS.length") == 4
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
        bi = ev("PO_UI.state.cal.findIndex(b => b && b.t === 'coffee')"); pg.click(f'.cal-grid [data-act=slot][data-i="{bi}"]')
        assert ev("PO_UI.UI.dlg.type") == 'block' and count('[data-act=blockRemove]') == 1 and count('[data-act=blockCopy]') == 1 and count('[data-act=moveFrom]') == 1
        pg.click('[data-act=blockRemove]'); assert ev("PO_UI.state.cal.every(b => !b || b.t !== 'coffee')")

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
        tab('org'); assert count('[data-act=orgMode]') == 3 and count('[data-act=orgView]') == 2 and count('.ox-bar [data-act=addPosAsk]') == 0
        assert count('.drawer') == 0, 'no pane until you pick someone'
        assert ev("[...document.querySelectorAll('.division .dl')].every(e => /×\\d\\.\\d\\d/.test(e.textContent))"), 'team frames show the teamwork multiplier'
        seat = ev("PO.directReports(PO_UI.state)[0].pos"); pg.click(f'.box[data-id="{seat}"]')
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
        close_drawer(); pg.click('[data-act=orgMode][data-v=load]'); assert count('.hint .hb') == 4; shot('12-org-heat')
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
        pg.click('[data-act=orgView][data-v=list]'); assert count('.person-card') == ev("PO.people(PO_UI.state).length")
        other = ev("PO.directReports(PO_UI.state)[1].pos"); pg.click(f'.person-card[data-id="{other}"]'); assert count('.drawer.open') == 1 and ev("PO_UI.UI.sel") == other
        shot('13-org-list'); close_drawer()
        pg.click('[data-act=listTab][data-v=positions]'); assert count('.list-main tr.click') == ev("PO_UI.state.order.length - 1")
        pg.click('[data-act=orgView][data-v=chart]'); pg.click('[data-act=orgMode][data-v=report]')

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
        cid = ev("PO_UI.state.cands[0].id"); pg.click(f'.cand [data-act=book][data-cid={cid}]'); place()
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

        # 14. payroll at week 4: a thin window with one decision
        ev("(() => { const S = PO_UI.state; let g = 0; while (!S.over && !(S.payrun && !S.payrun.approved) && g++ < 60) { const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.render(); })()")
        assert ev("!!(PO_UI.state.payrun && !PO_UI.state.payrun.approved)"), 'payroll came up'
        ev("PO_UI.ACT.payOpen()"); assert count('.dlg .pay-line') == 1 and count('.dlg [data-act=payCheck]') == 1 and count('.dlg [data-act=payApprove]') == 1 and count('.dlg .grid.g3') == 0
        shot('23-payroll'); pg.click('.dlg [data-act=payApprove]'); assert ev("PO_UI.state.payrun.approved")

        # 15. auto-run a few weeks through the screen, then to the end of the year in the engine
        ev("PO_UI.UI.auto = true; PO_UI.UI.speed = 4"); pg.click('.top [data-act=run]')
        w0 = ev("PO_UI.state.week")
        for _ in range(200):
            pg.wait_for_timeout(120)
            if ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'urgent': ev("PO_UI.UI.dlg.mode = 'attend'; PO_UI.ACT.urgent()")
            if ev("PO_UI.state.week") >= w0 + 3 or ev("!PO_UI.UI.running && !!PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'week'"): break
        ev("PO_UI.ACT.pause(); PO_UI.UI.auto = false; PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.render()")
        assert ev("PO_UI.state.week") > w0, 'auto-run moved on'
        for t in ['dashboard', 'calendar', 'org', 'recruit', 'company-hub', 'results']: tab(t)
        ev("(() => { const S = PO_UI.state; let g = 0; while (!S.over && g++ < 400) { const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = { type: 'over' }; PO_UI.render(); })()")
        assert ev("!!PO_UI.state.over") and count('.dlg .obj-card') == 1 and count('.dlg .obj-scores') == 1
        shot('24-game-over'); ev("PO_UI.ACT.closeDlg()")
        for t in ['dashboard', 'calendar', 'org', 'recruit', 'company-hub', 'results']: tab(t)
        shot('25-dashboard-end')
        txt = ev("document.body.innerText"); assert '—' not in txt and '–' not in txt, 'no long dashes on screen'
        br.close()


which = sys.argv[1] if len(sys.argv) > 1 else 'all'
if which in ('desk', 'all'): run(1440, 900, 'desk')
if which in ('phone', 'all'): run(390, 844, 'phone')
print('ERRORS:', len(errors))
for e in errors[:20]: print('  ', e)
sys.exit(1 if errors else 0)
