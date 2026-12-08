"""Quick look at the v0.5 build: runs a scripted walk and saves screenshots. Usage: python3 tools/shot.py [desk|phone] [stage]"""
import sys, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'people-ops-v0.9.html').as_uri()
SHOTS = ROOT / 'shots'; SHOTS.mkdir(exist_ok=True)
mode = sys.argv[1] if len(sys.argv) > 1 else 'desk'
stage = sys.argv[2] if len(sys.argv) > 2 else 'a'
W, H = (1440, 900) if mode == 'desk' else (390, 844)
errors = []
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
    pg = br.new_page(viewport={'width': W, 'height': H})
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' and 'net::' not in m.text and 'ERR_FAILED' not in m.text else None)
    pg.add_init_script("Math.random = () => 4242 / 2147483647;")
    pg.goto(URL); pg.wait_for_selector('.app')
    def shot(n): pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / f'v5-{mode}-{n}.png'))
    def ev(js): return pg.evaluate(js)
    def count(s): return pg.locator(s).count()
    def tab(t): ev(f"PO_UI.ACT.tab({{tab: '{t}'}})"); pg.wait_for_timeout(120)
    exec(open(ROOT / 'tools' / f'walk_{stage}.py').read())
    br.close()
print('ERRORS:', len(errors)); [print(' ', e) for e in errors[:12]]
