ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
tab('org'); pg.click('.box[data-id=hs]'); pg.wait_for_timeout(200)
hb = pg.locator('#drawer-tab').bounding_box(); hx = hb['x'] + hb['width'] / 2; hy = hb['y'] + 12
pg.mouse.move(hx, hy); pg.mouse.down(); pg.mouse.move(hx, 120, steps=6); pg.mouse.up(); pg.wait_for_timeout(250)
ev("document.querySelector('.drawer-b').scrollTop = 420"); shot('l0-sheet-full-scrolled')
tab('recruit'); ev("(() => { const S = PO_UI.state; S.cands.filter(c => c.forPos === 'ta')[0].interviewed = true; PO_UI.render(); })()"); shot('l1-recruit')
