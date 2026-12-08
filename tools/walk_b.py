ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
tab('calendar')
pg.click('[data-act=addAny]'); shot('b0-pick-what')
pg.click('[data-act=pickAct][data-k=one]'); shot('b1-one-who')
# a non-direct report: first unit tab
units = ev("PO.unitOrder(PO_UI.state)")
pg.click(f'[data-act=pickGrp][data-v={units[0]}]')
skip = ev("(() => { const S = PO_UI.state; return PO.people(S).filter(p => p.dept === '%s' && PO.skipRisk(S, p))[0].id })()" % units[0])
pg.click(f'[data-act=pickWho][data-id={skip}]'); shot('b2-one-skip')
pg.click('.skipc[data-v=tell]'); pg.click('[data-act=pickTopicOk]')
i = ev("(() => { const S = PO_UI.state, m = PO.slotMap(S, PO_UI.UI.place.b); for (let i = 8; i < 20; i++) if (m[i] === 'free') return i; return -1 })()")
pg.click(f'.cal-grid [data-act=slot][data-i="{i}"]'); shot('b3-heads-place')
assert ev("PO_UI.UI.place && PO_UI.UI.place.b.t") == 'heads', ev("JSON.stringify(PO_UI.UI.place)")
j = ev("(() => { const S = PO_UI.state, m = PO.slotMap(S, PO_UI.UI.place.b); for (let i = 0; i < 20; i++) if (m[i] === 'free') return i; return -1 })()")
assert 0 <= j < i, (i, j)
pg.click(f'.cal-grid [data-act=slot][data-i="{j}"]'); shot('b4-booked')
assert ev("PO_UI.state.cal.filter(b => b && b.t === 'heads').length") == 1
# send the manager
pg.click('[data-act=addAny]'); pg.click('[data-act=pickAct][data-k=coach]'); pg.click('[data-act=pickSet][data-f=by][data-v=mgr]'); shot('b5-coach-by-mgr')
pg.click(f'[data-act=pickWho][data-id={skip}]'); shot('b6-order-placed')
assert ev("PO_UI.state.orders.length") == 1
# direct report 1:1 books straight to time pick
pg.click('[data-act=addAny]'); pg.click('[data-act=pickAct][data-k=one]')
dr = ev("PO.directReports(PO_UI.state)[0].id")
pg.click(f'[data-act=pickWho][data-id={dr}]')
assert ev("PO_UI.UI.place && PO_UI.UI.place.b.t") == 'one', 'direct 1:1 goes straight to the time'
ev("PO_UI.ACT.placeCancel()")
pg.click('[data-act=addAny]'); pg.click('[data-act=pickAct][data-k=learn]'); shot('b7-learn')
pg.click('[data-act=pickKind][data-k=train]'); shot('b8-train')
ev("PO_UI.ACT.closeDlg()")
