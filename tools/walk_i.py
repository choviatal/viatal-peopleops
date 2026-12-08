ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
shot('i0-dashboard')
pg.evaluate("document.querySelector('[data-scroll=dash]').scrollTop = 520"); shot('i1-dashboard-groups')
pg.evaluate("document.querySelector('[data-scroll=dash]').scrollTop = 1500"); shot('i2-dashboard-market')
tab('org'); shot('i3-org')
m = lambda: ev("""(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; }; return JSON.stringify({ bar: r('.ox-bar'), canvas: r('#canvas'), drawer: r('.drawer'), z: +PO_UI.UI.zoom.toFixed(2), pan: [Math.round(PO_UI.UI.panX), Math.round(PO_UI.UI.panY)], cls: document.getElementById('canvas').className, dr: PO_UI.UI.drawer, drH: PO_UI.UI.drawerH }); })()""")
print('org', m())
pg.click('[data-act=orgMode][data-v=rel]'); shot('i4-org-rel'); pg.click('[data-act=orgMode][data-v=report]')
pg.click('.box[data-id=fm]'); shot('i5-org-selected'); print('selected', m())
# drag the sheet by its handle: down a little, up to the top, down to close
hb = pg.locator('#drawer-tab').bounding_box(); hx = hb['x'] + hb['width'] / 2; hy = hb['y'] + 12
pg.mouse.move(hx, hy); pg.mouse.down(); pg.mouse.move(hx, hy + 60, steps=4); pg.mouse.move(hx, hy + 150, steps=4)
shot('i6-drawer-dragging'); pg.mouse.up(); pg.wait_for_timeout(250); shot('i7-drawer-lower'); print('lower', m())
hb = pg.locator('#drawer-tab').bounding_box(); hy = hb['y'] + 12
pg.mouse.move(hx, hy); pg.mouse.down(); pg.mouse.move(hx, 120, steps=6); pg.mouse.up(); pg.wait_for_timeout(250); shot('i8-drawer-full'); print('full', m())
hb = pg.locator('#drawer-tab').bounding_box(); hy = hb['y'] + 12
pg.mouse.move(hx, hy); pg.mouse.down(); pg.mouse.move(hx, 760, steps=6); pg.mouse.up(); pg.wait_for_timeout(250); shot('i9-drawer-closed'); print('closed', m())
hb = pg.locator('#drawer-tab').bounding_box()
pg.mouse.click(hb['x'] + hb['width'] / 2, hb['y'] + 12); pg.wait_for_timeout(250); print('tap opens', m())
hb = pg.locator('#drawer-tab').bounding_box()
pg.mouse.click(hb['x'] + hb['width'] / 2, hb['y'] + 12); pg.wait_for_timeout(250); print('tap closes', m())
pg.click('[data-act=orgView][data-v=list]'); shot('i10-list')
