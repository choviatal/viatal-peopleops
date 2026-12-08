ev("PO_UI.ACT.tutSkip()"); pg.click('[data-act=objPick][data-id=revenue]')
tab('org'); shot('c0-org-chart')
pid = ev("PO.directReports(PO_UI.state)[0].pos")
pg.click(f'.box[data-id="{pid}"]'); shot('c1-org-drawer')
assert pg.locator('.drawer.open').count() == 1
# the slide tab: click closes, click opens
tabel = pg.locator('#drawer-tab'); bb = tabel.bounding_box()
pg.mouse.move(bb['x'] + bb['width']/2, bb['y'] + bb['height']/2); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(120)
assert pg.locator('.drawer.open').count() == 0, 'tab click closes'
shot('c2-drawer-closed')
bb = pg.locator('#drawer-tab').bounding_box()
if W > 900:
    pg.mouse.move(bb['x'] + 5, bb['y'] + 20); pg.mouse.down(); pg.mouse.move(bb['x'] - 120, bb['y'] + 20, steps=4); pg.mouse.up()
else:
    pg.mouse.move(bb['x'] + 20, bb['y'] + 8); pg.mouse.down(); pg.mouse.move(bb['x'] + 20, bb['y'] - 160, steps=4); pg.mouse.up()
pg.wait_for_timeout(120)
assert pg.locator('.drawer.open').count() == 1, 'drag opens'
pg.click('[data-act=orgMode][data-v=load]'); shot('c3-heat')
pg.click('[data-act=orgView][data-v=list]'); shot('c4-list-people')
pg.click('[data-act=listTab][data-v=positions]'); shot('c5-list-positions')
vac = ev("PO_UI.state.order.filter(id => id !== 'ceo' && !PO_UI.state.pos[id].holder)[0]")
print(ev("JSON.stringify([...document.querySelectorAll('.drawer, .drawer-b, .list-main, .ox-main')].map(e => { const b = e.getBoundingClientRect(); return [e.className, Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; }))"))
pg.click(f'tr[data-id="{vac}"]', timeout=5000); shot('c6-vacant')
pg.click('[data-act=orgView][data-v=chart]'); shot('c7-chart-again')
