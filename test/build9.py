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

        # the 1:1 window (v0.13.1): the order of its parts, the target switch, the dashboard line, a promise as a tick box
        g.evaluate(f"(() => {{ const S = PO_UI.state, p = S.people['{pid}']; p.loadSeen = 1.3; PO.log(S, 'bad', p.name + ' missed a client deadline.', {{ pid: p.id }}); }})()")
        g.evaluate(f"PO_UI.ACT.oneAsk({{ pid: '{pid}', opts: '1' }})"); g.wait_for_selector('.dlg .sw13')
        heads = [h for h in g.evaluate("Array.from(document.querySelectorAll('.dlg h4')).map(h => h.innerText.trim().toLowerCase())")]
        rank = lambda h: 0 if h == 'how often' else 1 if h == 'talk about' else 2 if h == 'a recent event' else 3 if h == 'their team' else 4 if h.startswith('about ') else 9
        ok(heads[0] == 'how often' and heads[1] == 'talk about' and heads[-1].startswith('about ') and [rank(h) for h in heads] == sorted(rank(h) for h in heads) and 9 not in [rank(h) for h in heads], f'[{tag}] 1:1: How often, Talk about, A recent event, Their team, About the person, in that order: {heads}')
        ok([t.strip() for t in g.locator('.dlg .sw13 button').all_inner_texts()] == ['Steady', 'Stretch', 'Extreme'], f'[{tag}] 1:1: Agree a target is one line with a three-way switch')
        g.click('.dlg .sw13 button[data-v=extreme]'); g.wait_for_timeout(120)
        ok(g.evaluate("PO_UI.UI.pick.topic.k === 'target13' && PO_UI.UI.pick.topic.v === 'extreme'") and g.get_attribute('.dlg .sw13 button[data-v=extreme]', 'aria-pressed') == 'true', f'[{tag}] 1:1: flipping the switch to Extreme makes it the talking point')
        lst, sel = g.locator('.dlg .dash13-list').is_visible(), g.locator('.dlg .dash13-sel').is_visible()
        ok((sel and not lst) if phone else (lst and not sel), f'[{tag}] 1:1: the dashboard figure is a ' + ('drop-down on a phone' if phone else 'list on a desktop'))
        ok(g.evaluate("Array.from(document.querySelectorAll('.dlg .dash13-sel option')).some(o => o.value === 'demand') && document.querySelectorAll('.dlg .dash13-list [data-v=demand]').length === 1"), f'[{tag}] 1:1: the market figures are in the same line')
        if phone: g.select_option('.dlg .dash13-sel', 'workload')
        else: g.click('.dlg .dash13-list [data-v=workload]')
        g.wait_for_timeout(150); ok(g.evaluate("PO_UI.UI.pick.topic.k === 'dash' && PO_UI.UI.pick.topic.v === 'workload' && !PO_UI.UI.pick.topic.pr"), f'[{tag}] 1:1: a figure picked is the talking point, with no promise yet')
        ok(g.locator('.dlg [data-act=pickPromise13]').count() >= 2 and g.locator('.dlg [data-act=pickPromise13][data-what=load]').count() == 1 and g.locator('.dlg [data-act=pickPromise13][data-what=fix]').count() >= 1 and g.locator('.dlg .due13').count() == 0, f'[{tag}] 1:1: a tick box sits on the problem and on the workload; no separate promise list')
        g.click('.dlg [data-act=pickPromise13][data-what=load]'); g.wait_for_timeout(150)
        ok(g.get_attribute('.dlg [data-act=pickPromise13][data-what=load]', 'aria-checked') == 'true' and g.evaluate("PO_UI.UI.pick.topic.k === 'stat13' && PO_UI.UI.pick.topic.pr.what === 'load'") and g.locator('.dlg .due13 [data-act=due13]').count() == 4, f'[{tag}] 1:1: ticking it makes the promise part of the talking point and asks for the week')
        g.click('.dlg .due13 [data-act=due13][data-v="2"]'); g.wait_for_timeout(120); ok(g.evaluate("PO_UI.UI.pick.topic.pr.due") == 2, f'[{tag}] 1:1: the promise is due in 2 weeks')
        clean(g, '1:1 window'); nosway(g, '1:1 window'); g.evaluate("document.querySelector('.dlg .sw13').scrollIntoView({ block: 'start' })"); shot(g, '05-one-on-one')
        g.click('.dlg [data-act=pickPromise13][data-what=load]'); g.wait_for_timeout(120); ok(g.evaluate("PO_UI.UI.pick.topic.k === 'stat13' && !PO_UI.UI.pick.topic.pr"), f'[{tag}] 1:1: unticking keeps the talking point and drops the promise')
        g.click('.dlg [data-act=pickPromise13][data-what=load]'); g.wait_for_timeout(120)
        w0 = g.evaluate("PO_UI.state.week")
        g.evaluate(f"(() => {{ const S = PO_UI.state, t = JSON.parse(JSON.stringify(PO_UI.UI.pick.topic)); PO_UI.UI.dlg = null; PO_UI.UI.pick = null; PO.clearWeek(S); PO.addBlock(S, {{ t: 'one', pid: '{pid}', topic: t }}); let g2 = 0; while (S.week === {w0} && g2++ < 12) {{ const r = PO.runDay(S); if (r.pending) PO.respondEvent(S, r.pending, 'attend'); }} PO_UI.render(); }})()")
        ok(g.evaluate(f"PO.openPromises13(PO_UI.state, '{pid}').some(x => x.what === 'load' && x.dueWeek === {w0} + 2)"), f'[{tag}] the 1:1 is held: a lighter workload is promised by week {w0 + 2}')
        g.evaluate(f"PO_UI.ACT.seePerson({{ id: '{pid}' }})"); g.wait_for_selector('.kv13'); ok('a lighter workload by week' in g.inner_text('.kv13'), f'[{tag}] the profile lists the promise')

        # the calendar: every cell one size; a double click on a 1:1 opens it for editing
        g.evaluate(f"(() => {{ const S = PO_UI.state, ids = {STAFF}.slice(0, 3).map(p => p.id); PO.clearWeek(S); PO.addBlock(S, {{ t: 'one', pid: '{pid}' }}); PO.addBlock(S, {{ t: 'coffee', pids: ids }}); PO.addBlock(S, {{ t: 'own', task: 'strategy' }}); PO_UI.UI.dlg = null; PO_UI.go('calendar'); PO_UI.render(); }})()")
        g.wait_for_selector('.cal-grid .blk'); g.wait_for_timeout(200)
        hs = g.evaluate("Array.from(new Set(Array.from(document.querySelectorAll('.cal-grid .blk')).filter(b => b.offsetParent).map(b => Math.round(b.getBoundingClientRect().height))))")
        ok(len(hs) == 1, f'[{tag}] calendar: every cell is the same height: {hs}'); nosway(g, 'calendar') if not phone else None; shot(g, '09-calendar')
        if phone:
            fr = g.evaluate("(() => { const r = document.querySelector('.own-row.free10'); if (!r) return null; const a = r.getBoundingClientRect(), m = r.querySelector('.mono').getBoundingClientRect(), b = r.querySelector('button.add').getBoundingClientRect(); return [m.right <= a.right + 1, b.top < m.bottom + 4 && b.right <= a.right + 1, r.scrollWidth <= r.clientWidth + 1]; })()")
            ok(fr is None or all(fr), f'[{tag}] phone: the "no weekly need" note stays inside its card and the add button stays on the row: {fr}')
        slot = g.evaluate("PO_UI.state.cal.findIndex(b => b && b.t === 'one')")
        g.evaluate(f"PO_UI.ACT.slot({{ i: '{slot}' }}); PO_UI.ACT.slot({{ i: '{slot}' }})"); g.wait_for_timeout(200)
        ok(g.evaluate("PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'pick' && PO_UI.UI.pick && PO_UI.UI.pick.edit && PO_UI.UI.pick.step === 'topic'") and g.locator('.dlg .blkacts13 [data-act=edit13]').count() == 3 and g.locator('.dlg .sw13').count() == 1, f'[{tag}] calendar: a double click on a 1:1 opens it for editing (how often, talking point), with Move, Copy and Remove')
        g.click('.dlg .blkacts13 [data-act=edit13][data-v=remove]'); g.wait_for_timeout(150); ok(g.evaluate("!PO_UI.state.cal.some(b => b && b.t === 'one') && !PO_UI.UI.dlg"), f'[{tag}] calendar: Remove takes the 1:1 off the calendar')
        dot = g.evaluate("(() => { const d = document.createElement('div'); d.innerHTML = '<span class=\"dots\"><i class=\"on s4\"></i><i class=\"on s4\"></i><i></i></span>'; document.body.appendChild(d); const a = d.querySelectorAll('i'), r = a[0].getBoundingClientRect(), r2 = a[2].getBoundingClientRect(); d.remove(); return [Math.round(r.width), Math.round(r.height), Math.round(r2.width)]; })()")
        ok(dot[0] == dot[2] and dot[0] == dot[1], f'[{tag}] a level-4 skill gauge is drawn as dots, the same size as the others: {dot}')
        sw, pill = g.locator('.spdsw').first.is_visible(), g.locator('.spd').first.is_visible()
        ok((pill and not sw) if phone else (sw and not pill), f'[{tag}] speed: ' + ('a tap button on a phone' if phone else 'a three-position switch on a desktop'))
        if not phone:
            g.click('.spdsw button[data-v="4"]'); g.wait_for_timeout(150); ok(g.evaluate("PO_UI.UI.speed") == 4 and g.get_attribute('.spdsw', 'data-v') == '4' and g.get_attribute('.spdsw button[data-v="4"]', 'aria-checked') == 'true', f'[{tag}] speed: the switch moves to 4 times')
            g.wait_for_timeout(300)
            mid = g.evaluate("""(() => { const sw = document.querySelector('.spdsw'), k = sw.querySelector('i').getBoundingClientRect(); return Array.from(sw.querySelectorAll('button')).map(b => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), q = b.getBoundingClientRect(); return [+((t.left + t.right) / 2 - (q.left + q.right) / 2).toFixed(2), +((t.top + t.bottom) / 2 - (q.top + q.bottom) / 2).toFixed(2), b.getAttribute('aria-checked') === 'true' ? +((k.left + k.right) / 2 - (q.left + q.right) / 2).toFixed(2) : 0]; }); })()""")
            ok(len(mid) == 3 and all(abs(m[0]) <= 1 and abs(m[1]) <= 1.5 and abs(m[2]) <= 1 for m in mid), f'[{tag}] speed: 1x, 2x and 4x each sit in the middle of their part of the switch, and the knob sits on the chosen one (offsets in px: {mid})')

        # a new position: sections, the head as default manager, a second head, the CEO Office
        g.evaluate("PO_UI.go('org'); PO_UI.ACT.addPosAsk()"); g.wait_for_selector('.dlg select[data-f=tpl]')
        ok(g.evaluate("Array.from(document.querySelectorAll('.dlg select[data-f=tpl] optgroup')).map(o => o.label)") == ['CEO Office', 'Sales', 'Delivery', 'Finance', 'HR & Admin', 'IT'], f'[{tag}] new position: the list is in sections')
        ok(g.evaluate("document.querySelector('.dlg select[data-f=mgr]').value") == 'hd', f'[{tag}] new position: a Consultant reports to the Head of Delivery by default')
        g.select_option('.dlg select[data-f=tpl]', 'accountant'); g.wait_for_timeout(150); ok(g.evaluate("document.querySelector('.dlg select[data-f=mgr]').value") == 'fm', f'[{tag}] new position: picking Accountant moves Reports to to the Finance Manager')
        g.select_option('.dlg select[data-f=mgr]', 'hm'); g.wait_for_timeout(150); ok(g.evaluate("document.querySelector('.dlg select[data-f=mgr]').value") == 'hm', f'[{tag}] new position: the player can still change it')
        g.select_option('.dlg select[data-f=tpl]', 'head_sales'); g.wait_for_timeout(150)
        ok(g.evaluate("document.querySelector('.dlg select[data-f=mgr]').value === 'ceo' && document.querySelector('.dlg select[data-f=mgr]').disabled") and 'already has a head' in g.inner_text('.dlg'), f'[{tag}] new position: a second Head of Sales reports to you, with a warning')
        clean(g, 'new position'); nosway(g, 'new position'); shot(g, '08-new-position')
        g.select_option('.dlg select[data-f=tpl]', 'secretary'); g.wait_for_timeout(150); g.click('.dlg [data-act=addPosDo]'); g.wait_for_timeout(300)
        ok(g.evaluate("PO_UI.state.order.some(id => PO_UI.state.pos[id].tpl === 'secretary' && PO_UI.state.pos[id].dept === 'co' && PO_UI.state.pos[id].mgr === 'ceo')") and g.evaluate("Array.from(document.querySelectorAll('.division .dl b')).some(b => b.innerText.trim() === 'CEO Office')"), f'[{tag}] the Secretary sits in the CEO Office, shown as its own group on the chart')
        # the chart keeps the player's own position and zoom after a move
        mv = g.evaluate(STAFF + ".filter(p => PO.posOf(PO_UI.state, p).dept === 'delivery' && !PO.posOf(PO_UI.state, p).isMgr)[0].pos")
        g.evaluate("(() => { const U = PO_UI.UI; U.userView = true; U.zoom = 0.62; U.panX = 91; U.panY = 57; PO_UI.render(); })()"); g.wait_for_timeout(150)
        v0 = g.evaluate("[PO_UI.UI.zoom, Math.round(PO_UI.UI.panX), Math.round(PO_UI.UI.panY)]")
        g.evaluate(f"(() => {{ PO_UI.UI.dlg = {{ type: 'move', pos: '{mv}', mgr: 'fm' }}; PO_UI.ACT.moveDo(); }})()"); g.wait_for_timeout(250)
        v1 = g.evaluate("[PO_UI.UI.zoom, Math.round(PO_UI.UI.panX), Math.round(PO_UI.UI.panY)]")
        ok(g.evaluate(f"PO_UI.state.pos['{mv}'].mgr") == 'fm' and v0 == v1, f'[{tag}] org chart: after a move the position and zoom stay where the player put them: {v0} / {v1}')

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

