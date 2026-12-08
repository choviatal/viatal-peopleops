ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
tab('calendar')
ev("PO_UI.UI.speed = 4; PO_UI.ACT.run()")
for i in range(60):
    pg.wait_for_timeout(200)
    if ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'urgent':
        ev("PO_UI.UI.dlg.mode = 'attend'; PO_UI.ACT.urgent()")
    if ev("!PO_UI.UI.running"): break
print('after week: dlg', ev("JSON.stringify(PO_UI.UI.dlg)"), 'run', ev("JSON.stringify(PO_UI.UI.run)"))
shot('k0-week-report')
ev("""(() => { const S = PO_UI.state; S.lastResults = [{ out: 'part', title: 'Tax audit', word: 'Partial result', fx: 'Compliance risk +4. Hathai N. is shaken. ฿40,000 in fees.', odds: .62, lo: .5, hi: .7, skill: 'acc', parts: [{ name: 'Hathai N.', role: 'Leads it', lvl: 3, delta: .05 }, { name: 'Ratana K.', role: 'Supports', lvl: 2, delta: -.04 }] }]; PO_UI.render(); })()""")
shot('k1-week-report-result')
print('result card', ev("(() => { const r = document.querySelector('.result'); const b = r.getBoundingClientRect(), h5 = r.querySelector('h5').getBoundingClientRect(); return JSON.stringify({ cls: r.className, display: getComputedStyle(r).display, w: Math.round(b.width), h5w: Math.round(h5.width) }); })()"))
ev("document.querySelector('.dlg-b').scrollTop = 520"); shot('k2-week-report-low')
pg.click('[data-act=planNext]'); shot('k3-calendar-week2')
pg.click('[data-act=weekReport]'); pg.wait_for_timeout(100); print('reopened', ev("PO_UI.UI.dlg.type")); pg.click('[data-act=closeDlg]')
# recruitment: one interviewed, one booked
ev("(() => { const S = PO_UI.state; const cs = S.cands.filter(c => c.forPos === 'ta'); cs[0].interviewed = true; PO.reveal(S, cs[0].person, 2); })()")
tab('recruit'); shot('k4-recruit')
# a manager asks for another seat
ev("(() => { const S = PO_UI.state; S.backlog = S.backlog.filter(x => x.kind !== 'support'); const m = PO.holder(S, 'fm'); PO.pushBacklog(S, { kind: 'support', what: 'headcount', pid: m.id, tpl: 'accountant', seat: 'fm', due: S.week + 2 }); PO.pushBacklog(S, { kind: 'support', pid: PO.holder(S, 'hs').id, pid2: PO.holder(S, 'ae1').id, what: 'raise', due: S.week + 2 }); PO_UI.render(); })()")
tab('dashboard'); pg.click('.tb.bellb'); pg.wait_for_timeout(100); shot('k5-bell-headcount')
pg.click('.bellp [data-act=decide][data-v="2"]'); pg.wait_for_timeout(100)
ev("(() => { const S = PO_UI.state; const x = S.backlog.filter(y => y.what === 'headcount')[0]; x.verify = S.week; PO.verifyWeek(S); PO_UI.render(); })()")
shot('k6-bell-headcount-verified')
print('headcount state', ev("JSON.stringify(PO_UI.state.backlog.filter(y => y.what === 'headcount').map(x => [x.verified, x.load, x.heavy, x.hot, x.real]))"), ev("JSON.stringify(PO_UI.state.feed.slice(-2).map(f => f.x))"))
if ev("PO_UI.state.backlog.some(y => y.what === 'headcount')"):
    pg.click('.bellp .bl-card.dec [data-act=decide][data-v="1"]'); pg.wait_for_timeout(150); shot('k7-approved')
    print(ev("JSON.stringify(PO_UI.state.feed.slice(-3).map(f => f.x))"))
    ev("PO_UI.UI.bell = false; PO_UI.render()")
    tab('org'); ev("(() => { const S = PO_UI.state; const id = S.order.filter(i => S.pos[i].relief)[0]; PO_UI.ACT.orgSel({ id: id }); })()"); pg.wait_for_timeout(150); shot('k8-relief-seat')
