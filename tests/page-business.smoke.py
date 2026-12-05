# Phone-size browser smoke test for the first-business v1 flow in the market test page.
# Run from the repo root: python3 tests/page-business.smoke.py   (needs: pip install playwright; playwright install chromium)
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright

PORT = 8798
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '.'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs, checks = [], []
def check(name, ok, detail=''):
    checks.append((ok, name, detail)); print(('PASS' if ok else 'FAIL'), '-', name, detail)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        url = f'http://localhost:{PORT}/prototypes/market-test/?dev'
        pg.goto(url); pg.wait_for_timeout(700)
        G = lambda js: pg.evaluate(f'(() => {{ const g = window.__G(); return {js}; }})()')
        # the game opens in the room; sit down at the desk to reach the browser (no WebGL here: also covers the
        # room-failed-to-load fallback, where Sit down still works)
        def sit(): pg.click('#btnSit'); pg.wait_for_function("window.__view().mode === 'desk'", timeout=10000)
        sit()
        # day 1: play, close, after hours
        pg.click('#btnOpen'); pg.click('#btnSkip'); pg.click('#btnAfter'); pg.wait_for_timeout(200)
        check('business card visible in after hours on day 1', pg.is_visible('[data-biz="vending"]'))
        check('office card visible', pg.is_visible('#afterOffice'))
        pg.screenshot(path='/tmp/biz_after.png', full_page=True)
        day1, cash0 = G('g.market.s.day'), G('g.acct.cash')
        pg.click('[data-biz="vending"]'); pg.wait_for_timeout(200)
        cost = cash0 - G('g.acct.cash')
        check('purchase takes the listed price from cash', abs(cost - 500) < 1e-6, f'cost={cost}')
        check('owned count shows 1', 'you own 1' in pg.inner_text('#afterBiz'))
        # reload in after hours: still owned, nothing paid
        pg.reload(); pg.wait_for_timeout(600); sit()
        check('ownership survives reload', G('g.biz.owned("vending")') == 1)
        check('no payout yet (bought after close N)', G('g.biz.totalPaid') == 0)
        # day 2: close pays exactly once
        cash_before = G('g.acct.cash')
        pg.click('#btnNext'); pg.click('#btnOpen'); pg.click('#btnSkip'); pg.wait_for_timeout(200)
        paid = G('g.biz.totalPaid')
        check('first payout at close N+1 equals the per-unit payout', abs(paid - 10) < 1e-6, f'paid={paid}')
        check('closing bell shows business income', pg.is_visible('#closeBizRow') and '+$10' in pg.inner_text('#closeBiz'))
        pg.screenshot(path='/tmp/biz_close.png', full_page=True)
        pg.reload(); pg.wait_for_timeout(600); sit()
        check('reload at the closing bell does not pay again', G('g.biz.totalPaid') == paid)
        # buy a second unit on day 2 (costs more), then day 3 pays 2 units
        pg.click('#btnAfter'); pg.wait_for_timeout(200)
        c1 = G('g.acct.cash'); pg.click('[data-biz="vending"]'); pg.wait_for_timeout(200); cost2 = c1 - G('g.acct.cash')
        check('second unit costs more (×1.2)', abs(cost2 - 600) < 1e-6, f'cost2={cost2}')
        pg.click('#btnNext'); pg.click('#btnOpen'); pg.click('#btnSkip'); pg.wait_for_timeout(200)
        check('two units bought on different days both pay at day 3 close', abs(G('g.biz.totalPaid') - 30) < 1e-6, f'total={G("g.biz.totalPaid")}')
        check('account books reconcile', G('g.acct.check(g.market).length') == 0)
        # old save without business data still loads
        # (the page saves itself on pagehide, so edit storage from a different page of the same origin)
        pg.close(); pg = ctx.new_page()
        pg.goto(f'http://localhost:{PORT}/package.json')
        pg.evaluate("(() => { const k = 'bullish-market-test-v1'; const o = JSON.parse(localStorage.getItem(k)); delete o.biz; localStorage.setItem(k, JSON.stringify(o)); })()")
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(700); sit()
        check('older save without businesses loads (starts with none)', G('g.biz.units.length') == 0)
        b.close()
finally:
    srv.terminate()
check('no page errors', not errs, '; '.join(errs[:3]))
failed = [c for c in checks if not c[0]]
print(f'{len(checks) - len(failed)}/{len(checks)} passed')
sys.exit(1 if failed else 0)