FILL = """(target => { const S = PO_UI.state; const jobs = ['ae','consultant','consultant','accountant','hr_officer','sr_consultant','sales_coord','it_specialist','secretary','consultant','ae','pm'];
  let i = 0, g = 0; while (PO.desksAt13(S, 'hq') < target && g++ < 200) { const tpl = jobs[i++ % jobs.length]; const r = PO.addPosition(S, tpl, PO.defaultMgr13(S, tpl)); if (r.err) return r.err; const c = S.cands.filter(c => c.forPos === r.id)[0]; if (c) { c.interviewed = true; const h = PO.hire(S, c.id, r.id); if (h && h.pid) { S.people[h.pid].sick = 0; S.people[h.pid].offWhy = null; } } }
  PO_UI.render(); return PO.desksAt13(S, 'hq'); })"""
INFO = "(() => { const i = PO_OFFICE.info(); return { desks: i.desks, floor: i.floor, grid: i.grid, mode: i.mode, over: i.over, fixtures: i.fixtures, tables: i.tables, people: i.people, zones: i.zones, ok: i.ok, path: PO_OFFICE.pathOk(), speed: i.speed, frames: i.frames, names: i.names, sizes: i.nameSize, how: i.how, spare: i.spareCols }; })()"
NAMES = """(() => { const i = PO_OFFICE.info(), S = PO_UI.state, r = PO_OFFICE.el.getBoundingClientRect();
  const on = [...new Set(S.order.filter(id => id !== 'ceo' && PO.locOfUnit(S, S.pos[id].dept) === 'hq').map(id => S.pos[id].dept))];
  return { names: i.names, on, at: i.names.map(d => { const p = PO_OFFICE.nameAt(d); return p ? [Math.round(p.x), Math.round(p.y), p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom, PO_DATA.DEPTS[d].color] : null; }) }; })()"""
