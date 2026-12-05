# Room → desk visual pass: browser smoke test through the normal entry point (the room / main menu).
# Run from the repo root: python3 tests/page-room.smoke.py   (needs: pip install playwright pillow; playwright install chromium)
# Covers: room menu, sit-down move + handoff to a full-viewport browser, tabs without camera replay, Step Away
# during a live market (no new pause), unsent order dropped ("Order not placed") vs sent order kept, previous tab
# restored, Team + read-only office preview in the room, shelf ownership, payout once (cue only in-session, never on
# reload), ledgers, reduced motion (cut + focus), 390×844 and 320×640 (+ desktop). Captures go to tests/captures/.
import subprocess, sys, time, os
from playwright.sync_api import sync_playwright

PORT = 8799
OUT = os.environ.get('CAPTURES', 'tests/captures')
os.makedirs(OUT, exist_ok=True)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '.'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
checks = []
def check(name, ok, detail=''):
    checks.append(ok); print(('PASS' if ok else 'FAIL'), '-', name, detail)

def run(p, tag, w, h, reduced=False, full=True):
    errs = []
    b = p.chromium.launch(args=GL)
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, reduced_motion='reduce' if reduced else 'no-preference')
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    url = f'http://localhost:{PORT}/prototypes/market-test/?dev'
    G = lambda js: pg.evaluate(f'(() => {{ const g = window.__G(); return {js}; }})()')
    V = lambda: pg.evaluate('window.__view()')
    shot = lambda name: pg.screenshot(path=f'{OUT}/{tag}_{name}.png')
    mode = lambda m: pg.wait_for_function(f"window.__view().mode === '{m}'", timeout=20000)
    def sit():
        t0 = time.time(); pg.click('#btnSit'); mode('desk'); return time.time() - t0
    def away():
        t0 = time.time(); pg.click('#btnStepAway'); mode('room'); return time.time() - t0
    pg.goto(url); pg.wait_for_function('window.__room', timeout=30000); pg.wait_for_timeout(400)

    # ---- the room / main menu
    check(f'[{tag}] opens in the room (main menu), not the browser', V()['mode'] == 'room' and pg.is_visible('#roomView') and not pg.is_visible('#desk'))
    check(f'[{tag}] room canvas is drawn (not blank)', not pg.evaluate('window.__room.blank()'))
    check(f'[{tag}] room fills the viewport', pg.evaluate("(() => { const r = document.querySelector('#roomHost canvas').getBoundingClientRect(); return Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2; })()"))
    check(f'[{tag}] HUD shows day and cash', 'Day 1' in pg.inner_text('#rDay') and '$2,500.00' in pg.inner_text('#rCash'))
    small = pg.evaluate("[...document.querySelectorAll('#roomView button:not(#roomSheetClose)')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).filter(r => r.height < 44 || r.width < 44).length")
    check(f'[{tag}] room buttons are at least 44px', small == 0, f'small={small}')
    hud = pg.evaluate("[...document.querySelectorAll('.hudchip')].every(c => { const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5; })")
    check(f'[{tag}] HUD chips fit on screen', hud)
    check(f'[{tag}] the monitor shows a picture of the real browser', pg.evaluate('window.__room.stats.snaps') >= 1)
    check(f'[{tag}] Sit down has keyboard focus on load', pg.evaluate("document.activeElement.id") == 'btnSit')
    shot('1_room')

    # ---- sit down: over-the-shoulder → push → flat full-viewport browser
    secs = sit()
    st = pg.evaluate('window.__room.stats')
    check(f'[{tag}] the push carries a fresh snapshot of the page', st['snaps'] >= 2)
    check(f'[{tag}] sit-down played exactly once', st['sits'] == 1)
    if reduced: check(f'[{tag}] reduced motion: direct cut (no camera move)', secs < 1.0, f'{secs:.2f}s')
    check(f'[{tag}] browser is full viewport and the room is hidden', pg.evaluate("(() => { const d = document.getElementById('desk').getBoundingClientRect(), c = document.getElementById('chrome').getBoundingClientRect(); return Math.abs(d.width - innerWidth) < 2 && c.top === 0 && Math.abs(c.width - innerWidth) < 2; })()") and not pg.is_visible('#roomView'))
    check(f'[{tag}] focus lands on the active browser tab', pg.evaluate("document.activeElement.matches('.tabstrip button.on')"))
    check(f'[{tag}] no horizontal overflow in the browser', pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    shot('3_desk_premarket')
    check(f'[{tag}] dev controls stay out of normal play', not pg.is_visible('#speedRow #btnSkip') and pg.is_visible('#devRow') == True)
    pg.click('#btnOpen'); pg.wait_for_timeout(1200)
    check(f'[{tag}] chart shows the market-just-opened state (no invented line)', G('g.market.publicInfo(g.market.company(g.selected)).ticks.length') < 6)
    shot('4_trading')
    chart = pg.evaluate("document.getElementById('chart').getBoundingClientRect().height")
    check(f'[{tag}] chart stays big (≥190px)', chart >= 189, f'{chart:.0f}px')
    tb = pg.evaluate("[...document.querySelectorAll('.tabstrip button, #btnStepAway, #btnBuy, #btnSell')].map(b => b.getBoundingClientRect().height)")
    check(f'[{tag}] tabs, Step away, Buy/Sell are tap-sized (≥40px)', min(tb) >= 40, str([round(x) for x in tb]))
    pg.click('[data-site=boxes]'); pg.wait_for_timeout(300)
    shot('5_boxdrop')
    check(f'[{tag}] tab switch: no camera replay, still at the desk', pg.evaluate('window.__room.stats.sits') == 1 and V()['mode'] == 'desk' and 'boxdrop.shop' in pg.inner_text('#urlBar'))
    pg.click('[data-site=bullish]'); pg.wait_for_timeout(200)

    # ---- unsent order + Step Away: dropped, never sent; clock keeps its normal rules
    cash0, pos0 = G('g.acct.cash'), G('Object.keys(g.acct.positions).length')
    pg.click('#btnBuy'); pg.click('[data-step="0.25"]'); pg.wait_for_timeout(100)
    qty = pg.evaluate("+document.getElementById('oQty').value")
    t0 = G('g.market.s.tick')
    away()
    check(f'[{tag}] Step Away drops the unsent ticket ("Order not placed")', not V()['order'] and G('g.acct.cash') == cash0 and G('Object.keys(g.acct.positions).length') == pos0 and qty > 0, f'qty was {qty}')
    toast = pg.evaluate("(document.querySelector('.toast') || {}).textContent || ''")
    check(f'[{tag}] says "Order not placed"', 'Order not placed' in toast, toast)
    check(f'[{tag}] Step Away returns to the room, not a title menu', V()['mode'] == 'room' and pg.is_visible('#btnSit'))
    check(f'[{tag}] focus returns to Sit down', pg.evaluate("document.activeElement.id") == 'btnSit')
    pg.wait_for_timeout(1800)
    t1 = G('g.market.s.tick')
    check(f'[{tag}] live market keeps running in the room (no new pause)', t1 > t0 and not G('g.paused'), f'tick {t0}→{t1}')
    check(f'[{tag}] room HUD shows the live clock', ('AM' in pg.inner_text('#rClock') or 'PM' in pg.inner_text('#rClock')) and 'Market open' in pg.inner_text('#rPhase'))
    shot('6_back_in_room_live')

    # ---- Team + office preview in the room
    pg.click('#siteTeamBtn'); pg.wait_for_timeout(200)
    check(f'[{tag}] Team opens from the room', pg.is_visible('#teamSite') and len(pg.inner_text('#teamSite')) > 20)
    shot('7_team')
    pg.click('#roomSheetClose'); pg.click('#btnOffice'); pg.wait_for_timeout(200)
    office = pg.inner_text('#roomSheet')
    check(f'[{tag}] office preview is clearly labeled and read-only', 'preview only' in office.lower() and pg.locator('#vOffice button').count() == 0)
    shot('8_office_preview')
    pg.click('#roomSheetClose')

    # ---- sent order survives Step Away; sitting down restores the previous tab
    sit(); pg.click('[data-site=boxes]'); pg.click('[data-site=bullish]')
    pg.click('#btnBuy'); pg.click('[data-step="0.25"]'); pg.click('#oConfirm'); pg.wait_for_timeout(150)
    held = G('Object.values(g.acct.positions).reduce((a, b) => a + b, 0)')
    pg.click('[data-site=boxes]'); away(); sit()
    check(f'[{tag}] a sent order is kept through Step Away', held > 0 and G('Object.values(g.acct.positions).reduce((a, b) => a + b, 0)') == held, f'shares {held}')
    check(f'[{tag}] Sit down restores the previous tab (BoxDrop)', V()['site'] == 'boxes' and pg.is_visible('#vBoxes'))
    pg.click('[data-site=bullish]')

    if full:
        # ---- close, buy a business after hours (unchanged flow), next close pays once; cue in the room this session only
        pg.click('#btnSkip'); pg.click('#btnAfter'); pg.wait_for_timeout(200)
        c = G('g.acct.cash'); pg.click('[data-biz="vending"]'); pg.wait_for_timeout(150)
        check(f'[{tag}] after-hours business buy unchanged', abs(c - G('g.acct.cash') - 500) < 1e-6 and G('g.biz.owned("vending")') == 1)
        away()
        check(f'[{tag}] shelf shows the owned business (and nothing unowned)', pg.evaluate('window.__room.shelfCount()') == 1)
        shot('9_room_shelf_after_hours')
        sit(); pg.click('#btnNext'); pg.click('#btnOpen'); pg.click('#btnSkip'); pg.wait_for_timeout(200)
        check(f'[{tag}] next close pays once', abs(G('g.biz.totalPaid') - 10) < 1e-6)
        away(); pg.wait_for_timeout(150)
        chip = pg.inner_text('#roomChip')
        check(f'[{tag}] payout cue shows in the room after a real close', '+$10.00' in chip and pg.evaluate('window.__room.stats.payoffs') == 1, chip)
        shot('10_room_payout_cue')
        pg.reload(); pg.wait_for_function('window.__room', timeout=30000); pg.wait_for_timeout(500)
        check(f'[{tag}] reload: no second payout, no cue, still owned', abs(G('g.biz.totalPaid') - 10) < 1e-6 and pg.evaluate('window.__room.stats.payoffs') == 0 and G('g.biz.owned("vending")') == 1 and V()['mode'] == 'room')
        check(f'[{tag}] ledgers reconcile', G('g.acct.check(g.market).length') == 0 and G('g.biz.ledgerErrors().length') == 0)
    if tag == 'phone390':
        pg.goto(url.replace('?dev', '')); pg.wait_for_function('window.__room', timeout=30000); sit()
        check(f'[{tag}] without ?dev there are no dev controls at all', not pg.is_visible('#devRow'))
    check(f'[{tag}] no page errors', not errs, '; '.join(errs[:3]))
    b.close()

try:
    with sync_playwright() as p:
        run(p, 'phone390', 390, 844)
        run(p, 'phone320', 320, 640)
        run(p, 'phone390-reduced', 390, 844, reduced=True, full=False)
        run(p, 'desktop', 1280, 900, full=False)
finally:
    srv.terminate()
print(f'{sum(checks)}/{len(checks)} passed')
sys.exit(0 if all(checks) else 1)
