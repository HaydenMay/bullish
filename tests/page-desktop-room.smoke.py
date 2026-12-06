# Desktop-first landscape room → monitor → browser slice: small deterministic smoke test through the normal entry.
# Run from the repo root: python3 tests/page-desktop-room.smoke.py   (needs playwright + chromium)
# Covers: zoom both ways (wheel / keys / buttons), clip check at near + far (hero, chair, desk, monitor in frame and
# clear of the HUD; camera outside all furniture; never closer than keepOut to the monitor), monitor click vs zoom,
# idle loop, one real in-game trade, Step Away to the exact prior camera, tab restore, unsent ticket dropped, live
# clock unchanged, save/reload compatibility, reduced motion, desktop sizes + emulated landscape phone.
# Each run uses a fresh browser context = isolated test save. Captures: tests/captures/desk_*.png
import subprocess, sys, time, os, json
from playwright.sync_api import sync_playwright

PORT = 8803
OUT = os.environ.get('CAPTURES', 'tests/captures'); os.makedirs(OUT, exist_ok=True)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '.'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
checks = []
def check(name, ok, detail=''):
    checks.append(bool(ok)); print(('PASS' if ok else 'FAIL'), '-', name, detail)

def run(p, tag, w, h, touch=False, reduced=False, full=True):
    errs = []
    b = p.chromium.launch(args=GL)
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce' if reduced else 'no-preference')
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    url = f'http://localhost:{PORT}/prototypes/market-test/?dev'
    G = lambda js: pg.evaluate(f'(() => {{ const g = window.__G(); return {js}; }})()')
    R = lambda js: pg.evaluate(f'window.__room.{js}')
    V = lambda: pg.evaluate('window.__view()')
    shot = lambda name: pg.screenshot(path=f'{OUT}/desk_{tag}_{name}.png')
    mode = lambda m: pg.wait_for_function(f"window.__view().mode === '{m}'", timeout=30000)
    settle = lambda: pg.wait_for_function('Math.abs(window.__room.zoom - window.__room.zoomTarget) < 1e-4', timeout=20000)
    def click_at(pt):
        if touch: pg.touchscreen.tap(pt['x'], pt['y'])
        else: pg.mouse.click(pt['x'], pt['y'])
    pg.goto(url); pg.wait_for_function('window.__room', timeout=40000); settle(); pg.wait_for_timeout(300)

    check(f'[{tag}] opens in the room', V()['mode'] == 'room' and not R('blank()'))
    check(f'[{tag}] start view: hero + desk furniture in frame, camera clear', R('clipReport().ok'), json.dumps(R('clipReport()')))
    small = pg.evaluate("[...document.querySelectorAll('#roomView button:not(#roomSheetClose)')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).filter(r => r.height < 44 || r.width < 44).length")
    check(f'[{tag}] room buttons are at least 44px', small == 0, f'small={small}')
    check(f'[{tag}] HUD fits without overflow', pg.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.hudchip, .room-bottom, .zoombox')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5; })"))
    shot('1_start')

    # ---- zoom in (wheel / button), smoothly, bounded, never into the monitor
    z0 = R('zoom')
    if touch:
        for _ in range(6):
            if not pg.is_disabled('#btnZoomIn'): pg.tap('#btnZoomIn'); pg.wait_for_timeout(40)
    else:
        c = R("screenPointOf('hero')"); pg.mouse.move(c['x'], c['y']); pg.mouse.wheel(0, -300)
    pg.wait_for_timeout(60); zmid = R('zoom'); tgt = R('zoomTarget')
    if reduced: check(f'[{tag}] reduced motion: zoom changes without easing', zmid == tgt > z0, f'{z0:.3f} → {zmid:.3f}')
    else: check(f'[{tag}] zoom in moves smoothly (between start and target)', z0 < zmid < tgt or (touch and tgt > z0), f'{z0:.3f} → {zmid:.3f} → {tgt:.3f}')
    if not touch:
        for _ in range(8): pg.mouse.wheel(0, -800); pg.wait_for_timeout(20)
    settle()
    check(f'[{tag}] zoom in stops at the closest allowed view', R('zoom') >= 0.999)
    rep = R('clipReport()')
    check(f'[{tag}] near: hero/chair/desk/monitor in frame, camera clear of furniture', rep['ok'], json.dumps(rep))
    check(f'[{tag}] looking closer never enters the monitor', V()['mode'] == 'room' and rep['monitorDist'] >= R('ROOM.camera.keepOut.monitorDist'), f"{rep['monitorDist']:.2f}")
    if not reduced: shot('2_close')
    a0 = R('idlePose()'); pg.wait_for_timeout(250); a1 = R('idlePose()')
    if reduced: check(f'[{tag}] reduced motion: no idle loop', a0 == a1)
    else: check(f'[{tag}] hero has a visible working/idle loop', a0 is not None and abs(a0 - a1) > 1e-4, f'{a0} → {a1}')
    for k in [0.5]:
        pg.evaluate(f'window.__room.setZoom({k})'); settle()
        check(f'[{tag}] mid zoom {k}: in frame + clear', R('clipReport().ok'))

    # ---- zoom out (keys / button) to the widest view
    if touch:
        for _ in range(6):
            if not pg.is_disabled('#btnZoomOut'): pg.tap('#btnZoomOut'); pg.wait_for_timeout(40)
    else:
        pg.focus('#btnSit'); [pg.keyboard.press('-') for _ in range(6)]
    settle()
    check(f'[{tag}] zoom out stops at the wide view', R('zoom') <= 0.001)
    check(f'[{tag}] far: everything in frame + clear', R('clipReport().ok'))
    check(f'[{tag}] zoom buttons reflect the limits', pg.is_disabled('#btnZoomOut') and not pg.is_disabled('#btnZoomIn'))
    if not reduced: shot('3_wide')

    # ---- clicks that are not the monitor don't sit you down
    pg.evaluate('window.__room.setZoom(0.6)'); settle(); pg.wait_for_timeout(100)
    click_at(R("screenPointOf('floor')")); pg.wait_for_timeout(250)
    check(f'[{tag}] clicking the floor stays in the room', V()['mode'] == 'room' and R('stats.sits') == 0)
    before = R('cameraState()')
    m = R("screenPointOf('monitor')")
    check(f'[{tag}] the monitor is clickable at this zoom', pg.evaluate(f"window.__room.pick({m['x']}, {m['y']})") == 'monitor')
    t0 = time.time(); click_at(m); mode('desk'); secs = time.time() - t0
    check(f'[{tag}] clicking the monitor pushes in once to the browser', R('stats.sits') == 1, f'{secs:.2f}s')
    if reduced: check(f'[{tag}] reduced motion: direct cut', secs < 1.0, f'{secs:.2f}s')
    check(f'[{tag}] real browser fills the viewport; room hidden', pg.evaluate("(() => { const c = document.getElementById('chrome').getBoundingClientRect(); return c.top === 0 && Math.abs(c.width - innerWidth) < 2; })()") and not pg.is_visible('#roomView'))
    check(f'[{tag}] focus lands on the active tab', pg.evaluate("document.activeElement.matches('.tabstrip button.on')"))

    # ---- one real trade through the existing game state
    pg.click('#btnOpen'); pg.wait_for_timeout(600)
    if not reduced: shot('4_trading')
    cash0 = G('g.acct.cash')
    pg.click('#btnBuy'); pg.click('[data-step="0.25"]'); qty = pg.evaluate("+document.getElementById('oQty').value"); pg.click('#oConfirm'); pg.wait_for_timeout(150)
    held = G('Object.values(g.acct.positions).reduce((a, b) => a + b, 0)')
    check(f'[{tag}] a real trade fills through the game state', qty > 0 and held == qty and G('g.acct.cash') < cash0 and G('g.acct.check(g.market).length') == 0, f'bought {qty}, cash {cash0:.2f} → {G("g.acct.cash"):.2f}')

    # ---- unsent ticket + Step Away: dropped; exact camera restored; live clock unchanged
    pg.click('#btnBuy'); pg.click('[data-step="0.25"]'); cash1 = G('g.acct.cash'); tick0 = G('g.market.s.tick')
    pg.click('#btnStepAway'); mode('room')
    toast = pg.evaluate("(document.querySelector('.toast') || {}).textContent || ''")
    check(f'[{tag}] Step Away drops the unsent ticket ("Order not placed")', not V()['order'] and G('g.acct.cash') == cash1 and 'Order not placed' in toast and G('Object.values(g.acct.positions).reduce((a, b) => a + b, 0)') == held)
    after = R('cameraState()')
    same = all(abs(a - b) < 1e-6 for a, b in zip(before['pos'] + before['quat'] + [before['zoom']], after['pos'] + after['quat'] + [after['zoom']]))
    check(f'[{tag}] Step Away returns to the exact prior room camera/zoom', same, f"zoom {before['zoom']:.3f}/{after['zoom']:.3f}")
    check(f'[{tag}] returned view is still clear', R('clipReport().ok'))
    pg.wait_for_timeout(1500)
    check(f'[{tag}] market keeps running in the room (no new pause)', G('g.market.s.tick') > tick0 and not G('g.paused'))
    if not reduced: shot('5_returned')

    # ---- tab restore
    pg.click('#btnSit'); mode('desk'); pg.click('[data-site=boxes]'); pg.wait_for_timeout(150)
    if not reduced: shot('6_boxdrop')
    pg.click('#btnStepAway'); mode('room'); pg.click('#btnSit'); mode('desk')
    check(f'[{tag}] re-enter restores the previous tab (BoxDrop)', V()['site'] == 'boxes' and pg.is_visible('#vBoxes'))
    check(f'[{tag}] tab switches never replay the camera', R('stats.sits') == 3)

    if full:
        # ---- save compatibility: same key, state intact after reload, starts back in the room
        pg.wait_for_timeout(300); pg.reload(); pg.wait_for_function('window.__room', timeout=40000)
        check(f'[{tag}] reload keeps the trade (same save key, same schema)', G('Object.values(g.acct.positions).reduce((a, b) => a + b, 0)') == held and pg.evaluate("!!localStorage.getItem('bullish-market-test-v1')") and V()['mode'] == 'room')
        check(f'[{tag}] ledgers reconcile after reload', G('g.acct.check(g.market).length') == 0 and G('g.biz.ledgerErrors().length') == 0)
    check(f'[{tag}] no page errors', not errs, '; '.join(errs[:3]))
    b.close()

try:
    with sync_playwright() as p:
        run(p, 'laptop1280x800', 1280, 800)
        run(p, 'laptop1440x900', 1440, 900, full=False)
        run(p, 'phone-landscape844x390', 844, 390, touch=True)
        run(p, 'reduced1280x800', 1280, 800, reduced=True, full=False)
finally:
    srv.terminate()
print(f'{sum(checks)}/{len(checks)} passed')
sys.exit(0 if all(checks) else 1)