def painted(path, at, tol=46):
    """How many dots of the picture near a name are in the department's own colour (the paint of the name)."""
    from PIL import Image
    im = Image.open(path).convert('RGB'); n = 0; c = tuple(int(at[3][k:k + 2], 16) for k in (1, 3, 5))
    for y in range(max(0, at[1] - 26), min(im.height, at[1] + 27)):
        for x in range(max(0, at[0] - 44), min(im.width, at[0] + 45)):
            q = im.getpixel((x, y))
            if abs(q[0] - c[0]) + abs(q[1] - c[1]) + abs(q[2] - c[2]) <= tol: n += 1
    return n

def run_floor(width, height, tag):
    """The office itself (switched on): a fixed floor per office size, packed when over capacity; names on hover; people at the game's speed."""
    phone = width < 900
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        c = br.new_context(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone)
        pg = c.new_page(); pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        pg.on('pageerror', lambda e: errors.append(f'[{tag}] floor pageerror: {e}'))
        pg.on('console', lambda m: errors.append(f'[{tag}] floor console: {m.text}') if m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text else None)
        pg.goto(BASE + '/admin'); pg.wait_for_selector('#si-pass'); pg.fill('#si-pass', os.environ['ADMIN_PASSCODE']); pg.fill('#si-code', totp()); pg.click('#si-go'); pg.wait_for_selector('.ad11 .at-top', timeout=15000)
        pg.goto(BASE + '/admin/pitch#new=q'); pg.wait_for_selector('.app', timeout=30000); wf(pg, "PO_UI.UI.dlg && PO_UI.UI.dlg.type === 'tut'")
        pg.evaluate("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=people]'); pg.click('[data-act=commit9]'); pg.wait_for_timeout(600)
        pg.evaluate("PO_UI.state.cash = 9e7; PO_UI.UI.open12 = false; PO_UI.render()"); wf(pg, "window.PO_OFFICE && PO_OFFICE.ok && PO_OFFICE.info().desks > 0", 20000)
        SH = ROOT / 'shots'
        def look(name, keep=True):
            pg.evaluate("PO_UI.UI.open12 = false; PO_UI.UI.bell = false; PO_UI.render()"); pg.wait_for_timeout(1400); i = pg.evaluate(INFO)
            if keep: pg.screenshot(path=str(SH / f'b9-{tag}-floor-{name}.png'))
            return i
        i0 = look('small-start')
        ok(i0['floor'] == '6x4' and i0['grid'] == '39x21' and i0['mode'] == 0 and i0['fixtures'] == 1 and i0['desks'] == pg.evaluate("PO.desksAt13(PO_UI.state, 'hq')"), f'[{tag}] floor: a small office is one fixed floor, a desk for every seat: {i0}')
        # v0.13.3: the departments stand apart while the floor has room, each with its name on the floor
        nm = pg.evaluate(NAMES)
        ok(sorted(nm['names']) == sorted(nm['on']) and all(a and a[2] for a in nm['at']) and 'none' not in i0['how'] and min(i0['sizes']) >= 0.3, f'[{tag}] floor at the start: every department has its name on the floor, in view, and a gap or a new column after it: {nm} {i0["how"]} {i0["sizes"]}')
        if not phone:
            dots = [painted(str(SH / f'b9-{tag}-floor-small-start.png'), a) for a in nm['at']]
            print(f'  [{tag}] names on the floor at the start, [x, y, in view, colour]: {nm["at"]}; dots in that colour near each: {dots}', flush=True)
            ok(min(dots) >= 30, f'[{tag}] floor at the start: each name is painted in its department\'s colour (dots in that colour near each name: {dots})')
        sp = pg.evaluate("""(() => { const mk = (cols, rows) => { const s = []; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) s.push({ c, r, end: r === rows - 1 }); return s; }, cl = {0:1,1:1,2:1,3:1,4:1,5:1}, g = a => a.map((n, i) => ({ dept: 'd' + i, seats: Array(n).fill(0) }));
          const roomy = PO_OFFICE.spread(g([3, 5, 2]), mk(6, 4), cl), full = PO_OFFICE.spread(g([8, 8, 8]), mk(6, 4), cl), tight = PO_OFFICE.spread(g([5, 5, 5, 5, 3]), mk(6, 4), cl), over = PO_OFFICE.spread(g([9, 8, 8]), mk(6, 4), cl);
          return { roomy: roomy.how, full: full.how, tight: [tight.used, tight.how.filter(h => h !== 'none').length], over: over }; })()""")
        ok(sp['roomy'] == ['break', 'break', 'gap'] and sp['full'] == ['end', 'end', 'end'] and sp['tight'][0] <= 24 and sp['tight'][1] >= 1 and sp['over'] is None, f'[{tag}] floor plan: with room every department starts a new column; a full floor has no gaps; one free place goes to one gap; too many seats is refused: {sp}')
        pg.evaluate("PO_UI.state.locs.hq.office = 1; PO_UI.render()"); m0 = look('medium-start', keep=not phone); nm1 = pg.evaluate(NAMES)
        ok(m0['mode'] == 0 and m0['spare'] >= 1 and sorted(m0['names']) == sorted(nm1['on']) and all(a and a[2] for a in nm1['at']), f'[{tag}] floor, a bigger office with the same people: whole empty columns between the departments, every name on the floor: {m0}')
        pg.evaluate("PO_UI.state.locs.hq.office = 0; PO_UI.render()")
        want = {'small': (0, '6x4', 24, 30), 'medium': (1, '8x5', 38, 47), 'large': (2, '10x6', 60, 75)}
        for nm, (lv, fl, cap, lim) in want.items():
            pg.evaluate(f"PO_UI.state.locs.hq.office = {lv}")
            ok(pg.evaluate(FILL + f"({cap})") == cap, f'[{tag}] floor {nm}: filled to its capacity of {cap}')
            a = look(f'{nm}-full', keep=not phone or nm == 'small')
            ok(a['floor'] == fl and a['desks'] == cap and a['mode'] == 0 and a['over'] == 0 and a['path'], f'[{tag}] floor {nm}, full: {cap} desks as built, nobody over: {a}')
            fn = pg.evaluate(NAMES); ok(len(a['names']) >= 1 and len(a['names']) <= len(fn['on']) and all(x and x[2] for x in fn['at']) and a['spare'] == 0, f'[{tag}] floor {nm}, full: no empty columns left; the departments that reach the front edge keep their name there: {a["names"]} of {fn["on"]}')
            ok(pg.evaluate(FILL + f"({lim})") == lim and 'no room for another desk' in pg.evaluate("JSON.stringify(PO.addPosition(PO_UI.state, 'consultant', 'hd'))"), f'[{tag}] floor {nm}: desks up to {lim}, then refused')
            b = look(f'{nm}-over', keep=not phone or nm == 'small')
            ok(b['grid'] == a['grid'] and b['desks'] == lim and b['mode'] >= 1 and b['fixtures'] == 0 and b['over'] == lim - cap and b['path'], f'[{tag}] floor {nm}, over: the walls do not move, the rows close up, {lim - cap} desks over: {b}')
            ok(b['names'] == [], f'[{tag}] floor {nm}, over capacity: too packed for names, none is drawn: {b["names"]}')
            ok(pg.evaluate("PO_UI.state.order.filter(id => ['co', 'it'].includes(PO_UI.state.pos[id].dept)).length") >= 2 and b['zones'] >= 6, f'[{tag}] floor {nm}: CEO Office and IT are groups of their own on the floor')
        ok(b['tables'] == 2, f'[{tag}] floor large: the meeting area has two tables')
        f0 = pg.evaluate("PO_OFFICE.info().frames"); pg.wait_for_timeout(2000); fps = (pg.evaluate("PO_OFFICE.info().frames") - f0) / 2
        print(f'  [{tag}] frames a second with {b["people"]} people on the large floor, drawn on the CPU of this test machine: {fps:.1f}', flush=True)
        ok(fps >= 3, f'[{tag}] floor: the full large floor still draws ({fps:.1f} frames a second on this test machine)')
        pg.evaluate("PO_UI.UI.speed = 4; PO_UI.render()"); pg.wait_for_timeout(300); ok(pg.evaluate("PO_OFFICE.info().speed") == 4, f'[{tag}] people move at the game speed (4 times)')
        pg.evaluate("PO_UI.UI.speed = 1; PO_UI.render()")
        spot = pg.evaluate("""(() => { const a = PO_OFFICE.actors.filter(x => x.st === 'sit' && !x.boss)[2]; const v = a.g.position.clone(); v.y += 0.85; v.project(PO_OFFICE.camera); const r = PO_OFFICE.el.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; })()""")
        if phone:
            pg.touchscreen.tap(spot[0], spot[1]); pg.wait_for_timeout(500)
            ok(pg.evaluate("!document.getElementById('office12-tip') || document.getElementById('office12-tip').hidden"), f'[{tag}] no name label on touch'); pg.evaluate("PO_UI.UI.open12 = false; PO_UI.UI.dlg = null; PO_UI.render()")
        else:
            pg.mouse.move(spot[0] - 3, spot[1] - 3); pg.mouse.move(spot[0], spot[1]); pg.wait_for_timeout(600)
            tip = pg.evaluate("(() => { const t = document.getElementById('office12-tip'), h = PO_OFFICE.info().hover; return [t && !t.hidden ? t.textContent : '', h && PO_UI.state.people[h] ? PO_UI.state.people[h].name : '']; })()")
            ok(tip[0] != '' and tip[0] == tip[1], f'[{tag}] hovering over a person shows their name: {tip}')
            pg.screenshot(path=str(SH / f'b9-{tag}-floor-hover.png'))
            pg.mouse.move(5, height - 5); pg.wait_for_timeout(400); ok(pg.evaluate("document.getElementById('office12-tip').hidden"), f'[{tag}] the name goes when the mouse leaves')
        br.close()

def fresh(width, height, tag):
    subprocess.run(['psql', os.environ['DATABASE_URL'], '-qc', 'DROP TABLE IF EXISTS po_runs, po_testers, po_codes, po_attempts, po_migrations CASCADE'], check=True)
    srv = subprocess.Popen(['node', str(ROOT / 'scripts' / 'dev-server.js')], env=dict(os.environ, PORT=str(PORT)), stdout=subprocess.PIPE)
    srv.stdout.readline()
    try: (run_floor if FLOOR else run)(width, height, tag)
    except Exception as e: import traceback; errors.append(f'[{tag}] stopped: {type(e).__name__}: {str(e)[:300]} | ' + ' | '.join(l.strip()[:160] for l in traceback.format_exc().splitlines()[-4:-1]))
    finally: srv.kill(); srv.wait()
which = sys.argv[1] if len(sys.argv) > 1 else 'all'; t0 = time.time(); FLOOR = False
if which in ('desk', 'all'): fresh(1440, 900, 'desk')
if which in ('phone', 'all'): fresh(390, 844, 'phone')
FLOOR = True
if which in ('floor', 'floor-desk', 'all'): fresh(1440, 900, 'desk')
if which in ('floor', 'floor-phone', 'all'): fresh(390, 844, 'phone')
for e in errors: print('ERROR', e[:500])
print(f'BUILD 9 SCREENS: {passed[0]} checks passed, {len(errors)} failed, {time.time() - t0:.0f} s')
sys.exit(1 if errors else 0)
