"""v0.11 online walkthrough in a real browser against the local server and Postgres.
Run: . test/online/env.sh && python3 test/online.py [desk|phone|all]   (starts its own server on port 4402)"""
import os, sys, json, time, hmac, hashlib, struct, base64, subprocess, pathlib, urllib.request
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'shots'; SHOTS.mkdir(exist_ok=True)
PORT = 4402; BASE = f'http://localhost:{PORT}'
errors = []

def wf(pg, expr, timeout=15000):
    # waits by polling with evaluate: the pages forbid eval (CSP), which Playwright's own wait_for_function needs
    end = time.time() + timeout / 1000
    while time.time() < end:
        if pg.evaluate(expr): return True
        pg.wait_for_timeout(100)
    raise AssertionError('timed out waiting for: ' + expr[:120])

def totp():
    k = base64.b32decode(os.environ['ADMIN_TOTP_SECRET'].upper() + '=' * (-len(os.environ['ADMIN_TOTP_SECRET']) % 8))
    hm = hmac.new(k, struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest(); o = hm[-1] & 15
    return '%06d' % ((struct.unpack('>I', hm[o:o + 4])[0] & 0x7fffffff) % 1000000)

FF = """(n => { const S = PO_UI.state; let g = 0; const stop = S.week + n; while (!S.over && S.week < stop && g++ < 400) { if (S.day === 0 && S.phase === 'plan') { PO.openWarns9(S).forEach(w => { const p = S.people[w.subj.pids[0]]; if (p && PO.working(p)) PO.addBlock(S, { t: 'one', pid: p.id }); }); if (S.payrun && !S.payrun.approved) PO.payApprove(S); } const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.UI.run = null; PO_UI.UI.dlg = null; PO_UI.h.save(); PO_UI.render(); return PO_UI.flush11(); })(%d)"""

def run(width, height, tag):
    jspdf = (ROOT / 'test' / 'fixtures' / 'jspdf-4.2.1.umd.min.js').read_text()
    def route(r):
        u = r.request.url
        if u.startswith(BASE): r.continue_()
        elif u == 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js': r.fulfill(status=200, content_type='application/javascript', body=jspdf)
        else: r.abort()
    phone = width < 900
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        def ctx():
            c = br.new_context(viewport={'width': width, 'height': height}, accept_downloads=True, is_mobile=phone, has_touch=phone)
            c.add_init_script('window.PO_OFFICE_OFF = 1;')   # v0.12: this suite checks sign-in, saving and the admin page; the office has its own suite (test/build8.py)
            return c
        def page(c):
            pg = c.new_page(); pg.route('**/*', route)
            pg.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror: {e}'))
            pg.on('console', lambda m: errors.append(f'[{tag}] console: {m.text}') if m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text else None)
            return pg
        def nosway(pg, why): assert pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), why + ': nothing scrolls sideways'
        def shot(pg, n): pg.wait_for_timeout(250); pg.screenshot(path=str(SHOTS / f'{tag}-{n}.png'))
        def tall(pg, why):
            if phone: assert pg.evaluate("[...document.querySelectorAll('.gate10 input:not([type=checkbox]), .gate10 .btn, .ad11 .btn, .ad11 .ib11, .dlg .btn')].filter(b => b.offsetParent).every(b => b.getBoundingClientRect().height >= 44)"), why + ': touch targets 44 px or more'

        # ---------- admin: sign in, create two testers ----------
        ca = ctx(); ad = page(ca); ad.goto(BASE + '/admin'); ad.wait_for_selector('#si-pass')
        assert ad.evaluate("typeof PO_UI") == 'undefined' and ad.is_disabled('#si-go'), 'admin sign-in: no admin or game code before sign-in'
        ad.fill('#si-pass', '11111111'); ad.fill('#si-code', totp()); ad.click('#si-go'); ad.wait_for_selector('.lg-err:not(:empty)', timeout=8000)
        assert 'Passcode or authenticator code is incorrect.' in ad.inner_text('.lg-err'), 'admin: wrong passcode refused'
        nosway(ad, 'admin sign-in'); tall(ad, 'admin sign-in'); shot(ad, '01-admin-signin')
        ad.fill('#si-pass', os.environ['ADMIN_PASSCODE']); ad.fill('#si-code', totp()); ad.click('#si-go'); ad.wait_for_selector('.ad11 .at-top', timeout=15000)
        wf(ad, "PO_UI.UI.ad11 && !PO_UI.UI.ad11.loading")
        def create(modes, note):
            ad.click('[data-act=ad11New]'); ad.wait_for_selector('.dlg [data-act=ad11NewDo]')
            for m in ['y', 'a']:
                if m in modes: ad.click(f'.dlg [data-act=ad11Mode][data-v={m}]')
            ad.fill('#note11', note); ad.click('.dlg [data-act=ad11NewDo]'); ad.wait_for_selector('.dlg .big11')
            code = ad.inner_text('.dlg .big11').strip(); assert len(code) == 6 and code.isdigit(), 'admin: a 6-digit code is shown'
            ad.click('.dlg [data-act=closeDlg]'); return code
        c1 = create(['q'], 'Nicha, tester one'); c2 = create(['q', 'y'], 'Second <b>person</b>')
        wf(ad, f"document.querySelectorAll('.ad11 .at-r').length >= 2")
        assert 'Not claimed' in ad.locator('.ad11 .at-r').first.inner_text() and ad.locator('.ad11 .at-r b').count() == 0, 'admin: new testers read Not claimed, notes shown as text'
        nosway(ad, 'admin list'); tall(ad, 'admin list'); shot(ad, '02-admin-list')
        if phone: assert ad.evaluate("getComputedStyle(document.querySelector('.ad11 .at-head')).display") == 'none', 'admin phone: the table is cards'
        tips = ad.evaluate("[...document.querySelectorAll('.ad11 .ib11')].map(b => b.getAttribute('aria-label') + '|' + b.innerHTML)")
        icons = {}
        for t in tips:
            lab, svg = t.split('|', 1); lab = lab.split(' (')[0]
            key = {'Early read': 'view', 'Open the report': 'report', 'Early read as PDF': 'pdf', 'Report as PDF': 'pdf', 'Allow another run': 'again', 'Another run is already allowed': 'again'}.get(lab, lab)
            icons.setdefault(svg, set()).add(key)
        assert all(len(v) == 1 for v in icons.values()), 'admin: no icon is used for two different actions: ' + str([v for v in icons.values() if len(v) > 1])

        # ---------- tester one: sign-in page has no game ----------
        ct = ctx(); tp = page(ct); tp.goto(BASE + '/'); tp.wait_for_selector('#lg-code')
        assert tp.evaluate("typeof PO") == 'undefined' and tp.evaluate("document.documentElement.outerHTML.indexOf('admin')") < 0, 'tester: no game and no admin link before sign-in'
        assert tp.is_disabled('#lg-go'); tp.fill('#lg-code', '12a34'); assert tp.input_value('#lg-code') == '1234', 'tester: digits only'
        tp.fill('#lg-code', '000000'); wf(tp, "document.querySelector('.lg-err').textContent.length > 0")
        assert 'No such code' in tp.inner_text('.lg-err'), 'tester: a wrong code says so'
        tp.fill('#lg-code', c1); wf(tp, "document.querySelector('#lg-mode').innerText.indexOf('12 weeks') >= 0")
        tp.fill('#lg-name', 'Nicha K.'); assert tp.is_disabled('#lg-go'), 'tester: Start waits for the tick'
        tp.click('.lg-consent summary'); ct_txt = tp.inner_text('.lg-consent')
        assert 'Singapore' in ct_txt and 'Do not copy or share it' in ct_txt and 'this device' not in ct_txt.split('What for')[0], 'tester: consent text matches the server'
        tp.click('#lg-ok'); assert tp.is_enabled('#lg-go'); nosway(tp, 'tester sign-in'); tall(tp, 'tester sign-in'); shot(tp, '03-login')
        tp.click('#lg-go'); tp.wait_for_selector('.app', timeout=20000); wf(tp, "PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'tut'")
        assert tp.evaluate("PO.lenOf(PO_UI.state)") == 12 and tp.evaluate("PO_UI.state.run11.n") == 1 and tp.evaluate("PO_UI.state.lic11") != '__PO_LIC__', 'tester: run 1, 12 weeks, licensed copy'
        tp.evaluate("PO_UI.ACT.tutSkip()"); tp.click('[data-act=objPick][data-id=people]'); tp.click('[data-act=commit9]')
        assert 'Nicha K.' in tp.inner_text('.me10'), 'tester: name in the top bar'
        assert tp.locator('[data-act=saveMenu]').count() == 0 and tp.locator('[data-act=newAsk]').count() == 0, 'tester: no save points, no New game'
        tp.evaluate("PO_UI.ACT.tab({tab: 'results'})"); assert tp.locator('.lock10').count() == 1, 'tester: Results locked while playing'
        tp.evaluate("PO_UI.ACT.tab({tab: 'dashboard'})")
        tp.evaluate(FF % 2); wf(tp, "PO_UI.sync11.sent >= PO_UI.sync11.rev")
        st_before = tp.evaluate("JSON.stringify(PO_UI.state)")
        nosway(tp, 'tester game'); shot(tp, '04-game')

        # admin sees Online now
        ad.evaluate("PO_UI.UI.dlg = null"); ad.evaluate("document.querySelector('[data-act=ad11Out]') && 0"); ad.reload(); ad.wait_for_selector('.ad11 .at-r')
        r1 = ad.locator(f'.ad11 .at-r:has(.code11:text-is("{c1}"))'); assert 'Online now' in r1.inner_text() and 'Nicha K.' in r1.inner_text() and '3 of 12' in r1.inner_text(), 'admin: Online now, name, weeks: ' + r1.inner_text()
        assert r1.locator('[data-act=ad11Open]').is_disabled(), 'admin: no early read before week 5'

        # second device refused; reload on the same device resumes the same state
        c2x = ctx(); t2p = page(c2x); t2p.goto(BASE + '/'); t2p.wait_for_selector('#lg-code'); t2p.fill('#lg-code', c1); t2p.fill('#lg-name', 'Nicha K.'); t2p.click('#lg-ok'); wf(t2p, "!document.getElementById('lg-go').disabled"); t2p.click('#lg-go')
        wf(t2p, "document.querySelector('.lg-err').textContent.length > 0"); assert 'another device' in t2p.inner_text('.lg-err'), 'second device refused'
        t3p = page(c2x); t3p.goto(BASE + '/'); t3p.wait_for_selector('#lg-code'); t3p.fill('#lg-code', c1); t3p.fill('#lg-name', 'Somebody'); t3p.click('#lg-ok'); wf(t3p, "!document.getElementById('lg-go').disabled"); t3p.click('#lg-go')
        t3p.wait_for_selector('.taken10'); assert 'This code is already in use' in t3p.inner_text('.taken10'), 'a different name is refused'
        nosway(t3p, 'taken'); shot(t3p, '05-taken'); t3p.close(); t2p.close()
        tp.reload(); tp.wait_for_selector('.app', timeout=20000)
        assert tp.evaluate("JSON.stringify(PO_UI.state)") == st_before or tp.evaluate("PO_UI.state.week") == 3, 'tester: reload resumes the same week'
        assert tp.evaluate("PO_UI.state.seed") == json.loads(st_before)['seed'], 'tester: same game after reload'

        # admin unlocks; the other device can take over; the first is told to stop
        ad.locator(f'.ad11 .at-r:has(.code11:text-is("{c1}")) [data-act=ad11Unlock]').click(); ad.wait_for_timeout(400)
        t4p = page(c2x); t4p.goto(BASE + '/'); t4p.wait_for_selector('#lg-code'); t4p.fill('#lg-code', c1); t4p.fill('#lg-name', 'nicha k.'); t4p.click('#lg-ok'); wf(t4p, "!document.getElementById('lg-go').disabled"); t4p.click('#lg-go')
        t4p.wait_for_selector('.app', timeout=20000); assert t4p.evaluate("PO_UI.state.week") == 3, 'after Unlock device, the same name resumes on the other device'
        tp.evaluate("document.dispatchEvent(new Event('visibilitychange'))")   # the page's next heartbeat
        tp.wait_for_selector('.stop11', timeout=8000); assert 'another device' in tp.inner_text('.stop11'), 'the first device stops when another takes over'
        nosway(tp, 'stopped'); shot(tp, '06-stopped'); tp.close()

        # play on to week 6: early read for the admin, still locked for the tester
        t4p.evaluate("PO_UI.UI.dlg = null"); t4p.evaluate(FF % 3); wf(t4p, "PO_UI.sync11.sent >= PO_UI.sync11.rev"); assert t4p.evaluate("PO_UI.state.week") == 6
        ad.reload(); ad.wait_for_selector('.ad11 .at-r'); r1 = ad.locator(f'.ad11 .at-r:has(.code11:text-is("{c1}"))')
        r1.locator('[data-act=ad11Open]').click(); ad.wait_for_selector('.view10 #the-report', timeout=15000)
        assert 'Early read, week 6' in ad.inner_text('.view10 .v10-bar') and 'Run 1 for this tester. No runs played before.' in ad.inner_text('.view10'), 'admin: early read with the run line'
        assert ad.locator('[data-act=commit9], [data-act=newDo], .app .side').count() == 0, 'admin: no way into play'
        with ad.expect_download(timeout=30000) as dl: ad.click('.view10 .v10-bar [data-act=ad11Pdf]')
        assert dl.value.suggested_filename == 'people-ops-report-Nicha-K-run-1-early-read-week-6.pdf', 'admin: early read PDF: ' + dl.value.suggested_filename
        assert ad.evaluate("PO_UI.UI.lastPdf8.pages") >= 8, 'admin: the PDF has the full report'
        nosway(ad, 'admin early read'); shot(ad, '07-early')
        ad.click('[data-act=ad11Back]'); ad.wait_for_selector('.ad11 .at-r')
        t4p.evaluate("PO_UI.ACT.tab({tab: 'results'})"); assert t4p.locator('.lock10').count() == 1, 'tester: still locked at week 6'

        # finish: the tester sees the report; the admin's report is the same
        t4p.evaluate("PO_UI.ACT.tab({tab: 'dashboard'})"); t4p.evaluate(FF % 10); wf(t4p, "PO_UI.sync11.sent >= PO_UI.sync11.rev")
        assert t4p.evaluate("!!PO_UI.state.over"), 'the run ends'
        t4p.evaluate("PO_UI.ACT.tab({tab: 'results'})"); t4p.wait_for_selector('#the-report')
        assert 'finished and saved' in t4p.inner_text('.send10') and t4p.locator('.lock10').count() == 0, 'tester: report open, run saved'
        tester_state = t4p.evaluate("JSON.stringify(PO_UI.state)"); tester_card = t4p.evaluate("PO_UI.reportCard10(PO_UI.state)"); tester_rep = t4p.evaluate("JSON.stringify(PO.report10(PO_UI.state))")
        nosway(t4p, 'tester report'); shot(t4p, '08-tester-report')
        ad.reload(); ad.wait_for_selector('.ad11 .at-r'); r1 = ad.locator(f'.ad11 .at-r:has(.code11:text-is("{c1}"))')
        assert 'Submitted' in r1.inner_text(), 'admin: Submitted'
        shot(ad, '08b-admin-list-done'); r1.locator('.ad11-name').click(); ad.wait_for_selector('.stats11')
        stats = ad.inner_text('.stats11'); assert 'Runs played' in stats and 'Weeks run on Auto' in stats and 'Cash, start to now' in stats and 'Cohesion, start to now' in stats and 'Objective progress' in stats, 'admin: tester stats'
        nosway(ad, 'admin tester'); tall(ad, 'admin tester'); shot(ad, '09-admin-tester')
        ad.locator('.runs11 [data-act=ad11Open]').first.click(); ad.wait_for_selector('.view10 #the-report', timeout=15000)
        assert ad.evaluate("JSON.stringify(PO_UI.state)") == tester_state, 'the admin opens the exact state the tester ended with'
        # same data, same words and numbers; only chart drawing sizes follow the page width
        geo = r'\s(x|y|width|height|viewBox|cx|cy|r|x1|x2|y1|y2|d|points|transform|style)="[^"]*"'
        import re as _re
        assert ad.evaluate("JSON.stringify(PO.report10(PO_UI.state))") == tester_rep, 'the admin report data equals the tester report data'
        assert _re.sub(geo, '', ad.evaluate("PO_UI.reportCard10(PO_UI.state)")) == _re.sub(geo, '', tester_card), 'the admin report equals the tester report'
        ad.click('[data-act=ad11Back]'); ad.wait_for_selector('.stats11')
        # after submitting: reload ends the session, the code no longer signs in
        t4p.reload(); t4p.wait_for_selector('.lg-msg'); assert 'no longer signs in' in t4p.inner_text('.lg-msg'), 'tester: after the run, the code no longer signs in'
        # allow another run
        ad.click('.at-acts [data-act=ad11Allow]'); ad.wait_for_timeout(500)
        t4p.fill('#lg-code', c1); t4p.fill('#lg-name', 'Nicha K.'); t4p.click('#lg-ok'); wf(t4p, "!document.getElementById('lg-go').disabled"); t4p.click('#lg-go'); t4p.wait_for_selector('.app', timeout=20000)
        assert t4p.evaluate("PO_UI.state.run11.n") == 2 and t4p.evaluate("PO_UI.state.run11.before") == 1, 'another run: run 2, 1 played before'
        t4p.close()
        # deactivate and delete (tester two)
        ad.click('[data-act=ad11Back]'); ad.wait_for_selector('.ad11 .at-r'); r2 = ad.locator(f'.ad11 .at-r:has(.code11:text-is("{c2}"))')
        r2.locator('[data-act=ad11Off]').click(); ad.click('.dlg [data-act=ad11OffDo]'); ad.wait_for_timeout(500)
        assert 'Deactivated' in ad.locator(f'.ad11 .at-r:has(.code11:text-is("{c2}"))').inner_text(), 'admin: Deactivated'
        ad.locator(f'.ad11 .at-r:has(.code11:text-is("{c2}")) [data-act=ad11Del]').click(); ad.wait_for_selector('#del11'); nosway(ad, 'delete'); tall(ad, 'delete dialog'); shot(ad, '10-delete')
        ad.fill('#del11', 'delete'); ad.click('.dlg [data-act=ad11DelDo]'); ad.wait_for_timeout(300); assert ad.locator('#del11').count() == 1, 'admin: delete needs DELETE in capitals'
        ad.fill('#del11', 'DELETE'); ad.click('.dlg [data-act=ad11DelDo]'); wf(ad, f"!document.body.innerText.includes('{c2}')")
        # the admin's browser cannot play
        ap = page(ca); ap.goto(BASE + '/'); ap.wait_for_selector('#lg-code'); ap.fill('#lg-code', c1); wf(ap, "document.querySelector('.lg-err').textContent.length > 0")
        assert 'admin cannot play' in ap.inner_text('.lg-err'), 'the admin cannot play in the same browser'
        txt = ad.evaluate("document.body.innerText"); assert '—' not in txt and '–' not in txt, 'no long dashes'
        br.close()

which = sys.argv[1] if len(sys.argv) > 1 else 'all'
def fresh(width, height, tag):
    # each run: an empty database and a fresh server
    subprocess.run(['psql', os.environ['DATABASE_URL'], '-qc', 'DROP TABLE IF EXISTS po_runs, po_testers, po_codes, po_attempts, po_migrations CASCADE'], check=True)
    srv = subprocess.Popen(['node', str(ROOT / 'scripts' / 'dev-server.js')], env=dict(os.environ, PORT=str(PORT)), stdout=subprocess.PIPE)
    srv.stdout.readline()
    try: run(width, height, tag)
    finally: srv.kill(); srv.wait()
if which in ('desk', 'all'): fresh(1440, 900, 'on-desk')
if which in ('phone', 'all'): fresh(390, 844, 'on-phone')
for e in errors: print(e)
print('ONLINE ERRORS:', len(errors))
sys.exit(1 if errors else 0)
