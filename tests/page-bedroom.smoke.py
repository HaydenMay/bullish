# Real-browser smoke test of the bedroom hub + both investments at phone and desktop widths.
# Run from the repo root: python3 tests/page-bedroom.smoke.py   (needs: pip install playwright pillow; playwright install chromium)
import subprocess, sys, time, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat

PORT = 8797
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '.'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
checks = []
def check(name, ok, detail=''):
    checks.append(ok); print(('PASS' if ok else 'FAIL'), '-', name, detail)

def run(p, label, w, h, reduced=False):
    errs = []
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, reduced_motion='reduce' if reduced else 'no-preference')
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    G = lambda js: pg.evaluate(f'(() => {{ const g = window.__G(); return {js}; }})()')
    url = f'http://localhost:{PORT}/prototypes/market-test/?dev'
    pg.goto(url); pg.wait_for_timeout(1500)
    t = f'[{label}]'
    check(f'{t} room canvas drawn', pg.locator('#roomHost canvas').count() == 1)
    shot = Image.open(io.BytesIO(pg.locator('#roomHost .room-canvas').screenshot()))
    check(f'{t} room is not blank', sum(ImageStat.Stat(shot.convert('L')).stddev) > 8, f'stddev={ImageStat.Stat(shot.convert("L")).stddev[0]:.1f}')
    check(f'{t} no horizontal overflow', pg.evaluate('document.scrollingElement.scrollWidth <= window.innerWidth'))
    small = pg.evaluate("[...document.querySelectorAll('.room-actions button')].filter(b => b.getBoundingClientRect().height < 44).length")
    check(f'{t} room shortcut buttons are at least 44px tall', small == 0)
    check(f'{t} office goal says preview only', 'preview only' in pg.inner_text('#roomStatus'))
    # shortcuts never gate: they just switch views
    pg.click('[data-room="boxes"]'); pg.wait_for_timeout(150); check(f'{t} Boxes shortcut opens BoxDrop', pg.is_visible('#vBoxes'))
    pg.click('#siteBoxesBtn'.replace('Boxes', 'Boxes')); pg.click('[data-site="bullish"]'); pg.wait_for_timeout(150)
    pg.click('[data-room="team"]'); pg.wait_for_timeout(150); check(f'{t} Team shortcut opens Team', pg.is_visible('#vTeam'))
    pg.click('[data-site="bullish"]'); pg.wait_for_timeout(150)
    # day 1 → after hours: both investments visible, choose one, decline the other
    pg.click('#btnOpen'); pg.click('#btnSkip'); pg.click('#btnAfter'); pg.wait_for_timeout(200)
    check(f'{t} vending and ATM both offered', pg.is_visible('[data-biz="vending"]') and pg.is_visible('[data-biz="atm"]'))
    pg.locator('#afterBiz').screenshot(path=f'/tmp/shop_{label}.png')
    cash0 = G('g.acct.cash'); pg.click('[data-biz="vending"]'); pg.wait_for_timeout(500)
    check(f'{t} vending bought, ATM declined', G('g.biz.owned("vending")') == 1 and G('g.biz.owned("atm")') == 0 and abs(cash0 - G('g.acct.cash') - 500) < 1e-6)
    check(f'{t} shelf counter shows the purchase', '🥤×1' in pg.inner_text('#roomStatus'))
    pg.reload(); pg.wait_for_timeout(1200)
    check(f'{t} reload keeps ownership, no payout yet', G('g.biz.owned("vending")') == 1 and G('g.biz.totalPaid') == 0)
    check(f'{t} no payout cue on reload', not pg.locator('.room-chip.show').count())
    # next day: exactly one payout at the real closing bell, with the cue
    pg.click('#btnNext'); pg.click('#btnOpen'); pg.click('#btnSkip'); pg.wait_for_timeout(200)
    check(f'{t} one payout at the next close', abs(G('g.biz.totalPaid') - 10) < 1e-6)
    chip = pg.locator('.room-chip.show')
    check(f'{t} restrained payout cue at the real close', chip.count() == 1 and '+$10.00 guaranteed' in chip.inner_text())
    if reduced:
        anim = pg.evaluate("getComputedStyle(document.querySelector('.room-chip.show')).animationName")
        check(f'{t} reduced motion: cue has no animation', anim == 'none', anim)
    pg.screenshot(path=f'/tmp/room_{label}.png', full_page=False)
    pg.reload(); pg.wait_for_timeout(1200)
    check(f'{t} reload at the closing bell: no second payout, no cue', abs(G('g.biz.totalPaid') - 10) < 1e-6 and not pg.locator('.room-chip.show').count())
    check(f'{t} account and business ledgers reconcile', G('g.acct.check(g.market).length') == 0 and G('g.biz.ledgerErrors().length') == 0)
    check(f'{t} no page errors', not errs, '; '.join(errs[:3]))
    b.close()

try:
    with sync_playwright() as p:
        run(p, 'phone', 390, 844)
        run(p, 'desktop', 1280, 900)
        run(p, 'phone-reduced-motion', 390, 844, reduced=True)
        run(p, 'small-phone', 320, 640)
finally:
    srv.terminate()
failed = checks.count(False)
print(f'{len(checks) - failed}/{len(checks)} passed')
sys.exit(1 if failed else 0)
