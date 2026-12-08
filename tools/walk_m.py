ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
pg.set_viewport_size({'width': 1100, 'height': 800}); pg.wait_for_timeout(150)
pg.evaluate("document.querySelector('[data-scroll=dash]').scrollTop = 250"); shot('m0-dashboard-1100')
pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(150)
# a relief seat on the chart, vacant and then filled
print(ev("""(() => { const S = PO_UI.state; const m = PO.holder(S, 'fm'); PO.reportsOf(S, 'fm').forEach(id => S.pos[id].tasks.forEach(t => { t.hrs += 2.5; })); PO.refreshLoads(S);
  const x = PO.pushBacklog(S, { kind: 'support', what: 'headcount', pid: m.id, tpl: 'accountant', seat: 'fm', due: S.week + 2 }); const r = PO.decide(S, x.id, 1); window.__rq = r.pos; PO_UI.UI.fitted = false; return JSON.stringify(r); })()"""))
tab('org'); ev("PO_UI.ACT.orgSel({ id: window.__rq })"); pg.wait_for_timeout(150); shot('m1-relief-vacant')
print(ev("""(() => { const S = PO_UI.state; const c = S.cands.filter(c => c.forPos === window.__rq)[0]; c.interviewed = true; S.cash += 1e6; const r = PO.hire(S, c.id, window.__rq); S.people[r.pid].ramp = 0; PO.refreshLoads(S); PO_UI.UI.fitted = false; PO_UI.render(); return JSON.stringify([r.ok, S.pos[window.__rq].reliefNow]); })()"""))
ev("PO_UI.ACT.orgSel({ id: window.__rq })"); pg.click('[data-act=orgMode][data-v=load]'); pg.wait_for_timeout(150); shot('m2-relief-filled')
