ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
tab('recruit'); shot('e0-recruit')
pg.click('.ib[data-act=goOrg]'); pg.wait_for_timeout(200); shot('e1-see-on-chart')
assert ev("PO_UI.UI.tab") == 'org' and pg.locator('.box.sel').count() == 1
tab('recruit')
n0 = ev("PO_UI.state.cands.length"); pg.click('.cand [data-act=reject]'); assert ev("PO_UI.state.cands.length") == n0 - 1
pg.click('.ib[data-act=moreCands]'); shot('e2-more-asked')
pg.click('.ib[data-act=addPosAsk]'); shot('e3-add-position'); ev("PO_UI.ACT.closeDlg()")
tab('company-hub'); shot('e4-hub-policies')
for t in ['benefits', 'practices', 'office', 'branches']:
    ev(f"PO_UI.ACT.hubTab({{v: '{t}'}})"); pg.wait_for_timeout(120); shot('e5-hub-' + t)
