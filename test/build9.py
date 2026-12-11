"""v0.13 (Build 9) in a real browser against the local server and Postgres: the new request cards, the reason switch, targets and promises
in the 1:1 picker, the profile, asking the team before a policy change, orders, the notice choice, and the admin page's
"New unsaved game" and "Play a copy". The office is switched off here: it has its own suite (test/build8.py).
Run: . test/online/env.sh && python3 test/build9.py [desk|phone|all]   (starts its own server on port 4409)"""
import os, sys, json, time, hmac, hashlib, struct, base64, subprocess, pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 4409; BASE = f'http://localhost:{PORT}'
errors = []; passed = [0]
BAN = re.compile(r'vroom|expectancy|instrumentality|valence|mcclelland|herzberg|hygiene|motivator|justice|distributive|procedural|interactional|hackman', re.I)

def ok(cond, msg):
    if cond: passed[0] += 1
    else: errors.append(msg); print('  FAIL:', msg, flush=True)
def wf(pg, expr, timeout=15000):
    end = time.time() + timeout / 1000
    while time.time() < end:
        if pg.evaluate(expr): return True
        pg.wait_for_timeout(60)
    raise AssertionError('timed out waiting for: ' + expr[:140])
def totp():
    k = base64.b32decode(os.environ['ADMIN_TOTP_SECRET'].upper() + '=' * (-len(os.environ['ADMIN_TOTP_SECRET']) % 8))
    hm = hmac.new(k, struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest(); o = hm[-1] & 15
    return '%06d' % ((struct.unpack('>I', hm[o:o + 4])[0] & 0x7fffffff) % 1000000)

DRIVE = """(n => { const S = PO_UI.state; const stop = S.week + n; let g = 0; while (!S.over && S.week < stop && g++ < 600) { if (S.day === 0 && S.phase === 'plan') PO_BOTS.sensible(S); const r = PO.runDay(S); if (r.pending) { const it = S.inbox.filter(x => x.id === r.pending)[0]; if (it) PO.respondEvent(S, it.id, 'attend'); } } PO_UI.render(); return S.week; })"""
STAFF = "Object.values(PO_UI.state.people).filter(p => p.id !== 'ceo' && p.status === 'active' && PO.working(p))"

def run(width, height, tag):
    phone = width < 900
    def route(r):
        if r.request.url.startswith(BASE): r.continue_()
        else: r.abort()
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        c = br.new_context(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone)
        c.add_init_script('window.PO_OFFICE_OFF = 1;')
        writes = {}
        def page(name, own=False):
            cx = c
            if own: cx = br.new_context(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone); cx.add_init_script('window.PO_OFFICE_OFF = 1;')
            pg = cx.new_page(); pg.route('**/*', route); writes[name] = []
            pg.on('pageerror', lambda e: errors.append(f'[{tag}] {name} pageerror: {e}'))
            pg.on('console', lambda m: errors.append(f'[{tag}] {name} console: {m.text}') if m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text else None)
            pg.on('request', lambda r: writes[name].append((r.method, r.url.replace(BASE, ''))) if r.method != 'GET' else None)
            return pg
        def nosway(pg, why): ok(pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f'[{tag}] {why}: nothing scrolls sideways')
        def clean(pg, why): ok(not BAN.search(pg.inner_text('body')), f'[{tag}] {why}: no theory word on the screen')
        SH = ROOT / 'shots'; SH.mkdir(exist_ok=True)
        def shot(pg, n): pg.wait_for_timeout(250); pg.screenshot(path=str(SH / f'b9-{tag}-{n}.png'))
        def cards(pg): return pg.locator('.bell-wrap .bl-card.ask13').count()

        # ---------- admin: sign in; the two new buttons ----------
        ad = page('admin'); ad.goto(BASE + '/admin'); ad.wait_for_selector('#si-pass')
        ad.fill('#si-pass', os.environ['ADMIN_PASSCODE']); ad.fill('#si-code', totp()); ad.click('#si-go'); ad.wait_for_selector('.ad11 .at-top', timeout=15000)
        wf(ad, "PO_UI.UI.ad11 && !PO_UI.UI.ad11.loading")
        ok(ad.locator('[data-act=ad11Fresh]').count() == 1 and 'New unsaved game' in ad.inner_text('[data-act=ad11Fresh]'), f'[{tag}] admin: a New unsaved game button beside Pitch mode')
        ad.click('[data-act=ad11Fresh]'); ad.wait_for_selector('.dlg [data-act=ad11FreshGo]')
        ok(ad.locator('.dlg [data-act=ad11FreshGo]').count() == 3, f'[{tag}] admin: 12 weeks, 1 year or assessment'); ad.click('.dlg [data-act=closeDlg]')
        ad.click('[data-act=ad11New]'); ad.wait_for_selector('.dlg [data-act=ad11NewDo]'); ad.fill('#note11', 'Build 9'); ad.click('.dlg [data-act=ad11NewDo]'); ad.wait_for_selector('.dlg .big11')
        code = ad.inner_text('.dlg .big11').strip(); ad.click('.dlg [data-act=closeDlg]')

        # ---------- a new unsaved game: the same game a tester gets, and nothing is written ----------
        g = page('fresh'); g.goto(BASE + '/admin/pitch#new=q'); g.wait_for_selector('.app', timeout=30000)
        wf(g, "PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'tut'")
        ok(g.evaluate("PO_UI.state.week === 1 && PO.lenOf(PO_UI.state) === 12 && PO_UI.PITCH12.kind === 'new' && !!PO_UI.state.th13"), f'[{tag}] new unsaved game: week 1 of a 12-week game, on the new rules')
        g.evaluate("PO_UI.ACT.tutSkip()"); g.click('[data-act=objPick][data-id=people]'); g.click('[data-act=commit9]'); g.wait_for_timeout(300)
        ok('Unsaved game' in g.inner_text('.pitch12'), f'[{tag}] new unsaved game: labelled on the screen')
        g.evaluate(DRIVE + "(2)")

        # news to tell the team
        g.evaluate("(() => { const S = PO_UI.state; S.backlog = S.backlog.filter(x => !PO.ASK13[x.kind]); PO.news13(S, 1, 'A key client has cut its order.', 't1'); PO_UI.UI.bell = true; PO_UI.render(); })()")
        g.wait_for_selector('.bell-wrap .bl-card.ask13'); n0 = cards(g)
        ok(n0 == 1 and g.locator('.bell-wrap .bl-card.ask13 [data-act=deliver13]').count() == 3 and 'Bad news to tell the team' in g.inner_text('.bell-wrap .bl-card.ask13'), f'[{tag}] bad news: one card, three ways to tell it')
        clean(g, 'news card'); nosway(g, 'news card'); shot(g, '01-news')
        g.click('.bell-wrap .bl-card.ask13 [data-act=deliver13][data-v=short]'); g.wait_for_timeout(200)
        ok(cards(g) == 0 and g.evaluate("PO_UI.state.cal.some(b => b && b.t === 'announce13') || (PO_UI.state.th13.pend || []).length > 0"), f'[{tag}] short announcement: the card goes, one block is booked')
        ok(g.evaluate("PO.describeBlock(PO_UI.state, { t: 'announce13' }).label") == 'Short announcement', f'[{tag}] the booked block has a name on the calendar')

        # a complaint: the wrong fix leaves it open, the matching one closes it
        pid = g.evaluate(STAFF + "[2].id")
        g.evaluate(f"(() => {{ const S = PO_UI.state; PO.pushBacklog(S, {{ kind: 'complain13', pid: '{pid}', c: 'tools', v: 0, due: 999, due13: S.week + 3, tries: 0 }}); PO_UI.UI.bell = true; PO_UI.render(); }})()")
        g.wait_for_selector('.bell-wrap .bl-card.ask13 [data-act=answer13]')
        ok(g.locator('.bell-wrap .bl-card.ask13 [data-act=answer13]').count() == 9, f'[{tag}] complaint: nine possible answers, no label that gives the kind away')
        g.click('.bell-wrap .bl-card.ask13 [data-act=answer13][data-v=recog]'); g.wait_for_timeout(200); shot(g, '02-complaint')
        ok(cards(g) == 1 and 'still on their mind' in g.inner_text('.bell-wrap .bl-card.ask13') and g.locator('.bell-wrap .bl-card.ask13 [data-act=answer13][data-v=recog]').is_disabled(), f'[{tag}] the wrong kind of answer: the complaint stays, that answer is used up')
        g.click('.bell-wrap .bl-card.ask13 [data-act=answer13][data-v=tools]'); g.wait_for_timeout(200)
        ok(cards(g) == 0, f'[{tag}] the matching answer closes the complaint')

        # a day off asked for: the reason switch, then the answer
        g.evaluate(f"(() => {{ const S = PO_UI.state; PO.pushBacklog(S, {{ kind: 'dayoff13', pid: '{pid}', due: 999, due13: S.week + 1 }}); PO_UI.UI.bell = true; PO_UI.render(); }})()")
        g.wait_for_selector('.bell-wrap .bl-card.ask13 [data-act=dayoff13]')
        ok(g.locator('.bell-wrap .bl-card.ask13 [data-act=dayoff13]').count() == 3 and g.get_attribute('.bell-wrap .bl-card.ask13 [data-act=reason13]', 'aria-pressed') == 'false', f'[{tag}] day off: give, promise for later or decline, with a reason switch')
        g.click('.bell-wrap .bl-card.ask13 [data-act=reason13]'); g.wait_for_timeout(150)
        ok(g.get_attribute('.bell-wrap .bl-card.ask13 [data-act=reason13]', 'aria-pressed') == 'true' and 'Reason given' in g.inner_text('.bell-wrap .bl-card.ask13 [data-act=reason13]'), f'[{tag}] the reason switch turns on')
        nosway(g, 'day-off card'); shot(g, '03-dayoff'); g.click('.bell-wrap .bl-card.ask13 [data-act=dayoff13][data-v=later]'); g.wait_for_timeout(200)
        ok(cards(g) == 0 and g.evaluate(f"PO.openPromises13(PO_UI.state, '{pid}').some(x => x.what === 'dayoff')"), f'[{tag}] not now: it becomes a promise with a date')
        ok(g.evaluate("(PO_UI.decisionsHtml(PO_UI.state).match(/data-act=\"reason13\"/g) || []).length === (PO_UI.decisionsHtml(PO_UI.state).match(/data-act=\"(decide|decideTrain)\" data-id=\"b\\d+\" data-v=\"(0|no)\"/g) || []).length"), f'[{tag}] every older request card has the reason switch beside Decline')
        g.evaluate("PO_UI.UI.bell = false; PO_UI.render()")

        # the profile: target, promises, what you have noticed, a day off
        g.evaluate(f"PO_UI.ACT.seePerson({{ id: '{pid}' }})"); g.wait_for_selector('.kv13')
        t = g.inner_text('.kv13')
        ok(all(k in t for k in ('Target', 'Your promises', 'What you have noticed', 'Day off')) and 'a day off by week' in t and 'Steady' in t, f'[{tag}] profile: target, promises, what you have noticed, day off')
        clean(g, 'profile'); nosway(g, 'profile'); g.evaluate("document.querySelector('.kv13').scrollIntoView({ block: 'center' })"); shot(g, '04-profile')
        g.click('.kv13 .prom13 [data-act=giveDayOff13]'); g.wait_for_timeout(200)
        ok(g.evaluate(f"PO_UI.state.people['{pid}'].off13 === PO_UI.state.week + 1 && PO.openPromises13(PO_UI.state, '{pid}').length === 0") and 'kept 1' in g.inner_text('.kv13'), f'[{tag}] the day off is given from the profile: the promise is kept')
        g.evaluate(f"(() => {{ const S = PO_UI.state, p = S.people['{pid}']; PO.hint13(S, p, null); PO_UI.render(); }})()")
        hint = g.evaluate(f"PO.hintText13(PO_UI.state, PO_UI.state.people['{pid}'])"); ok(hint in g.inner_text('.kv13') and not re.search(r'\b(ach|aff|pow)\b', g.inner_text('.kv13')), f'[{tag}] the profile shows a soft hint, never the tag')

        # the 1:1: agree a target, make a promise with a due week
        g.evaluate(f"PO_UI.ACT.oneAsk({{ pid: '{pid}', opts: '1' }})"); g.wait_for_selector('[data-act=pickTopic][data-k=target13]')
        ok(g.locator('[data-act=pickTopic][data-k=target13]').count() == 3 and g.locator('[data-act=pickTopic][data-k=promise13]').count() == 4 and g.locator('[data-act=pickSet][data-f=due13]').count() == 4, f'[{tag}] 1:1: three targets, four promises, a due week')
        clean(g, '1:1 picker'); nosway(g, '1:1 picker'); g.evaluate("document.querySelector('[data-act=pickTopic][data-k=target13]').scrollIntoView({ block: 'start' })"); shot(g, '05-one-on-one')
        g.click('[data-act=pickSet][data-f=due13][data-v="2"]'); g.wait_for_timeout(120); g.click('[data-act=pickTopic][data-k=promise13][data-v="train:2"]'); g.wait_for_timeout(120)
        ok(g.evaluate("PO_UI.UI.pick.topic && PO_UI.UI.pick.topic.k === 'promise13' && PO_UI.UI.pick.topic.v === 'train:2'"), f'[{tag}] 1:1: a promise of training in 2 weeks is the topic')
        g.click('[data-act=pickTopic][data-k=target13][data-v=stretch]'); g.wait_for_timeout(120)
        ok(g.evaluate("PO_UI.UI.pick.topic.k === 'target13' && PO_UI.UI.pick.topic.v === 'stretch'"), f'[{tag}] 1:1: a stretch target is the topic')
        w0 = g.evaluate("PO_UI.state.week")
        g.evaluate(f"(() => {{ const S = PO_UI.state; PO_UI.UI.dlg = null; PO_UI.UI.pick = null; PO.clearWeek(S); PO.addBlock(S, {{ t: 'one', pid: '{pid}', topic: {{ k: 'target13', v: 'stretch', label: 'Stretch target' }} }}); let g2 = 0; while (S.week === {w0} && g2++ < 12) {{ const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); }} PO_UI.render(); }})()")
        ok(g.evaluate(f"PO_UI.state.people['{pid}'].target") == 'stretch' and g.evaluate("PO_UI.state.th13.ev.some(e => e.k === 'target' && e.level === 'stretch')"), f'[{tag}] the 1:1 is held: the target is agreed and recorded')

        # Company Hub: ask the team first, or change now; an order with its ready week
        g.evaluate("PO_UI.go('company-hub'); PO_UI.UI.hubTab = 'policies'; PO_UI.render()"); g.wait_for_selector('[data-act=policy]')
        ok(g.locator('[data-act=policy][data-id=appeal]').count() == 1, f'[{tag}] hub: the Appeal process policy is listed')
        pol = g.evaluate("PO_DATA.POLICIES.filter(p => !PO.pol(PO_UI.state, 'hq', p.id) && !p.mand && !p.set && p.id !== 'appeal')[0].id")
        g.click(f'[data-act=policy][data-id={pol}]'); g.wait_for_selector('.dlg [data-act=ask13Do]')
        ok(g.locator('.dlg [data-act=ask13Do]').count() == 2 and 'Ask the team first' in g.inner_text('.dlg'), f'[{tag}] hub: a policy change asks first or changes now')
        clean(g, 'ask dialog'); nosway(g, 'ask dialog'); shot(g, '06-ask-first'); g.click('.dlg [data-act=ask13Do][data-v=ask]'); g.wait_for_timeout(200)
        ok(g.evaluate(f"!PO.pol(PO_UI.state, 'hq', '{pol}') && PO_UI.state.th13.polQ.some(q => !q.done) && (PO_UI.state.cal.some(b => b && b.t === 'consult13') || (PO_UI.state.th13.pend || []).length > 0)"), f'[{tag}] ask first: nothing changes yet, one block is booked')
        g.click('[data-act=policy][data-id=appeal]'); g.wait_for_selector('.dlg [data-act=ask13Do]'); g.click('.dlg [data-act=ask13Do][data-v=now]'); g.wait_for_timeout(200)
        ok(g.evaluate("!!PO.pol(PO_UI.state, 'hq', 'appeal')"), f'[{tag}] change now: the policy is on at once')
        g.evaluate("PO_UI.state.cash += 2000000; PO_UI.UI.hubTab = 'office'; PO_UI.render()"); g.wait_for_timeout(150)
        uid = g.evaluate("Object.keys(PO_DATA.UPGRADE).filter(id => !PO.up(PO_UI.state, id, 'hq') && !PO.canBuy(PO_UI.state, id, 'hq').err)[0]"); lead = g.evaluate(f"PO.leadOf13(PO_UI.state, 'up', '{uid}')")
        if g.locator(f'[data-act=buy][data-id={uid}]').count() == 0: g.evaluate("PO_UI.UI.hubTab = 'systems'; PO_UI.render()"); g.wait_for_timeout(150)
        ok(g.locator(f'[data-act=buy][data-id={uid}]').count() == 1 and f'ready in {lead} week' in g.inner_text(f'[data-act=buy][data-id={uid}]'), f'[{tag}] hub: an upgrade says how long it takes before you order ({uid}, {lead})')
        wk = g.evaluate("PO_UI.state.week"); g.click(f'[data-act=buy][data-id={uid}]'); g.wait_for_timeout(200)
        ok(g.locator(f'[data-act=buy][data-id={uid}]').count() == 0 and f'Ordered: ready in week {wk + lead}' in g.inner_text('body') and g.evaluate(f"!PO.up(PO_UI.state, '{uid}', 'hq')"), f'[{tag}] hub: ordered, paid, not yet working, with its ready week')
        nosway(g, 'hub with an order'); g.evaluate("(document.querySelector('.pill[data-ic=order13]') || document.body).scrollIntoView({ block: 'center' })"); shot(g, '07-order')

        # let go with notice: the person is shown as leaving
        vid = g.evaluate(STAFF + ".filter(p => !PO.posOf(PO_UI.state, p).isMgr)[0].id")
        g.evaluate(f"PO_UI.ACT.fireAsk({{ pid: '{vid}' }})"); g.wait_for_selector('.dlg [data-act=fireDo]')
        ok(g.locator('.dlg [data-act=fireDo][data-how=notice]').count() == 1, f'[{tag}] let go: leaves now, or works 4 more weeks')
        g.click('.dlg [data-act=fireDo][data-how=notice]'); g.wait_for_timeout(200)
        ok(g.evaluate(f"PO_UI.state.people['{vid}'].status === 'notice' && PO_UI.state.people['{vid}'].leaveAt === PO_UI.state.week + 4"), f'[{tag}] works 4 more weeks: on notice until then')
        g.evaluate("PO_UI.go('directory'); PO_UI.render()"); g.wait_for_timeout(200); ok('Leaving' in g.inner_text('body'), f'[{tag}] the directory shows the Leaving tag')
        ok(len(writes['fresh']) == 0, f'[{tag}] the unsaved game wrote nothing to the server: {writes["fresh"][:3]}')
        ok(g.evaluate("Object.keys(localStorage).length") == 0, f'[{tag}] and kept nothing on the device')

        # ---------- play a copy of a tester's run ----------
        tp = page('tester', own=True); tp.goto(BASE + '/'); tp.wait_for_selector('#lg-code')
        tp.fill('#lg-code', code); wf(tp, "document.querySelector('#lg-mode').innerText.indexOf('12 weeks') >= 0"); tp.fill('#lg-name', 'Copy Source'); tp.click('#lg-ok'); tp.click('#lg-go'); tp.wait_for_selector('.app', timeout=30000)
        wf(tp, "PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'tut'"); tp.evaluate("PO_UI.ACT.tutSkip()"); tp.click('[data-act=objPick][data-id=people]'); tp.click('[data-act=commit9]'); tp.wait_for_timeout(300)
        tp.evaluate("""(() => { const S = PO_UI.state; const B = { run(S) { S.inbox.forEach(it => { if (!it.done) PO.respondEvent(S, it.id, 'attend'); }); } }; let g = 0; while (S.week < 3 && g++ < 60) { const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); } PO_UI.h.save(); PO_UI.render(); })()""")
        tp.wait_for_timeout(2500)
        ad.reload(); ad.wait_for_selector('.ad11 .at-top'); wf(ad, "PO_UI.UI.ad11 && !PO_UI.UI.ad11.loading")
        run_id = ad.evaluate("(() => { const A = PO_UI.UI.ad11; const t = (A.testers || A.list || []).filter(x => x.name === 'Copy Source')[0]; return t && t.runs && t.runs[0] ? t.runs[0].id : null; })()")
        ok(bool(run_id) and ad.locator(f'[data-act=ad11Copy][data-run="{run_id}"]').count() >= 1, f'[{tag}] admin: the run has a Play a copy button')
        if run_id:
            before = ad.evaluate(f"fetch('/api/admin/run?id={run_id}').then(r => r.json()).then(g => JSON.stringify([g.run.status, JSON.parse(g.run.state).week, g.run.state.length]))")
            cp = page('copy'); cp.goto(BASE + f'/admin/pitch#run={run_id}'); cp.wait_for_selector('.app', timeout=30000); wf(cp, "PO_UI.state && PO_UI.PITCH12.kind === 'copy'")
            ok(cp.evaluate("PO_UI.state.week") == json.loads(before)[1] and 'Copy: nothing is saved' in cp.inner_text('.pitch12'), f'[{tag}] the copy opens at the week the run stands at, and says nothing is saved')
            wk2 = cp.evaluate(DRIVE + "(2)"); ok(wk2 == json.loads(before)[1] + 2, f'[{tag}] the copy plays on: week {wk2}')
            cp.wait_for_timeout(1500)
            after = ad.evaluate(f"fetch('/api/admin/run?id={run_id}').then(r => r.json()).then(g => JSON.stringify([g.run.status, JSON.parse(g.run.state).week, g.run.state.length]))")
            ok(before == after and len(writes['copy']) == 0, f'[{tag}] the tester\'s run is untouched and the copy wrote nothing: {before} / {after} / {writes["copy"][:2]}')
            clean(cp, 'copy')
        br.close()

def fresh(width, height, tag):
    subprocess.run(['psql', os.environ['DATABASE_URL'], '-qc', 'DROP TABLE IF EXISTS po_runs, po_testers, po_codes, po_attempts, po_migrations CASCADE'], check=True)
    srv = subprocess.Popen(['node', str(ROOT / 'scripts' / 'dev-server.js')], env=dict(os.environ, PORT=str(PORT)), stdout=subprocess.PIPE)
    srv.stdout.readline()
    try: run(width, height, tag)
    except Exception as e: import traceback; errors.append(f'[{tag}] stopped: {type(e).__name__}: {str(e)[:300]} | ' + ' | '.join(l.strip()[:160] for l in traceback.format_exc().splitlines()[-4:-1]))
    finally: srv.kill(); srv.wait()
which = sys.argv[1] if len(sys.argv) > 1 else 'all'; t0 = time.time()
if which in ('desk', 'all'): fresh(1440, 900, 'desk')
if which in ('phone', 'all'): fresh(390, 844, 'phone')
for e in errors: print('ERROR', e[:500])
print(f'BUILD 9 SCREENS: {passed[0]} checks passed, {len(errors)} failed, {time.time() - t0:.0f} s')
sys.exit(1 if errors else 0)
