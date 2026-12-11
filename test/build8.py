"""v0.12 (Build 8) in a real browser against the local server and Postgres: the office, pages as windows, the run view,
drag and drop on the calendar, the dashboard, the report columns and pitch mode. It also takes the hand-over screenshots (shots/b8-*.png).
Run: . test/online/env.sh && python3 test/build8.py [desk|phone|all]   (starts its own server on port 4404)
The timed checks use a stepped clock: the office's own clock is advanced 60 seconds in steps, plus a few real seconds with drawing."""
import os, sys, json, time, hmac, hashlib, struct, base64, subprocess, pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'shots'; SHOTS.mkdir(exist_ok=True)
PORT = 4404; BASE = f'http://localhost:{PORT}'
errors = []; notes = []; passed = [0]

def ok(cond, msg):
    if cond: passed[0] += 1
    else: errors.append(msg); print('  FAIL:', msg, flush=True)
def wf(pg, expr, timeout=20000):
    end = time.time() + timeout / 1000
    while time.time() < end:
        if pg.evaluate(expr): return True
        pg.wait_for_timeout(100)
    raise AssertionError('timed out waiting for: ' + expr[:140])
def totp():
    k = base64.b32decode(os.environ['ADMIN_TOTP_SECRET'].upper() + '=' * (-len(os.environ['ADMIN_TOTP_SECRET']) % 8))
    hm = hmac.new(k, struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest(); o = hm[-1] & 15
    return '%06d' % ((struct.unpack('>I', hm[o:o + 4])[0] & 0x7fffffff) % 1000000)

# the game state without the game's own clocks (time played, assessment clock, journal time stamps)
# the game state without the game's own clocks: time played (rt8), the assessment clock, and the real-time stamps of the journal
CLEAN = """(() => { const S = JSON.parse(JSON.stringify(PO_UI.state)); delete S.rt8; delete S.assess; Object.values(S.jSeen || {}).forEach(x => { delete x.t; }); (S.journal || []).forEach(j => { delete j.tk; delete j.at; }); return S; })()"""
CORE = "JSON.stringify(" + CLEAN + ")"
CORE_REPORT = "JSON.stringify(PO.report10(" + CLEAN + "))"
DRIVE = """(n => { const S = PO_UI.state; const stop = S.week + n; let g = 0; while (!S.over && S.week < stop && g++ < 600) { if (S.day === 0 && S.phase === 'plan') PO_BOTS.sensible(S); const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); PO_UI.render(); if (window.PO_OFFICE && PO_OFFICE.ok) PO_OFFICE.step(250, 8); } PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.render(); return S.week; })(%d)"""

def run(width, height, tag):
    jspdf = (ROOT / 'test' / 'fixtures' / 'jspdf-4.2.1.umd.min.js').read_text()
    phone = width < 900
    def route(r):
        u = r.request.url
        if u.startswith(BASE): r.continue_()
        elif u == 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js': r.fulfill(status=200, content_type='application/javascript', body=jspdf)
        else: r.abort()
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        def ctx(init='', motion='no-preference', size=None, keep=True):
            c = br.new_context(viewport=size or {'width': width, 'height': height}, accept_downloads=True, is_mobile=phone, has_touch=phone, reduced_motion=motion)
            c.add_init_script(('window.PO_OFFICE_KEEP_SHADOWS = 1;' if keep else '') + init); return c
        reqs = {}
        def page(c, name=None):
            pg = c.new_page(); pg.route('**/*', route)
            pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: {e}'))
            pg.on('console', lambda m: errors.append(f'[{tag}] console: {m.text}') if m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text else None)
            if name: reqs[name] = []; pg.on('request', lambda r: reqs[name].append((r.method, r.url.replace(BASE, ''))))
            return pg
        def shot(pg, n, top=False):
            if top: pg.evaluate("document.querySelectorAll('.win12, .win12 .content, .win12 .page, [data-scroll]').forEach(e => { e.scrollTop = 0; }); window.scrollTo(0, 0)")
            if not phone and n[:2] != '03': pg.mouse.move(width - 6, height // 2)
            pg.wait_for_timeout(1000 if top else 350); pg.screenshot(path=str(SHOTS / f'b8-{tag}-{n}.png'))   # a page from the top waits for the numbers to finish counting up
        def nosway(pg, why): ok(pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f'[{tag}] {why}: nothing scrolls sideways')
        def info(pg): return json.loads(pg.evaluate("JSON.stringify(PO_OFFICE.info())"))

        # ---------- admin: sign in, one tester for a 1-year game ----------
        ca = ctx(); ad = page(ca); ad.goto(BASE + '/admin'); ad.wait_for_selector('#si-pass')
        ad.fill('#si-pass', os.environ['ADMIN_PASSCODE']); ad.fill('#si-code', totp()); ad.click('#si-go'); ad.wait_for_selector('.ad11 .at-top', timeout=15000)
        wf(ad, "PO_UI.UI.ad11 && !PO_UI.UI.ad11.loading")
        ok(ad.locator('[data-act=ad11Pitch]').count() == 1 and 'Pitch mode' in ad.inner_text('[data-act=ad11Pitch]'), f'[{tag}] admin: a Pitch mode button')
        ok(ad.evaluate("typeof PO_OFFICE") == 'undefined' and ad.evaluate("typeof PO_THREE") == 'undefined', f'[{tag}] admin page: no office code')
        ad.click('[data-act=ad11New]'); ad.wait_for_selector('.dlg [data-act=ad11NewDo]'); ad.click('.dlg [data-act=ad11Mode][data-v=y]'); ad.click('.dlg [data-act=ad11Mode][data-v=q]')
        ad.fill('#note11', 'Build 8'); ad.click('.dlg [data-act=ad11NewDo]'); ad.wait_for_selector('.dlg .big11'); code = ad.inner_text('.dlg .big11').strip(); ad.click('.dlg [data-act=closeDlg]')
        rows_before = ad.locator('.ad11 .at-r').count()

        # ---------- the tester: the office comes with the game, after sign-in ----------
        ct = ctx(); tp = page(ct, 'tester'); tp.goto(BASE + '/'); tp.wait_for_selector('#lg-code')
        ok(tp.evaluate("typeof PO_THREE") == 'undefined' and tp.locator('#office12').count() == 0, f'[{tag}] before sign-in: no three.js, no office')
        tp.fill('#lg-code', code); wf(tp, "document.querySelector('#lg-mode').innerText.indexOf('1 year') >= 0"); tp.fill('#lg-name', 'Office Viewer'); tp.click('#lg-ok'); tp.click('#lg-go'); tp.wait_for_selector('.app', timeout=30000)
        wf(tp, "PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'tut'"); tp.evaluate("PO_UI.ACT.tutSkip()"); tp.click('[data-act=objPick][data-id=people]'); tp.click('[data-act=commit9]'); tp.wait_for_timeout(900)
        ok(tp.evaluate("PO.lenOf(PO_UI.state)") == 52, f'[{tag}] a 1-year game')
        ok(not any('cdn' in u and 'three' in u for m, u in reqs['tester']) and tp.evaluate("PO_THREE.REVISION") == '187', f'[{tag}] three.js 0.187 is inside the game code, not from a CDN')

        # 2. a page is a window over the office (desktop) or full screen with no office at all (phone)
        ok(tp.locator('.win12 .dash12').count() == 1, f'[{tag}] the dashboard opens after sign-in')
        wr = tp.evaluate("(() => { const r = document.querySelector('.win12').getBoundingClientRect(); return [r.width / innerWidth, r.height / innerHeight, r.left, r.top]; })()")
        if phone:
            ok(tp.locator('#office12 canvas').count() == 0 and not info(tp)['running'], f'[{tag}] phone, page open: no office canvas and no animation loop')
            ok(wr[0] > 0.99 and tp.locator('.dim12').count() == 0, f'[{tag}] phone: the page is full screen')
        else:
            ok(0.78 <= wr[0] <= 0.9 and 0.78 <= wr[1] <= 0.9, f'[{tag}] desktop: the window is about 85% of the viewport: {wr[0]:.2f} x {wr[1]:.2f}')
            ok(tp.locator('.dim12').count() == 1 and tp.locator('#office12 canvas').count() == 1 and tp.locator('.app .side').is_visible() and tp.locator('.app .top').is_visible(), f'[{tag}] desktop: the office is behind, dimmed; menu and top bar stay')
            ok(info(tp)['cap'] == 20, f'[{tag}] desktop, page open: the office is capped at 20 frames a second')
            xb = tp.evaluate("(() => { const x = document.querySelector('.x12').getBoundingClientRect(), w = document.querySelector('.win12').getBoundingClientRect(); return [x.left - w.right, x.top - w.top]; })()")
            ok(0 < xb[0] < 30 and abs(xb[1]) < 3, f'[{tag}] the close button stands beside the top right corner of the window: ' + str(xb))
        nosway(tp, 'dashboard')

        # 6. the dashboard: the gold objective tile, Needs you beside it, three cards, nothing dropped
        d = json.loads(tp.evaluate("""JSON.stringify({ first: document.querySelector('.dash12 .top12').firstElementChild.className, needs: !!document.querySelector('.dash12 .top12 .card.needs'),
          cards: [...document.querySelectorAll('.cards12 .card12')].map(c => [c.querySelector('h3').textContent, c.querySelectorAll('.bt12').length, c.querySelectorAll('.sx12').length]),
          market: document.querySelectorAll('.card12.market .sx12').length, gauge: !!document.querySelector('.dash12 .gauge9'), dirs: !!document.querySelector('.dash12 .dir9'), focus: !!document.querySelector('.dash12 .focus-bar'),
          flow: document.querySelector('.dash12').innerText.includes('How the work flowed last week'), teams: !!document.querySelector('.dash12 table.teams'), text: document.querySelector('.dash12').innerText,
          objH: document.querySelector('.obj12').getBoundingClientRect().height, pageH: document.querySelector('.dash12').scrollHeight, pct: document.querySelector('.obj12 .o-r b').getAttribute('data-cu') })"""))
        ok(d['first'].startswith('obj12') and d['needs'], f'[{tag}] dashboard: the objective tile is first, Needs you beside it')
        ok(d['cards'] == [['Money', 4, 3], ['People', 4, 4], ['Operations', 4, 4]] and d['market'] == 4, f'[{tag}] dashboard: three cards, four big numbers each, small boxes under them, four market boxes: ' + str(d['cards']))
        ok(d['gauge'] and d['dirs'] and d['focus'] and d['flow'] and d['teams'], f'[{tag}] dashboard: Runs without you, Team directions, Focus, the work flow and the Teams table are kept')
        for w in ['Cash', 'Profit', 'Revenue, last week', 'Costs a month', 'Pay, benefits', 'Rent, systems', 'Credit line', 'Morale', 'Cohesion', 'Workload', 'Stress', 'Alignment', 'Skills', 'Uncovered', 'Tasks landed', 'Clients', 'Delivery capacity', 'New deals', 'Satisfaction', 'Compliance', 'Waiting', 'Pipeline', 'Demand', 'Client prices', 'Market pay', 'Uncertainty', 'Business', 'vacant']:
            ok(w in d['text'], f'[{tag}] dashboard keeps: {w}')
        ok(d['objH'] <= max(260, d['pageH'] * 0.27), f'[{tag}] dashboard: the objective tile is no more than about a quarter of the page: {d["objH"]:.0f} of {d["pageH"]}')
        ok(tp.evaluate("PO_UI.UI.counted12 || 0") >= 3, f'[{tag}] dashboard: big numbers count up when the page opens')
        tp.wait_for_timeout(900); ok(tp.inner_text('.obj12 .o-r b') == str(round(float(d['pct']) * 100)) + '%', f'[{tag}] dashboard: the count-up ends on the real value, in under a second')
        tp.click('.bt12[data-k=cash]'); tp.click('.sx12[data-k=alignment]'); ok(tp.evaluate("PO_UI.state.focus.join()") == 'cash,alignment' and tp.locator('.bt12.on, .sx12.on').count() == 2, f'[{tag}] dashboard: a big number and a small box can be the two focuses')
        tp.click('.bt12[data-k=morale]'); ok(tp.evaluate("PO_UI.state.focus.length") == 2, f'[{tag}] dashboard: still two focuses at most')
        tp.click('.bt12[data-k=cash]'); tp.click('.sx12[data-k=alignment]')
        shot(tp, '02-dashboard', True)

        # 2d. closing: X, Esc, a click on the office around the window
        tp.click('.x12'); tp.wait_for_timeout(400)
        ok(tp.locator('.win12').count() == 0 and tp.locator('#office12 canvas').count() == 1 and info(tp)['running'], f'[{tag}] X closes the page and shows the office')
        ok(info(tp)['cap'] == 60 and tp.locator('.fit12').count() == 1, f'[{tag}] no page open: normal frame rate, and a Fit button')
        if phone: ok(tp.locator('.app .bottom').is_visible() and tp.locator('.app .top').is_visible(), f'[{tag}] phone: the bottom bar and the top bar stay over the office')
        else:
            ok(tp.locator('.app .side').is_visible() and tp.locator('.app .top').is_visible(), f'[{tag}] the menu and the top bar stay over the office')
            tp.click('.side-item[data-tab=dashboard]'); ok(tp.locator('.win12').count() == 1, f'[{tag}] one click on the menu reopens a page')
            tp.keyboard.press('Escape'); ok(tp.locator('.win12').count() == 0, f'[{tag}] Esc closes the page')
            tp.click('.side-item[data-tab=dashboard]'); tp.mouse.click(width - 12, height - 12); ok(tp.locator('.win12').count() == 0, f'[{tag}] a click on the office around the window closes the page')
        i0 = info(tp); ok(i0['desks'] == tp.evaluate("PO_UI.state.order.filter(id => id !== 'ceo').length + 1") and i0['vacant'] == tp.evaluate("PO_UI.state.order.filter(id => id !== 'ceo' && !PO_UI.state.pos[id].holder).length") and i0['zones'] == 4, f'[{tag}] one desk per seat, a zone per department, vacant seats as empty desks: ' + str(i0))
        tp.evaluate("PO_OFFICE.step(300, 40)"); shot(tp, '01-office')

        # 3. idle life writes nothing: 60 seconds of the office's clock in steps, then real seconds with drawing
        before = tp.evaluate(CORE); feed0 = tp.evaluate("[PO_UI.state.feed.length, (PO_UI.state.journal || []).length, PO_UI.state.rs]"); sim0 = info(tp)['simMs']; walked = 0; paths = True
        for _ in range(60):
            tp.evaluate("PO_OFFICE.step(100, 10)"); walked = max(walked, info(tp)['walking']); paths = paths and tp.evaluate("PO_OFFICE.pathOk()")
        f0 = info(tp)['frames']; t0 = time.time(); tp.wait_for_timeout(4000); f1 = info(tp)['frames']; secs = time.time() - t0
        ok(info(tp)['simMs'] - sim0 >= 60000, f'[{tag}] the office lived 60 seconds with all pages closed')
        ok(tp.evaluate(CORE) == before and tp.evaluate("[PO_UI.state.feed.length, (PO_UI.state.journal || []).length, PO_UI.state.rs]") == feed0, f'[{tag}] 60 seconds of office life: no journal entry, no log line, no state change, the game random generator untouched')
        ok(walked >= 1 and paths, f'[{tag}] people walk, and only along free cells: never through a desk, a chair or the glass (walking seen: {walked})')
        ok(f1 > f0, f'[{tag}] the office is drawn while no page is open'); notes.append(f'[{tag}] no page open: {(f1 - f0) / secs:.1f} frames a second drawn here (CPU renderer, no graphics card)')

        if not phone:
            # 2e. a page open: the office keeps living, at about 20 frames a second
            tp.click('.side-item[data-tab=dashboard]'); tp.wait_for_timeout(500); f0 = info(tp)['frames']; s0 = info(tp)['simMs']; t0 = time.time(); tp.wait_for_timeout(4000); f1 = info(tp)['frames']; secs = time.time() - t0
            fps = (f1 - f0) / secs; ok(0 < fps <= 21.5 and info(tp)['simMs'] > s0, f'[{tag}] page open: the office keeps living at the reduced rate: {fps:.1f} frames a second')
            notes.append(f'[{tag}] page open: {fps:.1f} frames a second (cap 20)')
            xb = tp.evaluate("(() => { const x = document.querySelector('.x12').getBoundingClientRect(), w = document.querySelector('.win12').getBoundingClientRect(); return [x.left - w.right, x.top - w.top]; })()")
            ok(0 < xb[0] < 30 and abs(xb[1]) < 3, f'[{tag}] reopened from the menu: the close button is still beside the window, not over the page: ' + str(xb))
            tp.click('.x12')
            # 2f. a click on a person opens their profile, nothing else
            pid = tp.evaluate("PO_OFFICE.actors.filter(a => a.id !== 'ceo' && a.st === 'sit')[0].id"); pos = tp.evaluate(f"PO_OFFICE.screenOf('{pid}')"); st0 = tp.evaluate(CORE)
            tp.mouse.click(pos['x'], pos['y']); tp.wait_for_timeout(500)
            ok(tp.locator('.win12').count() == 1 and tp.evaluate("PO_UI.UI.tab") in ('org', 'roster') and tp.evaluate("PO_UI.UI.sel") == tp.evaluate(f"PO_UI.state.people['{pid}'].pos") and tp.evaluate("PO_UI.UI.drawer") is True, f'[{tag}] a click on a person in the office opens their profile')
            tp.click('.x12')
            # 1d. camera: wheel zooms toward the point, drag pans, Fit returns
            v0 = tp.evaluate("JSON.stringify(PO_OFFICE.view)"); tp.mouse.move(700, 450); tp.mouse.wheel(0, -400); tp.wait_for_timeout(200); v1 = json.loads(tp.evaluate("JSON.stringify(PO_OFFICE.view)"))
            ok(v1['upp'] < json.loads(v0)['upp'], f'[{tag}] the wheel zooms in')
            tp.mouse.move(700, 450); tp.mouse.down(); tp.mouse.move(600, 400, steps=5); tp.mouse.up(); v2 = json.loads(tp.evaluate("JSON.stringify(PO_OFFICE.view)"))
            ok(abs(v2['tx'] - v1['tx']) + abs(v2['tz'] - v1['tz']) > 0.2 and tp.locator('.win12').count() == 0, f'[{tag}] a drag pans the office and opens nothing')
            tp.click('.fit12'); ok(tp.evaluate("JSON.stringify(PO_OFFICE.view)") == v0, f'[{tag}] Fit returns to the whole floor')

        # 5. the calendar: palette, three bars, drag and drop (desktop) or tap (phone)
        tp.evaluate("PO_UI.ACT.tab({tab: 'calendar'})"); tp.wait_for_selector('.win12 .pal12')
        ok(tp.evaluate("[...document.querySelectorAll('.pal12 > .pa12')].map(b => b.getAttribute('aria-label')).join()") == '1:1,Coach,Walk the floor,Own work,Learn,Relax' + ('' if phone else ',More actions'), f'[{tag}] calendar: the palette has the six actions' + (' in one row, each at least 44 px' if phone else ' and More'))
        if phone:
            pr = tp.evaluate("(() => { const b = [...document.querySelectorAll('.pal12 > .pa12')].map(e => e.getBoundingClientRect()), x = document.querySelector('.x12').getBoundingClientRect(); return [Math.min(...b.map(r => Math.min(r.width, r.height))), Math.max(...b.map(r => r.right)), x.left, new Set(b.map(r => Math.round(r.top))).size]; })()")
            ok(pr[0] >= 44 and pr[1] <= pr[2] and pr[3] == 1 and 'Book your time' in tp.inner_text('.win12 .cal-main'), f'[{tag}] phone palette: one row, touch size, clear of the close button, and Book your time keeps the full list: ' + str(pr))
        ok(tp.evaluate("[...document.querySelectorAll('.bars3 .b3 span')].map(s => s.textContent).slice(0, 3).join()") == 'Business,People,Your development', f'[{tag}] calendar: three bars, Business, People, Your development')
        sp = json.loads(tp.evaluate("JSON.stringify(PO_UI.split12(PO_UI.state))")); ok(sp['biz'] + sp['ppl'] + sp['dev'] + sp['other'] == tp.evaluate("PO_UI.state.cal.filter(Boolean).length"), f'[{tag}] calendar: the bars count every block of the week: ' + str(sp))
        nosway(tp, 'calendar')
        free = tp.evaluate("PO_UI.state.cal.map((b, i) => b ? -1 : i).filter(i => i >= 0)")
        if phone:
            ok(tp.locator('.pal12 [draggable]').count() == 0, f'[{tag}] phone: nothing to drag')
            shot(tp, '03-calendar-tap')
            tp.click('.pa12[data-k=one]'); tp.wait_for_selector('.dlg [data-act=pickWho]'); who = tp.locator('.dlg [data-act=pickWho]').first.get_attribute('data-id'); tp.locator('.dlg [data-act=pickWho]').first.click()
            if tp.locator('.dlg [data-act=pickTopicOk]').count(): tp.click('.dlg [data-act=pickTopicOk]')
            tp.wait_for_selector('.blk.pl-free'); tgt = int(tp.locator('.blk.pl-free').first.get_attribute('data-i')); tp.locator('.blk.pl-free').first.click(); tp.wait_for_timeout(300)
            ok(tp.evaluate(f"(b => !!b && b.t === 'one' && b.pid === '{who}')(PO_UI.state.cal[{tgt}])"), f'[{tag}] phone: tap an action, pick a person, tap a time: the 1:1 is booked')
        else:
            a = free[0] - (free[0] % 2); pairs = [i for i in free if i % 2 == 0 and (i + 1) in free]; one_i = [i for i in free if i not in (pairs[0], pairs[0] + 1)][0]
            sb = tp.locator('.pa12[data-k=one]').bounding_box(); tb = tp.locator(f'.cal-main .blk[data-i="{one_i}"]').bounding_box(); taken = tp.evaluate("PO_UI.state.cal.findIndex(Boolean)")
            tp.mouse.move(sb['x'] + 20, sb['y'] + 20); tp.mouse.down(); tp.mouse.move(sb['x'] + 60, sb['y'] + 40, steps=3); tp.mouse.move(tb['x'] + tb['width'] / 2, tb['y'] + tb['height'] / 2, steps=8); over(tp, tb)
            ok(tp.locator(f'.blk.gh12[data-i="{one_i}"]').count() == 1 and tp.evaluate(f"document.querySelector('.blk[data-i=\"{one_i}\"]').getAttribute('data-gh')") == '1:1', f'[{tag}] drag: a ghost block shows on the slot under the pointer')
            ok(taken < 0 or tp.locator(f'.cal-main .blk.dz-no[data-i="{taken}"]').count() == 1, f'[{tag}] drag: a taken slot shows the "no" state')
            shot(tp, '03-calendar-mid-drag'); tp.mouse.up(); tp.wait_for_selector('.dlg.at12 [data-act=pickWho]')
            box = tp.locator('.dlg.at12').bounding_box(); ok(abs(box['y'] - tb['y']) < 320 and (abs(box['x'] - (tb['x'] + tb['width'])) < 40 or abs(box['x'] + box['width'] - tb['x']) < 40), f'[{tag}] drop: the booking flow opens beside the slot, at "who"')
            ok(tp.locator(f'.blk.gh12[data-i="{one_i}"]').count() == 1 and h_slot(tp, one_i), f'[{tag}] drop: the time is already filled in and the ghost stays')
            tp.click('.dlg [data-act=closeDlg]'); ok(tp.locator('.gh12').count() == 0 and tp.evaluate(f"PO_UI.state.cal[{one_i}]") is None, f'[{tag}] Cancel removes the ghost and books nothing')
            tp.mouse.move(sb['x'] + 20, sb['y'] + 20); tp.mouse.down(); tp.mouse.move(sb['x'] + 60, sb['y'] + 40, steps=3); tp.mouse.move(tb['x'] + tb['width'] / 2, tb['y'] + tb['height'] / 2, steps=8); tp.mouse.up(); tp.wait_for_selector('.dlg.at12 [data-act=pickWho]')
            who = tp.locator('.dlg [data-act=pickWho]').first.get_attribute('data-id'); ppl0 = sp['ppl']; tp.locator('.dlg [data-act=pickWho]').first.click()
            if tp.locator('.dlg [data-act=pickTopicOk]').count(): tp.click('.dlg [data-act=pickTopicOk]')
            tp.wait_for_timeout(300)
            ok(tp.evaluate(f"(b => !!b && b.t === 'one' && b.pid === '{who}')(PO_UI.state.cal[{one_i}])") and tp.locator('.dlg').count() == 0, f'[{tag}] drag 1:1 onto a free slot, pick a person: the block is on that slot with that person')
            ok(int(tp.inner_text('.bars3 .b3.ppl b')) == ppl0 + 1, f'[{tag}] the People bar moves with the new block')
            # Relax needs no person: it snaps in on the drop. Own work has no "who": the drop asks which work, beside the slot
            def dragto(sel, i):
                a = tp.locator(sel).bounding_box(); b = tp.locator(f'.cal-main .blk[data-i="{i}"]').bounding_box()
                tp.mouse.move(a['x'] + 20, a['y'] + 20); tp.mouse.down(); tp.mouse.move(a['x'] + 60, a['y'] + 40, steps=3); tp.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, steps=8); over(tp, b); tp.mouse.up(); tp.wait_for_timeout(300)
            fr = [i for i in tp.evaluate("PO_UI.state.cal.map((b, i) => b ? -1 : i).filter(i => i >= 0)") if i not in (pairs[0], pairs[0] + 1)]; dev0 = int(tp.inner_text('.bars3 .b3.dev b'))
            dragto('.pa12[data-k=relax]', fr[0])
            ok(tp.evaluate(f"(b => !!b && b.t === 'relax')(PO_UI.state.cal[{fr[0]}])") and tp.locator('.dlg').count() == 0 and tp.locator('.gh12').count() == 0, f'[{tag}] drag Relax onto a free slot: it snaps in, no question asked')
            ok(int(tp.inner_text('.bars3 .b3.dev b')) == dev0 + 1, f'[{tag}] the Your development bar moves with it')
            biz0 = int(tp.inner_text('.bars3 .b3.biz b')); dragto('.pa12[data-k=own]', fr[1])
            ok(tp.locator('.dlg.at12 [data-act=own12Pick]').count() >= 4 and tp.locator(f'.blk.gh12[data-i="{fr[1]}"]').count() == 1, f'[{tag}] drag Own work onto a free slot: it asks which work, beside the slot, ghost kept')
            tp.locator('.dlg [data-act=own12Pick]').first.click(); tp.wait_for_timeout(300)
            ok(tp.evaluate(f"(b => !!b && b.t === 'own')(PO_UI.state.cal[{fr[1]}])") and tp.locator('.dlg').count() == 0 and int(tp.inner_text('.bars3 .b3.biz b')) == biz0 + 1, f'[{tag}] pick the work: the block is on that slot and the Business bar moves')
            # a two-slot action: both slots show; a slot whose half is not free would be split by lunch, so it is refused
            tp.click('[data-act=pal12More]'); tp.wait_for_selector('.palx12 .pi12[data-k=townhall]'); ok(tp.locator('.palx12 .pi12[draggable]').count() >= 10, f'[{tag}] More: the full action list, every action draggable')
            p0 = pairs[0]; tp.evaluate(f"PO.setBlock(PO_UI.state, {p0}, {{ t: 'relax' }}); PO_UI.render()"); tp.click('[data-act=pal12More]') if tp.locator('.palx12').count() == 0 else None
            st = json.loads(tp.evaluate("JSON.stringify(PO_UI.slotStates12(PO_UI.state, 'townhall'))")); ok(st['span'] == 2 and st['st'][p0 + 1] == 'no', f'[{tag}] a two-slot action on a slot whose half is taken: refused (it would be split by lunch)')
            tp.locator('.palx12 .pi12[data-k=townhall]').scroll_into_view_if_needed(); src = tp.locator('.palx12 .pi12[data-k=townhall]').bounding_box(); bad = tp.locator(f'.cal-main .blk[data-i="{p0 + 1}"]').bounding_box(); cal0 = tp.evaluate("JSON.stringify(PO_UI.state.cal)")
            tp.mouse.move(src['x'] + 30, src['y'] + 20); tp.mouse.down(); tp.mouse.move(src['x'] + 80, src['y'] + 40, steps=3); tp.mouse.move(bad['x'] + bad['width'] / 2, bad['y'] + bad['height'] / 2, steps=8); over(tp, bad)
            ok(tp.locator('.gh12').count() == 0 and tp.locator(f'.cal-main .blk.dz-no[data-i="{p0 + 1}"]').count() == 1, f'[{tag}] two-slot drag over a lunch-split slot: no ghost, the "no" state')
            tp.mouse.up(); tp.wait_for_timeout(250); ok(tp.evaluate("JSON.stringify(PO_UI.state.cal)") == cal0 and tp.locator('.dlg').count() == 0, f'[{tag}] two-slot drop on a lunch-split slot: refused, nothing booked')
            good = [i for i in pairs if i != p0 and tp.evaluate(f"!PO_UI.state.cal[{i}] && !PO_UI.state.cal[{i + 1}]")]
            ok(len(good) > 0, f'[{tag}] a free pair of slots is left for the two-slot booking')
            if good:
                tp.click('[data-act=pal12More]') if tp.locator('.palx12').count() == 0 else None; tp.locator('.palx12 .pi12[data-k=townhall]').scroll_into_view_if_needed(); src = tp.locator('.palx12 .pi12[data-k=townhall]').bounding_box(); gb = tp.locator(f'.cal-main .blk[data-i="{good[0] + 1}"]').bounding_box()
                tp.mouse.move(src['x'] + 30, src['y'] + 20); tp.mouse.down(); tp.mouse.move(src['x'] + 80, src['y'] + 40, steps=3); tp.mouse.move(gb['x'] + gb['width'] / 2, gb['y'] + gb['height'] / 2, steps=8); over(tp, gb)
                ok(tp.locator('.gh12').count() == 2, f'[{tag}] a two-slot action shows both slots'); tp.mouse.up(); tp.wait_for_timeout(300)
                ok(tp.evaluate(f"(b => !!b && b.t === 'townhall')(PO_UI.state.cal[{good[0]}])"), f'[{tag}] a two-slot action dropped on a free half is booked on both slots')
            # moving a block by drag still works, as built
            mv_to = [i for i in tp.evaluate("PO_UI.state.cal.map((b, i) => b ? -1 : i).filter(i => i >= 0)") if i > one_i][0]
            fb = tp.locator(f'.cal-main .blk[data-i="{one_i}"]').bounding_box(); mb = tp.locator(f'.cal-main .blk[data-i="{mv_to}"]').bounding_box()
            tp.mouse.move(fb['x'] + 20, fb['y'] + 15); tp.mouse.down(); tp.mouse.move(fb['x'] + 40, fb['y'] + 30, steps=3); tp.mouse.move(mb['x'] + mb['width'] / 2, mb['y'] + mb['height'] / 2, steps=8); tp.mouse.up(); tp.wait_for_timeout(300)
            ok(tp.evaluate(f"(b => !!b && b.t === 'one')(PO_UI.state.cal[{mv_to}])") and tp.evaluate(f"PO_UI.state.cal[{one_i}]") is None, f'[{tag}] moving an existing block by drag stays as built')

        # 4. the week runs in the office: the strip, Pause and speed, the daily report at the side, the results as today
        tp.evaluate("PO_UI.UI.dlg = null; PO_UI.UI.speed = 1; PO_UI.render()"); tp.click('.top [data-act=run]'); tp.wait_for_selector('.strip12'); tp.wait_for_timeout(1300)
        r = json.loads(tp.evaluate("""JSON.stringify({ win: document.querySelectorAll('.win12').length, canvas: document.querySelectorAll('#office12 canvas').length, days: [...document.querySelectorAll('.strip12 .dy i')].map(i => i.textContent).join(),
          now: document.querySelectorAll('.strip12 .dy i.now').length, gold: getComputedStyle(document.querySelector('.strip12 .dy i.now') || document.body).backgroundColor, bar: !!document.querySelector('.strip12 .bar i'),
          side: getComputedStyle(document.querySelector('.app .side')).display, top: getComputedStyle(document.querySelector('.app .top')).display, pause: document.querySelectorAll('.strip12 [data-act=pause]').length, speed: document.querySelectorAll('.strip12 [data-act=speedNext]').length,
          dock: (() => { const e = document.querySelector('.dock12 .runp'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })(), strip: (() => { const b = document.querySelector('.strip12').getBoundingClientRect(); return [b.left, b.right, b.top]; })() })"""))
        ok(r['win'] == 0 and r['canvas'] == 1 and info(tp)['running'], f'[{tag}] running the week shows the office, not the calendar')
        ok(r['days'] == 'Mon,Tue,Wed,Thu,Fri' and r['now'] == 1 and r['gold'] == 'rgb(209, 187, 113)' and r['bar'], f'[{tag}] the week strip: Mon to Fri, today in gold, a thin bar')
        ok(abs((r['strip'][0] + r['strip'][1]) / 2 - width / 2) < 3 and r['strip'][2] < 40, f'[{tag}] the week strip sits at the top centre')
        ok(r['side'] == 'none' and r['top'] == 'none' and r['pause'] == 1 and r['speed'] == 1, f'[{tag}] no other chrome while the office plays, except Pause and speed')
        ok(r['dock'] is not None and (r['dock'][1] > height * 0.45 if phone else r['dock'][0] > width * 0.7), f'[{tag}] the daily report stays, clear of the middle of the floor: ' + str(r['dock']))
        nosway(tp, 'run view'); shot(tp, '04-run-week')
        st = tp.evaluate("[PO_UI.UI.running, PO_UI.UI.dlg && PO_UI.UI.dlg.type, PO_UI.state.day, PO_UI.state.phase]")
        if st[1] == 'urgent': tp.evaluate("PO.respondEvent(PO_UI.state, PO_UI.UI.dlg.item, 'attend'); PO_UI.UI.dlg = null; PO_UI.UI.running = true; PO_UI.tick()"); tp.wait_for_selector('.strip12 [data-act=pause]')
        pb = tp.evaluate("(e => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })(document.querySelector('.strip12 [data-act=pause]'))")
        ok(pb is not None, f'[{tag}] the Pause button is on the week strip while the week runs: ' + str(st))
        if pb: tp.mouse.click(pb[0], pb[1]); tp.wait_for_timeout(200)
        ok(tp.evaluate("PO_UI.UI.running") is False and tp.locator('.app .top').is_visible(), f'[{tag}] Pause stops the week and brings the top bar back')
        tp.evaluate("PO_UI.UI.speed = 4"); tp.click('.top [data-act=run]'); wf(tp, "PO_UI.UI.dlg && (PO_UI.UI.dlg.type === 'week' || PO_UI.UI.dlg.type === 'urgent')", 40000)
        while tp.evaluate("PO_UI.UI.dlg.type") == 'urgent':
            tp.evaluate("PO.respondEvent(PO_UI.state, PO_UI.UI.dlg.item, 'attend'); PO_UI.UI.dlg = null; PO_UI.UI.running = true; PO_UI.tick()"); wf(tp, "PO_UI.UI.dlg && (PO_UI.UI.dlg.type === 'week' || PO_UI.UI.dlg.type === 'urgent')", 40000)
        ok(tp.locator('.dlg').count() == 1 and 'Week 1 report' in tp.inner_text('.dlg h2') and tp.locator('.win12').count() == 0 and tp.locator('#office12 canvas').count() == 1, f'[{tag}] when the week ends, the week results open over the office')
        tp.click('.dlg [data-act=planNext]'); ok(tp.locator('.win12 .cal-wrap').count() == 1, f'[{tag}] Plan the next week opens the calendar page')

        # the report: one column a week while 12 weeks or fewer are played, also in a 1-year game; 4-week columns after
        ff = (ROOT / 'test' / 'online.py').read_text().split('FF = """')[1].split('"""')[0]
        tp.evaluate(ff % 6); rp = json.loads(tp.evaluate("(R => JSON.stringify({ year: R.year, cols: R.wbw.length, weeks: R.weeks, wk: R.board.rows[0].wk.length, level: R.level, items: R.board.tot.items, sum: R.wbw.reduce((a, x) => a + x.you + x.gave + x.heads + x.nobody, 0) }))(PO.report10(PO_UI.state))"))
        ok(rp['year'] is False and rp['cols'] == rp['weeks'] == rp['wk'] and rp['sum'] == rp['items'], f'[{tag}] report, 1-year game, {rp["weeks"]} weeks played: one column a week, same items: ' + str(rp))
        tp.evaluate(ff % 7); rp = json.loads(tp.evaluate("(R => JSON.stringify({ year: R.year, cols: R.wbw.length, weeks: R.weeks }))(PO.report10(PO_UI.state))"))
        ok(rp['weeks'] >= 13 and rp['year'] is True and rp['cols'] == -(-rp['weeks'] // 4), f'[{tag}] report, more than 12 weeks played: 4-week columns: ' + str(rp))
        tp.close(); ct.close()

        # ---------- 7. pitch mode ----------
        ad.reload(); ad.wait_for_selector('.ad11 .at-r'); ls0 = None
        with ca.expect_page() as pop: ad.click('[data-act=ad11Pitch]')
        pp = pop.value; pp.route('**/*', route); reqs['pitch'] = []; pp.on('request', lambda rq: reqs['pitch'].append((rq.method, rq.url.replace(BASE, ''))))
        pp.on('pageerror', lambda e: errors.append(f'[{tag}] pitch pageerror: {e}')); pp.on('console', lambda m: errors.append(f'[{tag}] pitch console: {m.text}') if m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text else None)
        pp.wait_for_selector('.pitch12', timeout=40000); pp.set_viewport_size({'width': width, 'height': height})
        ok('/admin/pitch' in pp.url, f'[{tag}] pitch: opens in a new tab from the admin page')
        pi = json.loads(pp.evaluate("""JSON.stringify({ week: PO_UI.state.week, obj: PO_UI.state.objective, seed: PO_UI.state.seed, len: PO.lenOf(PO_UI.state), heads: PO.MEET_TEAMS.map(d => PO.dirHead(PO_UI.state, d)).filter(p => p && PO.working(p)).length,
          up: Object.keys(PO_UI.state.upgrades).filter(k => PO_UI.state.upgrades[k]).length, bell: PO.waiting(PO_UI.state).n, dlg: PO_UI.UI.dlg, clock: document.querySelectorAll('.as-clock').length, assess: !!PO_UI.state.assess,
          hist: PO_UI.state.history.length, feed: PO_UI.state.feed.length, level: PO.report10(PO_UI.state).level, items: PO.report10(PO_UI.state).board.tot.items, tag: document.querySelector('.pitch12').textContent, ls: Object.keys(localStorage).length, ss: Object.keys(sessionStorage).length })"""))
        ok(pi['week'] == 6 and pi['seed'] == 20261308 and pi['obj'] == 'people' and pi['heads'] >= 2 and pi['up'] >= 1 and pi['bell'] >= 2, f'[{tag}] pitch: a ready-made company at week 6: objective chosen, managers in place, one upgrade done, open items on the bell: ' + str({k: pi[k] for k in ('week', 'heads', 'up', 'bell')}))
        ok(pi['dlg'] is None and pi['clock'] == 0 and not pi['assess'], f'[{tag}] pitch: no tutorial, no assessment clock')
        ok(pi['hist'] == 5 and pi['feed'] > 20 and pi['level'] == 'early' and pi['items'] > 5, f'[{tag}] pitch: weeks 1 to 5 were really played: the log, the series and the report data are there')
        ok(pi['tag'] == 'Pitch mode' and pp.locator('.pitch12').is_visible(), f'[{tag}] pitch: the Pitch mode tag is in a corner')
        ls0 = (pi['ls'], pi['ss']); shot(pp, '05-pitch-mode', True)
        if not phone: pp.click('.x12'); pp.wait_for_timeout(300); pp.evaluate("PO_OFFICE.step(300, 30)"); shot(pp, '05b-pitch-office'); ok(pp.locator('.pitch12').is_visible(), f'[{tag}] pitch: the tag stays over the office')
        # run two weeks, as in a real game: office, daily report, week results
        for wk in (6, 7):
            pp.evaluate("PO_UI.UI.dlg = null; PO_UI.UI.speed = 4; PO_UI.ACT.run()"); pp.wait_for_selector('.strip12'); ok(pp.locator('.dock12 .runp').count() == 1, f'[{tag}] pitch, week {wk}: the office and the daily report') if wk == 6 else None
            wf(pp, "PO_UI.UI.dlg && (PO_UI.UI.dlg.type === 'week' || PO_UI.UI.dlg.type === 'urgent')", 40000)
            while pp.evaluate("PO_UI.UI.dlg.type") == 'urgent':
                pp.evaluate("PO.respondEvent(PO_UI.state, PO_UI.UI.dlg.item, 'attend'); PO_UI.UI.dlg = null; PO_UI.UI.running = true; PO_UI.tick()"); wf(pp, "PO_UI.UI.dlg && (PO_UI.UI.dlg.type === 'week' || PO_UI.UI.dlg.type === 'urgent')", 40000)
            ok(f'Week {wk} report' in pp.inner_text('.dlg h2'), f'[{tag}] pitch, week {wk}: the week results open as in a real game')
        pp.evaluate("PO_UI.UI.dlg = null; PO_UI.ACT.tab({tab: 'results'})"); pp.wait_for_selector('#the-report')
        rp = json.loads(pp.evaluate("(R => JSON.stringify({ level: R.level, weeks: R.weeks, cols: R.wbw.length, year: R.year, items: R.board.tot.items, you: R.board.tot.you, lastW: PO.report8(PO_UI.state).lastW }))(PO.report10(PO_UI.state))"))
        ok(pp.evaluate("PO_UI.state.week") == 8 and rp['level'] == 'early' and rp['weeks'] == 7 and rp['cols'] == 7 and rp['items'] > pi['items'], f'[{tag}] pitch: after two more weeks the report opens with real data from the pitch run: ' + str(rp))
        ok('Pitch mode' in pp.inner_text('.win12 h1') and pp.locator('.lock10').count() == 0 and not pp.evaluate("!!PO_UI.state.over"), f'[{tag}] pitch: the report carries the Pitch mode tag, is not locked, and opening it does not end the run')
        nosway(pp, 'pitch report'); shot(pp, '06-pitch-report', True)
        with pp.expect_download(timeout=40000) as dl: pp.evaluate("PO_UI.ACT.rpPdf()")
        pdf = SHOTS / f'b8-{tag}-pitch-report.pdf'; dl.value.save_as(str(pdf)); text = subprocess.run(['pdftotext', '-layout', str(pdf), '-'], capture_output=True, text=True).stdout; pages = text.count('\f')
        ok(dl.value.suggested_filename == f'people-ops-pitch-report-week-{rp["lastW"]}.pdf' and pages >= 6 and text.count('Pitch mode') >= pages, f'[{tag}] pitch: the PDF export carries the Pitch mode tag on every page ({text.count("Pitch mode")} of {pages})')
        ok(f'Early read, week {rp["lastW"]}' in text and '7 weeks played' in text, f'[{tag}] pitch: the PDF is an early read before week 12, with the weeks really played')
        pp.evaluate("PO_UI.ACT.tab({tab: 'calendar'})"); pp.wait_for_selector('.win12 .pal12'); pp.evaluate("PO_UI.UI.dlg = null; PO_UI.UI.speed = 4; PO_UI.ACT.run()"); wf(pp, "PO_UI.UI.dlg && (PO_UI.UI.dlg.type === 'week' || PO_UI.UI.dlg.type === 'urgent')", 40000)
        while pp.evaluate("PO_UI.UI.dlg.type") == 'urgent':
            pp.evaluate("PO.respondEvent(PO_UI.state, PO_UI.UI.dlg.item, 'attend'); PO_UI.UI.dlg = null; PO_UI.UI.running = true; PO_UI.tick()"); wf(pp, "PO_UI.UI.dlg && (PO_UI.UI.dlg.type === 'week' || PO_UI.UI.dlg.type === 'urgent')", 40000)
        ok(pp.evaluate("PO_UI.state.week") == 9 and not pp.evaluate("!!PO_UI.state.over"), f'[{tag}] pitch: close the report and run the next week, again and again')
        # nothing is saved or recorded
        posts = [u for m, u in reqs['pitch'] if m != 'GET']; plays = [u for m, u in reqs['pitch'] if '/api/play' in u]
        ok(not posts and not plays, f'[{tag}] pitch: no write to the server and no play API call: ' + str(posts + plays))
        ok((pp.evaluate("Object.keys(localStorage).length"), pp.evaluate("Object.keys(sessionStorage).length")) == ls0, f'[{tag}] pitch: nothing kept on the device')
        ad.reload(); ad.wait_for_selector('.ad11 .at-r'); ok(ad.locator('.ad11 .at-r').count() == rows_before, f'[{tag}] pitch: nothing appears on the admin tester list')
        pp.evaluate("PO_UI.UI.dlg = null; PO_UI.render()"); pp.evaluate("PO_UI.ACT.pitchExit()"); pp.wait_for_selector('.ad11 .at-top', timeout=20000); ok(pp.url.endswith('/admin'), f'[{tag}] Exit pitch mode returns to the admin page')
        pp.close()
        # a tester session cannot open it
        c3 = ctx(); x = c3.new_page(); x.route('**/*', route); x.goto(BASE + '/admin/pitch'); x.wait_for_selector('.lg-msg', timeout=15000)
        ok('opens from the admin page' in x.inner_text('.lg-msg') and x.evaluate("typeof PO") == 'undefined' and x.evaluate("typeof PO_THREE") == 'undefined', f'[{tag}] pitch: without an admin session the page holds no game')
        st = x.evaluate("fetch('/api/admin/pitch').then(r => r.status)"); ok(st == 401, f'[{tag}] pitch: the code is refused without an admin session ({st})'); c3.close()

        if not phone:
            # the same seed with the office on and off: the same game state and the same report after 12 weeks
            pin = 'Date.now = () => 1796900000000;'; out = {}
            for name, init in (('on', pin), ('off', pin + 'window.PO_OFFICE_OFF = 1;')):
                cx = ctx(init, motion='reduce'); cx.add_cookies(ca.cookies()); p2 = page(cx); p2.goto(BASE + '/admin/pitch'); p2.wait_for_selector('.pitch12', timeout=40000)
                if name == 'on':   # this context asks for reduced motion: nothing counts up, nothing animates in, the office stands still
                    p2.wait_for_timeout(300); rm = p2.evaluate("[PO_UI.UI.counted12 || 0, document.querySelectorAll('.dash12.in12, .win12.in12').length, document.querySelector('.obj12 .o-r b').textContent, Math.round(+document.querySelector('.obj12 .o-r b').getAttribute('data-cu') * 100) + '%']")
                    ok(rm[0] == 0 and rm[1] == 0 and rm[2] == rm[3], f'[{tag}] reduced motion: no count-up and no entry animation, the numbers show at once: ' + str(rm))
                    p2.evaluate("PO_UI.ACT.pageClose()"); p2.wait_for_timeout(300); s0 = p2.evaluate("PO_OFFICE.simMs"); p2.wait_for_timeout(700)
                    ok(p2.locator('#office12 canvas').count() == 1 and p2.evaluate("PO_OFFICE.simMs") == s0, f'[{tag}] reduced motion: the office is drawn and stands still')
                ok(p2.evaluate("!!(window.PO_OFFICE && PO_OFFICE.ok)") == (name == 'on'), f'[{tag}] office {name}: the office is ' + name)
                wk = p2.evaluate(DRIVE % 12); out[name] = (wk, p2.evaluate(CORE), p2.evaluate(CORE_REPORT), p2.evaluate("window.PO_OFFICE && PO_OFFICE.ok ? PO_OFFICE.simMs : 0")); cx.close()
            ok(out['on'][0] == 18 and out['off'][0] == 18 and out['on'][3] > 100000 and out['off'][3] == 0, f'[{tag}] 12 weeks played with the office on (it lived {out["on"][3] / 1000:.0f} s) and off')
            ok(out['on'][1] == out['off'][1], f'[{tag}] same seed, office on and off: the same game state after 12 weeks')
            ok(out['on'][2] == out['off'][2], f'[{tag}] same seed, office on and off: the same report after 12 weeks')
            R12 = json.loads(out['on'][2]); ok(R12['level'] == 'full' and R12['year'] is True and R12['weeks'] == 17 and len(R12['wbw']) == 5, f'[{tag}] pitch after week 12: the full report, in 4-week columns: ' + str([R12['level'], R12['year'], R12['weeks'], len(R12['wbw'])]))
            # the frame rate cap, measured where this machine can draw faster than the cap: a small desktop window, shadows left to the game
            cs = ctx(size={'width': 940, 'height': 520}, keep=False); cs.add_cookies(ca.cookies()); ps = page(cs); ps.goto(BASE + '/admin/pitch'); ps.wait_for_selector('.pitch12', timeout=40000)
            ok(ps.locator('.win12').count() == 1 and ps.locator('#office12 canvas').count() == 1 and not ps.evaluate("PO_OFFICE.phone()"), f'[{tag}] a small desktop window is still a desktop: page as a window, office behind')
            def fps(pg, secs=4):
                f0 = pg.evaluate("PO_OFFICE.frames"); t0 = time.time(); pg.wait_for_timeout(secs * 1000); return (pg.evaluate("PO_OFFICE.frames") - f0) / (time.time() - t0)
            ps.evaluate("PO_UI.ACT.pageClose()"); ps.wait_for_timeout(1500)
            try: wf(ps, "!PO_OFFICE.shadows", 25000)   # a slow machine: wait until the game has switched its soft shadows off, then measure
            except AssertionError: pass                 # a fast machine keeps them
            ps.wait_for_timeout(800); closed = fps(ps); ps.evaluate("PO_UI.ACT.tab({tab: 'dashboard'})"); ps.wait_for_timeout(1200); opened = fps(ps)
            notes.append(f'[{tag}] small desktop window (940 x 520): {closed:.1f} frames a second with no page, {opened:.1f} with a page open (cap 20); soft shadows {"on" if ps.evaluate("PO_OFFICE.shadows") else "switched off by the game"}')
            ok(closed > 23, f'[{tag}] no page open: this machine draws faster than the cap ({closed:.1f} a second), so the cap can be measured')
            ok(14 <= opened <= 20.6, f'[{tag}] page open: the office holds the reduced rate, about 20 frames a second: {opened:.1f}')
            cs.close()
            # a device with no 3D drawing: the game still works, pages open as windows over a plain background
            cw = ctx('const gc0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/.test(t) ? null : gc0.apply(this, arguments); };'); cw.add_cookies(ca.cookies()); pw2 = cw.new_page(); pw2.route('**/*', route)
            pw2.on('pageerror', lambda e: errors.append(f'[{tag}] no 3D pageerror: {e}'))   # three.js reports the missing 3D context on the console; that is the case under test, so only uncaught errors count here
            pw2.goto(BASE + '/admin/pitch'); pw2.wait_for_selector('.pitch12', timeout=40000); pw2.wait_for_timeout(400)
            ok(pw2.evaluate("PO_OFFICE.failed === true && document.documentElement.classList.contains('no-office12')") and pw2.locator('.win12 .dash12').count() == 1, f'[{tag}] no 3D drawing on the device: the office is left out and the dashboard opens')
            pw2.click('.x12'); ok(pw2.locator('.win12').count() == 0 and pw2.locator('.app .side').is_visible(), f'[{tag}] no 3D drawing: closing a page leaves the menu, nothing breaks')
            pw2.click('.side-item[data-tab=calendar]'); ok(pw2.locator('.win12 .pal12').count() == 1, f'[{tag}] no 3D drawing: pages still open from the menu')
            pw2.evaluate("PO_UI.UI.dlg = null; PO_UI.UI.speed = 4; PO_UI.ACT.run()"); wf(pw2, "PO_UI.UI.dlg && (PO_UI.UI.dlg.type === 'week' || PO_UI.UI.dlg.type === 'urgent')", 40000)
            ok(pw2.evaluate("PO_UI.state.day") >= 1 or pw2.evaluate("PO_UI.state.week") > 6, f'[{tag}] no 3D drawing: the week still runs'); cw.close()
        txt = ad.evaluate("document.body.innerText"); ok('—' not in txt and '–' not in txt, f'[{tag}] no long dashes')
        br.close()

def over(pg, box):   # a real browser repeats "dragover" while the pointer rests; the test browser sends one per move
    pg.mouse.move(box['x'] + box['width'] / 2 + 2, box['y'] + box['height'] / 2 + 2); pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.wait_for_timeout(120)
def h_slot(pg, i): return pg.evaluate(f"PO_UI.UI.pick && PO_UI.UI.pick.i === {i}")

which = sys.argv[1] if len(sys.argv) > 1 else 'all'
def fresh(width, height, tag):
    subprocess.run(['psql', os.environ['DATABASE_URL'], '-qc', 'DROP TABLE IF EXISTS po_runs, po_testers, po_codes, po_attempts, po_migrations CASCADE'], check=True)
    srv = subprocess.Popen(['node', str(ROOT / 'scripts' / 'dev-server.js')], env=dict(os.environ, PORT=str(PORT)), stdout=subprocess.PIPE)
    srv.stdout.readline()
    try: run(width, height, tag)
    except Exception as e: import traceback; errors.append(f'[{tag}] stopped: {type(e).__name__}: {str(e)[:300]} | ' + ' | '.join(l.strip()[:160] for l in traceback.format_exc().splitlines()[-4:-1]))
    finally: srv.kill(); srv.wait()
t0 = time.time()
if which in ('desk', 'all'): fresh(1440, 900, 'desk')
if which in ('phone', 'all'): fresh(390, 844, 'phone')
for n in notes: print('NOTE', n)
for e in errors: print(e)
print(f'BUILD8 CHECKS: {passed[0]} passed, {len(errors)} failed, {time.time() - t0:.0f} s')
print('BUILD8 ERRORS:', len(errors))
sys.exit(1 if errors else 0)
