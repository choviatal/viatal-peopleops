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
run_week()
tab('clients'); pg.click('.dir-row[data-d=delivery] .dir-seg button[aria-pressed=false] >> nth=0'); pg.wait_for_timeout(400)
tab('dashboard'); ev("PO_UI.ACT.closeDlg && 0")
run_week(); run_week()
tab('results'); ev("document.querySelector('#the-journal').scrollIntoView()"); pg.wait_for_timeout(100)
print('journal rows', pg.locator('.jr-row').count(), ev("PO_UI.state.journal.length"), ev("PO_UI.state.journal.map(j => j.k + ': ' + j.x + ' [' + j.tk + 's]').slice(-6)"))
shot('s1-journal')
with pg.expect_download() as dl:
    pg.click('[data-act=jrCsv]')
d = dl.value; print('download', d.suggested_filename); p = d.path(); print(open(p, encoding='utf-8-sig').read()[:400])
pg.click('[data-act=jrView]'); shot('s2-journal-text'); ev("PO_UI.ACT.closeDlg()")
