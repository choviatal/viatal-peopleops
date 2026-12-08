ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
# play three weeks so there is history, then look at the Clients page
def run_week():
    ev("PO_UI.UI.speed = 4"); pg.click('.top [data-act=run]')
    for _ in range(160):
        pg.wait_for_timeout(120)
        st = ev("(() => { const t = PO_UI.UI.dlg && PO_UI.UI.dlg.type; if (t === 'urgent') { PO_UI.UI.dlg.mode = 'attend'; PO_UI.ACT.urgent(); return 'urgent'; } return PO_UI.UI.running ? 'run' : (t || 'idle'); })()")
        if st not in ('run', 'urgent'): break
    if ev("PO_UI.UI.dlg && PO_UI.UI.dlg.type") == 'week': pg.click('.dlg [data-act=planNext]'); pg.wait_for_timeout(60)
    ev("PO_UI.UI.dlg = null; PO_UI.render()")
for k in range(3): run_week()
print('week', ev("PO_UI.state.week"))
tab('clients')
print('kpis', pg.locator('.cl-kpi').count(), 'dir rows', pg.locator('.dir-row').count(), 'clients', pg.locator('.cl-row').count(), 'cap rows', pg.locator('.cap-row').count())
shot('q1-clients')
ev("document.querySelector('.page').scrollTop = 900"); shot('q2-clients-lower')
ev("document.querySelector('.page').scrollTop = document.querySelector('.cl-card').offsetTop - 60"); shot('q3-clients-list')
ev("document.querySelector('.page').scrollTop = document.querySelector('.cap-card').offsetTop - 60"); shot('q4-capacity')
print('sideways', ev("document.querySelector('.page').scrollWidth > document.querySelector('.page').clientWidth"))
