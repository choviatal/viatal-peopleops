"""Browser test (v0.4): opens the built page in headless Chrome, walks through the v0.2, v0.3 and v0.4 change lists,
plays a few weeks, and fails on any page error."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'people-ops-v0.4.html').as_uri()
SHOTS = ROOT / 'shots'
SHOTS.mkdir(exist_ok=True)
errors = []
JS_FREE = "(() => { const S = PO_UI.state; for (let i = PO.minIndex(S); i < 20; i++) if (!S.cal[i]) return i; return -1; })()"
JS_PLACE_FREE = "(() => { const S = PO_UI.state, m = PO.slotMap(S, PO_UI.UI.place.b); for (let i = 0; i < 20; i++) if (m[i] === 'free') return i; return -1; })()"
# Tuesday afternoon (blocks 6 and 7) is kept clear in step 9: the urgent event the test forces that day takes whatever sits there, by design
JS_PLACE_FREE_NOT_TUE_PM = "(() => { const S = PO_UI.state, m = PO.slotMap(S, PO_UI.UI.place.b); for (let i = 0; i < 20; i++) if (m[i] === 'free' && i !== 6 && i !== 7) return i; return -1; })()"
SEED = os.environ.get('SEED')

def run(width=1440, height=900, tag='desk', weeks=5):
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
        def act(sel, **kw): pg.click(sel, **kw)
        def ev(js): return pg.evaluate(js)
        def tab(t): ev(f"PO_UI.ACT.tab({{tab: '{t}'}})"); pg.wait_for_timeout(100)
        def kinds(): return ev("PO_UI.state.cal.map(b => b ? b.t : null)")
        def icons_ok(scope=''): return pg.locator(scope + ' .feed li').count() == pg.locator(scope + ' .feed li .f-ic svg').count()

        # 1. tutorial: four pages, then the objective
        assert ev("PO_UI.UI.dlg.type") == 'tut'
        for i in range(4):
            shot(f'00-tutorial-{i+1}')
            act('.dlg-f .btn.primary')
        assert ev("PO_UI.UI.dlg.type") == 'objective', ev("PO_UI.UI.dlg")
        shot('01-objective'); act('[data-act=objPick][data-id=revenue]')
        assert ev("PO_UI.state.objective") == 'revenue' and ev("PO_UI.UI.dlg") is None
        shot('02-dashboard')
        # 2. cohesion explained
        act('[data-act=info][data-k=cohesion] >> nth=0'); pg.wait_for_selector('.dlg'); shot('03-cohesion'); act('[data-act=closeDlg]')
        # 3. the left pane collapses (desktop)
        if not phone:
            assert pg.locator('.side-brand [data-act=navMin]').count() == 1
            act('[data-act=navMin]'); assert pg.locator('.app.min').count() == 1; shot('04-nav-collapsed'); act('[data-act=navMin]'); assert pg.locator('.app.min').count() == 0
        # v0.3: focus on up to two dashboard tiles
        act('[data-act=focus][data-k=revenue]'); act('[data-act=focus][data-k=workload]'); act('[data-act=focus][data-k=morale]')
        assert ev("PO_UI.state.focus.length") == 2, ev("PO_UI.state.focus")
        assert pg.locator('.focus-bar').count() == 1 and pg.locator('[data-act=focus][data-k=vacancies]').count() == 1
        shot('04b-dashboard-focus')

        # 4. booking: what, who, when
        tab('calendar'); shot('05-calendar')
        act('[data-act=addAny]'); pg.wait_for_selector('.dlg'); shot('06-book-what')
        act('[data-act=pickAct][data-k=one]'); assert ev("PO_UI.UI.pick.step") == 'who'; shot('07-book-who')
        act('.row[data-act=pickWho] >> nth=0')
        assert ev("PO_UI.UI.pick.step") == 'topic'
        act('[data-act=pickSet][data-f=every][data-v="1"]'); act('[data-act=pickTopic][data-k=dash][data-v=workload]'); shot('07b-one-topic')
        assert ev("PO_UI.UI.pick.every") == 1 and ev("PO_UI.UI.pick.topic.v") == 'workload'
        act('[data-act=pickTopicOk]')
        assert ev("PO_UI.UI.place && PO_UI.UI.place.b.t") == 'one' and ev("PO_UI.UI.tab") == 'calendar' and ev("PO_UI.UI.place.modal") is False
        shot('08-book-when')
        busy = ev("(() => { const S = PO_UI.state, p = S.people[PO_UI.UI.place.b.pid]; const i = p.busy.find(x => !S.cal[x]); return i == null ? -1 : i; })()")
        target = busy if busy >= 0 else ev(JS_FREE)
        act(f'.blk[data-i="{target}"]')
        assert ev("PO_UI.UI.place") is None and kinds()[target] == 'one', kinds()
        assert ev("PO_UI.state.series.length") == 1 and ev(f"PO_UI.state.cal[{target}].series === PO_UI.state.series[0].id && PO_UI.state.cal[{target}].topic.v") == 'workload', 'a weekly 1:1 with a topic'
        assert pg.locator('.sr-row').count() == 1 and pg.locator('.blk .bi svg').count() >= 6, 'repeating 1:1s listed; blocks carry their icon'
        shot('09-booked-clash' if busy >= 0 else '09-booked')
        # from a chosen time: what, who, skill, done
        free = ev(JS_FREE); act(f'.blk[data-i="{free}"]'); act('[data-act=pickAct][data-k=coach]'); act('.row[data-act=pickWho] >> nth=1'); shot('10-coach-skill'); act('.row[data-act=pickVal] >> nth=0')
        assert kinds()[free] == 'coach', kinds()
        # v0.4: a block you booked: copy, edit, remove
        act(f'.blk[data-i="{free}"]'); assert ev("PO_UI.UI.dlg.type") == 'block'; shot('10b-block-actions')
        act('[data-act=blockCopy]'); assert ev("PO_UI.UI.place.b.t") == 'coach'; cp = ev(JS_PLACE_FREE); act(f'.blk[data-i="{cp}"]'); assert kinds().count('coach') == 2, kinds()
        act(f'.blk[data-i="{cp}"]'); act('[data-act=blockRemove]'); assert kinds().count('coach') == 1 and kinds()[cp] is None
        act(f'.blk[data-i="{target}"]'); act('[data-act=blockEdit]'); assert ev("PO_UI.UI.pick.step") == 'topic' and ev("PO_UI.UI.pick.every") == 1; shot('10c-block-edit'); act('[data-act=closeDlg]')
        # v0.4: a relax block
        act('[data-act=addAny]'); act('[data-act=pickAct][data-k=relax]'); act(f'.blk[data-i="{ev(JS_PLACE_FREE)}"]'); assert 'relax' in kinds()
        # learning: practice, then how
        act('[data-act=addAny]'); act('[data-act=pickAct][data-k=learn]'); shot('11-learn-which'); act('.row[data-act=pickVal] >> nth=0'); assert ev("PO_UI.UI.pick.step") == 'how'; shot('12-learn-how')
        act('.how[data-v=online]')
        assert ev("PO_UI.UI.place && PO_UI.UI.place.b.t") == 'learn', 'started from the Add button: you choose the time'
        act(f'.blk[data-i="{ev(JS_PLACE_FREE)}"]'); assert 'learn' in kinds()
        assert ev("PO_UI.state.cal.filter(b => b && b.t === 'learn')[0].how") == 'online'
        # v0.3: coffee chat with several people, then pick the time
        act('[data-act=addAny]'); act('[data-act=pickAct][data-k=coffee]'); assert ev("PO_UI.UI.pick.step") == 'who'
        act('[data-act=pickGrp] >> nth=1'); act('.row[data-act=pickWho] >> nth=1'); act('.row[data-act=pickWho] >> nth=2'); shot('12b-coffee-who')
        assert ev("PO_UI.UI.pick.pids.length") == 2; act('[data-act=pickMulti]')
        assert ev("PO_UI.UI.place && PO_UI.UI.place.b.t") == 'coffee', ev("PO_UI.UI.place")
        shot('12c-coffee-when'); cf = ev(JS_PLACE_FREE); act(f'.blk[data-i="{cf}"]'); assert kinds()[cf] == 'coffee', kinds()
        # v0.3: a town hall takes a double block that never crosses lunch
        act('[data-act=addAny]'); act('[data-act=pickAct][data-k=townhall]')
        if ev("!!PO_UI.UI.place"): act(f'.blk[data-i="{ev(JS_PLACE_FREE)}"]')
        k = kinds(); th = k.index('townhall'); assert th % 2 == 0 and k[th + 1] == 'cont', k
        shot('12d-double-block')
        ev("PO.setBlock(PO_UI.state, %d, null); PO_UI.ACT.tab({tab: 'calendar'})" % th); assert 'townhall' not in kinds() and 'cont' not in kinds()
        # 5. drag a block to another time (mouse)
        if not phone:
            dst = ev(JS_FREE)
            pg.drag_and_drop(f'.blk[data-i="{target}"]', f'.blk[data-i="{dst}"]')
            pg.wait_for_timeout(200)
            assert kinds()[dst] == 'one' and kinds()[target] is None, ('drag failed', target, dst, kinds())
            shot('13-dragged')
        # 6. a policy puts a fixed block on the calendar; dials; benefits; practices; office
        tab('company-hub'); shot('14-hub-policies')
        act('[data-act=policy][data-id=comms]'); act('[data-act=policy][data-id=hybrid]'); act('[data-act=polSet][data-id=hybrid][data-v="3"]')
        assert ev("PO.pol(PO_UI.state, 'hq', 'hybrid')") == 3 and 'mand' in kinds()
        shot('15-hub-policies-on')
        act('[data-act=hubTab][data-v=benefits]'); shot('16-hub-benefits'); act('[data-act=benefit][data-id=meal][data-v="1"]'); assert ev("PO_UI.state.benefits.meal") == 1
        act('[data-act=benefit][data-id=health][data-v="0"]'); pg.wait_for_selector('.dlg'); shot('17-benefit-cut'); act('[data-act=closeDlg]'); assert ev("PO_UI.state.benefits.health") == 1
        act('[data-act=hubTab][data-v=practices]'); shot('18-hub-practices')
        act('[data-act=hubTab][data-v=office]'); shot('19-hub-office')
        assert pg.locator('[data-act=buy][data-id=pantry]').is_disabled()
        act('[data-act=office]'); assert ev("PO_UI.state.locs.hq.office") == 1; assert not pg.locator('[data-act=buy][data-id=pantry]').is_disabled()
        act('[data-act=buy][data-id=rooms]'); shot('20-hub-office-medium')
        tab('calendar'); mi = kinds().index('mand')
        act(f'.blk[data-i="{mi}"]'); pg.wait_for_selector('.dlg'); assert ev("PO_UI.UI.dlg.type") == 'mand'; shot('21-fixed-block'); act('[data-act=closeDlg]')
        shot('22-calendar-fixed')

        # 7. org: profile toolbar, cover arrows, drag to move
        tab('org'); shot('23-org')
        assert pg.locator('[data-act=orgMode]').count() == 4
        act('[data-act=orgMode][data-v=load]'); assert pg.locator('.box.heat-unk').count() >= 1; shot('23b-org-heat')
        ev("Object.values(PO_UI.state.people).forEach(p => { p.loadSeen = PO_UI.state.week; }); PO_UI.ACT.tab({tab: 'org'})")
        assert pg.locator('.box.heat-unk').count() == 0 and pg.locator('.box.heat-0, .box.heat-1, .box.heat-2').count() >= 10; shot('23c-org-heat-seen')
        if not phone:
            pg.hover('[data-act=orgMode][data-v=rel]'); pg.wait_for_timeout(120)
            assert pg.locator('.tip').is_visible() and 'Relationships' in pg.inner_text('.tip'), pg.inner_text('.tip')
            shot('23d-hover-label'); pg.mouse.move(5, 5)
        act('[data-act=orgMode][data-v=report]')
        ev("PO_UI.ACT.orgSel({id: 'c1'})"); pg.wait_for_selector('.quick'); assert pg.locator('.blurb').count() == 1; shot('24-org-person')
        act('.tchk >> nth=0'); act('.tchk >> nth=1'); assert ev("PO_UI.UI.tsel.length") == 2 and pg.locator('.tsel-bar').count() == 1
        act('[data-act=assignT]'); pg.wait_for_selector('.dlg'); act('[data-act=assignTGrp][data-v=all]')
        act('.row[data-act=assignTWho] >> nth=0'); act('.row[data-act=assignTWho] >> nth=1'); shot('24b-assign-tasks'); act('[data-act=assignTDo]')
        assert ev("PO.sharers(PO_UI.state, PO_UI.state.pos.c1, PO_UI.state.pos.c1.tasks[0]).length") >= 2 and ev("PO_UI.UI.tsel.length") == 0, 'two tasks handed to two people'
        assert pg.locator('.links .cover').count() >= 1; shot('25-org-arrow')
        ev("PO_UI.ACT.orgSel({id: ''})"); assert pg.locator('.links .cover').count() == 0, 'arrows show only for the box you select'
        ev("""(() => { const S = PO_UI.state, ps = PO.people(S); ps.forEach(p => { p.k = 1; }); PO.addTie(S, ps[1].id, ps[2].id, 70); PO.addTie(S, ps[3].id, ps[4].id, -70); ps[5].loadSeen = S.week - 6; })()""")
        act('[data-act=orgMode][data-v=rel]'); assert pg.locator('.links path.rel').count() == 0, 'liking arrows are hidden until asked for'
        act('[data-act=relAll][data-v="1"]'); n_all = pg.locator('.links path.rel').count(); assert n_all >= 3 and pg.locator('.links path.rel.neg').count() >= 1, n_all; shot('25b-org-liking-all')
        ev("PO_UI.ACT.orgSel({id: PO.people(PO_UI.state)[1].pos})"); n_one = pg.locator('.links path.rel').count(); assert 1 <= n_one < n_all, (n_one, n_all); shot('25c-org-liking-one')
        act('[data-act=relAll][data-v="0"]'); assert pg.locator('.links path.rel').count() == 0
        act('[data-act=orgMode][data-v=load]'); assert pg.locator('.box.heat-old').count() == 1 and 'wk ago' in pg.inner_text('.box.heat-old'); shot('25d-org-heat-age')
        act('[data-act=orgMode][data-v=report]'); ev("PO_UI.ACT.orgSel({id: 'c1'})")
        if not phone:
            before = ev("PO_UI.state.pos.c1.mgr")
            pg.drag_and_drop('.box[data-id=c1]', '.box[data-id=hs]')
            pg.wait_for_timeout(250)
            assert ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'drop', ('org drag failed', ev("PO_UI.UI.dlg"))
            shot('26-org-drop'); act('[data-act=dropReport]')
            assert ev("PO_UI.state.pos.c1.mgr") == 'hs' and before != 'hs'
            shot('27-org-moved')
        else:
            act('[data-act=moveAsk]'); pg.wait_for_selector('.dlg'); shot('26-org-move-dialog'); act('[data-act=closeDlg]')
        # review outside the review period, straight from the profile toolbar
        ev("PO_UI.ACT.orgSel({id: 'pm1'})"); pg.wait_for_selector('.quick')
        act('.qb[data-act=oneAsk]'); assert ev("PO_UI.UI.pick.step") == 'topic'; act('[data-act=closeDlg]')
        act('.qb[data-t=review]'); assert ev("PO_UI.UI.place.b.t") == 'review'
        assert ev("PO_UI.UI.tab") == 'org' and ev("PO_UI.UI.dlg.type") == 'placeAt', 'booking from another page opens a calendar window on top'
        assert 'Outside the review period' in pg.inner_text('.place-hint'); shot('28-review-outside')
        act(f'.dlg .blk[data-i="{ev(JS_PLACE_FREE)}"]'); assert 'review' in kinds() and ev("PO_UI.UI.tab") == 'org' and ev("PO_UI.UI.dlg") is None, 'and you stay where you were'

        # 8. recruitment: a tab per opening, twin seats share one, reject, request more, interview before hire
        twin = ev("""(() => { const S = PO_UI.state, id = S.order.find(x => x !== 'ceo' && !S.pos[x].holder), q = S.pos[id]; PO.addPosition(S, q.tpl, q.mgr); PO_UI.UI.recTab = PO.openKey(S, q); return PO.openKey(S, q); })()""")
        tab('recruit'); shot('29-recruitment')
        assert pg.locator('.rec-tabs button').count() == ev("PO.openings(PO_UI.state).length") and pg.locator('.rec-tabs .x2').count() >= 1 and pg.locator('select[data-chg=recSeat]').count() == 1, 'twin seats are one tab'
        assert pg.locator('[data-act=hire] >> nth=0').is_disabled()
        n0 = pg.locator('.cand').count(); act('[data-act=reject] >> nth=0'); assert pg.locator('.cand').count() == n0 - 1
        act('[data-act=moreCands]'); assert ev(f"PO_UI.state.sourcing['{twin}']") == ev("PO_UI.state.week") + 1 and pg.locator('[data-act=moreCands]').count() == 0
        cid = ev(f"PO.openings(PO_UI.state).find(g => g.key === '{twin}').cands[0].id")
        act(f'[data-act=book][data-t=interview][data-cid={cid}]')
        assert ev("PO_UI.UI.tab") == 'recruit' and ev("PO_UI.UI.dlg.type") == 'placeAt' and ev("PO_UI.UI.place.b.t") == 'interview'; shot('30-interview-when')
        ok = ev(JS_PLACE_FREE_NOT_TUE_PM)
        no = ev("(() => { const S = PO_UI.state, m = PO.slotMap(S, PO_UI.UI.place.b); for (let i = 0; i < 20; i++) if (m[i] === 'no' && !S.cal[i]) return i; return -1; })()")
        if no >= 0: assert pg.locator(f'.dlg .blk[data-i="{no}"]').is_disabled()
        act(f'.dlg .blk[data-i="{ok}"]'); assert kinds()[ok] == 'interview' and ev("PO_UI.UI.tab") == 'recruit'
        assert 'Interview booked' in pg.inner_text('.cand-grid'); shot('31-candidates-booked')
        tab('directory'); assert pg.locator('[data-act=dirTab]').count() == 2 and pg.locator('.pc-note').count() >= 10; shot('31b-dir-people'); act('.person-card >> nth=2'); shot('32-dir-sheet'); act('[data-act=profTab][data-v=private]'); act('[data-act=profTab][data-v=comp]'); shot('33-dir-comp')
        act('[data-act=dirTab][data-v=positions]'); shot('34-positions')
        assert ev("PO_UI.TABS.map(t => t.id).join(',')") == 'dashboard,calendar,org,directory,recruit,company-hub,results'

        # 9. people backlog through the same flow
        ev("""(() => { const S = PO_UI.state, ids = Object.keys(S.people).filter(k => k !== 'ceo');
          S.backlog.push({id:'t1', kind:'pay', pid: ids[3], due: S.week + 1, blocks: 1, done: 0, created: S.week});
          S.backlog.push({id:'t2', kind:'union', due: S.week + 1, blocks: 3, done: 0, created: S.week});
          S.urgent = {ev: 'client_escalation', day: 1}; PO.clearWeek(S);
          for (let i = 19; i > 7; i--) if (!S.cal[i]) { PO.setBlock(S, i, {t: 'relax'}); break; }
          PO_UI.ACT.tab({tab: 'calendar'}); })()""")
        shot('35-backlog'); act('[data-act=blSchedule][data-id=t1]'); pg.wait_for_selector('.dlg'); act('[data-act=choiceDo][data-v="1"]')
        assert ev("PO_UI.UI.place.b.t") == 'pay'; act(f'.blk[data-i="{ev(JS_FREE)}"]')
        act('[data-act=blSchedule][data-id=t2]')
        k = kinds(); assert k.count('union') == 3 and 'pay' in k and 'mand' in k and 'relax' in k, k
        ev("PO_UI.ACT.book({t:'interview', cid: '" + cid + "'})")
        slot = ev(JS_PLACE_FREE_NOT_TUE_PM); act(f'.blk[data-i="{slot}"]'); assert kinds()[slot] == 'interview', (slot, kinds())
        shot('36-week-planned')
        # v0.4: payroll review, from the dashboard
        ev("""(() => { const S = PO_UI.state, p = PO.people(S)[4];
          S.payrun = {month: 1, due: S.week, total: PO.payroll(S), head: PO.people(S).length, prev: null, approved: false, checked: false, sure: .4, issues: [
            {k: 'bank', pid: p.id, who: p.name, text: 'Bank details missing for ' + p.name, amt: 0, flagged: true}, {k: 'dup', pid: p.id, who: p.name, text: 'Allowance entered twice for ' + p.name, amt: 4000, flagged: false}]};
          S.backlog.push({id: 'py1', kind: 'payroll', month: 1, due: S.week, blocks: 1, done: 0, created: S.week}); PO_UI.ACT.tab({tab: 'dashboard'}); })()""")
        act('[data-act=payOpen]'); pg.wait_for_selector('.dlg'); assert pg.locator('.dlg .row.static').count() == 1; shot('36b-payroll')
        act('[data-act=payCheck]'); assert ev("PO_UI.UI.dlg.type") == 'placeAt' and ev("PO_UI.UI.tab") == 'dashboard'
        act(f'.dlg .blk[data-i="{ev(JS_PLACE_FREE_NOT_TUE_PM)}"]')
        assert ev("PO_UI.UI.dlg.type") == 'payroll' and pg.locator('.dlg .row.static').count() == 2 and 'found by you' in pg.inner_text('.dlg'), 'checking line by line finds the hidden gap'; shot('36c-payroll-checked')
        act('[data-act=payApprove]'); assert ev("PO_UI.state.payrun.approved") is True and ev("PO_UI.state.backlog.some(x => x.kind === 'payroll')") is False and 'paycheck' in kinds()
        # v0.4: a problem in the log: hand it to someone, or fix it yourself
        ev("""(() => { const S = PO_UI.state; PO.log(S, 'bad', 'Sales: 3 of 12 tasks failed.', {dept: 'sales', kind: 'tasks'}); PO.log(S, 'bad', 'Delivery: 2 of 9 tasks failed.', {dept: 'delivery', kind: 'tasks'}); PO_UI.ACT.tab({tab: 'results'}); PO_UI.ACT.resTab({v: 'log'}); })()""")
        assert icons_ok(), 'every log line has its icon'
        assert pg.locator('[data-act=fixAsk]').count() == 2; shot('36d-log-problems')
        act('[data-act=fixAsk] >> nth=0'); pg.wait_for_selector('.dlg'); shot('36e-fix-who'); act('[data-act=fixAssign] >> nth=0')
        assert ev("PO_UI.state.fixes.length") == 1 and pg.locator('[data-act=fixAsk]').count() == 1
        act('[data-act=fixMine] >> nth=0'); assert ev("PO_UI.UI.dlg.type") == 'placeAt' and ev("PO_UI.UI.tab") == 'results'
        act(f'.dlg .blk[data-i="{ev(JS_PLACE_FREE_NOT_TUE_PM)}"]'); assert 'fix' in kinds() and pg.locator('[data-act=fixAsk]').count() == 0
        # v0.3: a problem to work out, and a manager who wants your backing
        ev("""(() => { const S = PO_UI.state, ids = Object.keys(S.people).filter(k => k !== 'ceo');
          S.diag.push({id: 'dx1', kind: 'revenue', since: S.week, prog: 0, owner: 'ceo', belief: null, shown: 0, clues: [], done: false});
          const m = S.people[S.pos.hs.holder], team = PO.reportsOf(S, 'hs').map(q => S.pos[q].holder).filter(Boolean);
          S.backlog.push({id: 'sx1', kind: 'support', pid: m.id, pid2: team[0], what: 'recog', due: S.week + 2, blocks: 0, done: 0, created: S.week});
          PO_UI.ACT.tab({tab: 'dashboard'}); })()""")
        assert pg.locator('.probs .prob').count() == 1 and pg.locator('[data-act=decide]').count() == 2; shot('37-problem-and-backing')
        cash0 = ev("PO_UI.state.cash"); act('[data-act=decide][data-v="1"]')
        assert ev("PO_UI.state.backlog.some(x => x.id === 'sx1')") is False and ev("PO_UI.state.cash") == cash0 - 5000
        act('[data-act=diagAsk][data-id=dx1]'); pg.wait_for_selector('.dlg'); shot('38-problem-assign')
        act('[data-act=diagAssign][data-pid] >> nth=0'); assert ev("PO_UI.state.diag[0].owner") != 'ceo'
        ev("PO.assignDiag(PO_UI.state, 'dx1', null); PO_UI.ACT.tab({tab: 'dashboard'})"); assert ev("PO_UI.state.diag[0].owner") == 'ceo'
        act('[data-act=book][data-t=diag][data-id=dx1]'); assert ev("PO_UI.UI.tab") == 'dashboard' and ev("PO_UI.UI.place.b.t") == 'diag'
        dg = ev(JS_PLACE_FREE_NOT_TUE_PM)
        if dg >= 0: act(f'.dlg .blk[data-i="{dg}"]'); assert kinds()[dg] == 'diag', (dg, kinds())
        else: act('[data-act=placeCancel]')
        assert ev("PO_UI.UI.dlg") is None and ev("PO_UI.UI.place") is None
        # v0.4: objective and cash can be a focus
        act('[data-act=focus][data-k=objective]'); act('[data-act=focus][data-k=cash]'); assert ev("PO_UI.state.focus.join()") == 'objective,cash'; shot('38b-focus-cash-objective')

        # 10. run weeks
        ev("PO_UI.ACT.speed({v: 4})")
        for w in range(weeks):
            ev("PO_UI.ACT.run()")
            for _ in range(240):
                pg.wait_for_timeout(150)
                st = ev("({dlg: PO_UI.UI.dlg && PO_UI.UI.dlg.type, running: PO_UI.UI.running})")
                if st['dlg'] == 'urgent':
                    assert pg.locator('[data-act=urgent]').is_disabled(), 'nothing is decided on the first click'
                    act('[data-act=urgMode][data-mode=bundle]'); assert pg.locator('#urg-del').count() == 1 and ev("PO_UI.UI.dlg.type") == 'urgent'; shot(f'40-urgent-w{w}')
                    act('[data-act=urgMode][data-mode=attend]'); act('[data-act=urgent]'); continue
                if st['dlg'] in ('week', 'over'): break
            if w == 0:
                shot('41-week-summary')
                assert pg.locator('.dlg .flow .fl').count() == 4 and pg.locator('.dlg .ochip').count() == 4 and pg.locator('.dlg .tbars').count() == 1
                assert icons_ok('.dlg') and ev("Array.isArray(PO_UI.state.report.workIn)") and pg.locator('.dlg .wchip').count() == ev("PO_UI.state.report.workIn.length + PO_UI.state.report.workOut.length")
                assert ev("PO_UI.state.feed.some(f => /You take a break/.test(f.x))"), ('relax did not run', ev("PO_UI.state.feed.filter(f => f.w === 1).map(f => f.x).slice(-12)"))
                sr = ev("(() => { const S = PO_UI.state, s = S.series[0], p = s && S.people[s.pid]; return {n: S.series.length, on: S.cal.some(b => b && b.t === 'one' && b.series), working: !!p && PO.working(p), status: p && p.status, sick: p && p.sick, free: S.cal.filter(b => !b).length, note: S.feed.filter(f => /No 1:1 with|No room this week/.test(f.x)).map(f => f.x), bumped: S.bumped.map(x => [x.i, x.b.t, !!x.b.series]), slot: s && s.slot, events: S.cal.map((b, i) => b && b.t === 'event' ? i : -1).filter(i => i >= 0)}; })()")
                assert sr['on'] or (sr['n'] == 1 and not sr['working'] and len(sr['note']) == 1), ('the weekly 1:1 books itself again, unless they are off that week', sr)
                pg.evaluate("document.querySelector('.dlg [data-scroll], .dlg .dlg-b, .dlg').scrollTop = 600"); shot('41b-week-summary-lower')
                assert ev("PO_UI.state.cands.some(c => c.interviewed) || PO_UI.state.hired > 0"), ('interview did not happen', ev("PO_UI.state.report && PO_UI.state.report.week"))
            if ev("!!PO_UI.state.over"): break
            act('[data-act=planNext]')
            if w == 0:
                tab('recruit'); shot('42-candidates-interviewed')
                b = pg.locator('[data-act=hire]:not([disabled]) >> nth=0')
                if b.count(): b.click(); assert ev("PO_UI.state.hired") == 1; shot('43-hired')
                tab('calendar')
        tab('dashboard'); shot('44-dashboard-later')

        # 11. open a branch: new org, own policies, practices to roll out
        ev("PO_UI.state.cash += 2000000")
        tab('company-hub'); act('[data-act=hubTab][data-v=branches]'); shot('45-hub-branches')
        act('[data-act=branchAsk][data-v="0"]'); pg.wait_for_selector('.dlg'); shot('46-branch-ask'); act('[data-act=branchDo]')
        assert ev("PO_UI.state.branch.id") == 'br1' and ev("PO.unitOrder(PO_UI.state).length") == 5
        shot('47-hub-branch'); act('[data-act=hubGo][data-tab=policies]'); assert ev("PO_UI.UI.hubLoc") == 'br1'; act('[data-act=policy][data-id=comms]'); shot('48-branch-policies')
        assert ev("PO.pol(PO_UI.state, 'br1', 'comms')") == 1
        act('[data-act=hubTab][data-v=office]'); shot('49-branch-office'); act('[data-act=hubTab][data-v=practices]'); shot('50-practices-later')
        ev("PO_UI.UI.fitted = false"); tab('org'); shot('51-org-branch')
        tab('calendar'); act('[data-act=addAny]'); assert pg.locator('[data-act=pickAct][data-k=visit]').count() == 1; act('[data-act=pickAct][data-k=visit]'); 
        if ev("!!PO_UI.UI.place"): act(f'.blk[data-i="{ev(JS_PLACE_FREE)}"]')
        k = kinds(); assert k.count('visit') == 1 and k[k.index('visit') + 1] == 'cont' and k.index('visit') % 2 == 0, k
        shot('52-calendar-branch')
        # v0.3: a big event: go, bring someone, send someone, or skip
        made = ev("""(() => { const S = PO_UI.state; const it = S.inbox.find(x => !x.done && x.day != null) || S.inbox[0]; if (!it) return null; PO_UI.ACT.tab({tab: 'calendar'}); return it.id; })()""")
        if made:
            assert pg.locator(f'[data-act=evMode][data-item="{made}"]').count() >= 3, pg.locator(f'[data-act=evMode][data-item="{made}"]').count()
            b = pg.locator(f'[data-act=evMode][data-item="{made}"][data-mode=bundle]:not([disabled])')
            if b.count():
                b.first.click(); assert ev(f"PO_UI.state.inbox.find(x => x.id === '{made}').bundle") is True and ev(f"(PO_UI.state.inbox.find(x => x.id === '{made}').extra || []).length") == 1
            shot('52b-event-bring')
        tab('results'); shot('53-results'); act('[data-act=resTab][data-v=score]'); shot('54-score'); act('[data-act=resTab][data-v=log]'); assert pg.locator('[data-act=logFilter]').count() == 8; shot('55-log')

        # 12. reload keeps the game; game over screen
        pg.reload(); pg.wait_for_selector('.app'); assert ev("PO_UI.state.branch.id") == 'br1' and ev("PO_UI.UI.dlg") is None
        if tag == 'desk':
            ev("PO_UI.state.cash = -9e6; PO_UI.ACT.run()")
            st = None
            for _ in range(240):
                pg.wait_for_timeout(150)
                st = ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type")
                if st == 'urgent': act('[data-act=urgMode][data-mode=skip]'); act('[data-act=urgent]'); continue
                if st in ('week', 'over'): break
            assert st == 'over', st
            shot('56-over'); act('[data-act=closeDlg]'); assert ev("!!PO_UI.state.over")
        ev("localStorage.clear()")
        br.close()

if __name__ == '__main__':
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if only in ('all', 'desk'): run(1440, 900, 'desk')
    if only in ('all', 'phone'): run(390, 800, 'phone', weeks=2)
    print('ERRORS:', len(errors))
    for e in errors[:20]: print('  ', e)
    sys.exit(1 if errors else 0)
