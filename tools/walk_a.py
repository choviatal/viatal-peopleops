shot('a0-tutorial')
ev("PO_UI.ACT.tutSkip()"); pg.wait_for_timeout(100); shot('a1-objective')
pg.click('[data-act=objPick][data-id=revenue]')
shot('a2-dashboard')
tab('calendar'); shot('a3-calendar')
ev("PO_UI.UI.speed = 4; PO_UI.ACT.run()"); pg.wait_for_timeout(450); shot('a4-running')
for i in range(40):
    pg.wait_for_timeout(200)
    if ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'urgent':
        ev("PO_UI.UI.dlg.mode = 'attend'; PO_UI.ACT.urgent()")
    if ev("!PO_UI.UI.running"): break
shot('a5-week-done')
pg.click('[data-act=runClose]'); shot('a6-calendar-week2')
pg.click('[data-act=bell]'); shot('a7-bell')
for v in ['problem', 'people', 'activity']:
    pg.click(f'.bellp [data-act=logView][data-v={v}]'); pg.wait_for_timeout(80)
shot('a8-bell-activity')
pg.click('.bell-wrap', position={'x': 5, 'y': 300})
tab('dashboard'); shot('a9-dashboard-w2')
tab('results'); shot('a10-results')
