# Captures the real rendered desktop-first flow for review (not pass/fail):
# wide → close (zoom) → mid zoom → click monitor (push frames) → browser → populated chart → BoxDrop → Step Away → returned.
# python3 tests/capture-desktop-flow.py [width height] [touch]  → tests/captures/dflow_<w>x<h>_*.png + strip + real-speed clip
import subprocess, sys, time, os, shutil
from playwright.sync_api import sync_playwright
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1280, 800)
TOUCH = len(sys.argv) > 3 and sys.argv[3] == 'touch'
OUT = os.environ.get('CAPTURES', 'tests/captures'); os.makedirs(OUT, exist_ok=True)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
PORT = 8805
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '.'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
tag = f'dflow_{W}x{H}'; frames = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=GL)
        pg = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=TOUCH, is_mobile=TOUCH).new_page()
        settle = lambda: pg.wait_for_function('Math.abs(window.__room.zoom - window.__room.zoomTarget) < 1e-4', timeout=20000)
        def shot(name): path = f'{OUT}/{tag}_{len(frames) + 1:02d}_{name}.png'; pg.screenshot(path=path); frames.append(path)
        pg.goto(f'http://localhost:{PORT}/prototypes/market-test/?dev&slowmo=10'); pg.wait_for_function('window.__room', timeout=40000); settle(); pg.wait_for_timeout(400)
        pg.evaluate('window.__room.setZoom(0)'); settle(); pg.wait_for_timeout(200); shot('wide')
        pg.evaluate('window.__room.setZoom(1)'); settle(); pg.wait_for_timeout(200); shot('close')
        pg.evaluate('window.__room.setZoom(0.6)'); settle(); pg.wait_for_timeout(200); shot('mid_zoom_before_monitor_click')
        m = pg.evaluate("window.__room.screenPointOf('monitor')")
        (pg.touchscreen.tap if TOUCH else pg.mouse.click)(m['x'], m['y'])
        pg.wait_for_timeout(1500); shot('push_early'); pg.wait_for_timeout(2000); shot('push_late')
        pg.wait_for_function("window.__view().mode === 'desk'", timeout=30000); pg.wait_for_timeout(200); shot('browser')
        pg.click('#btnOpen'); pg.click('[data-speed="4"]'); pg.wait_for_timeout(16000); pg.click('[data-speed="1"]'); pg.wait_for_timeout(200); shot('trading_populated')
        pg.click('#btnBuy'); pg.click('[data-step="0.25"]'); pg.click('#oConfirm'); pg.wait_for_timeout(300); shot('after_real_trade')
        pg.click('[data-site=boxes]'); pg.wait_for_timeout(300); shot('boxdrop_tab')
        pg.click('[data-site=bullish]'); pg.click('#btnStepAway'); pg.wait_for_timeout(2600); shot('pull_back')
        pg.wait_for_function("window.__view().mode === 'room'", timeout=30000); pg.wait_for_timeout(300); shot('returned_same_camera')
        pg.click('#btnOffice'); pg.wait_for_timeout(250); shot('office_preview')
        pg.context.close()
        ctx = b.new_context(viewport={'width': W, 'height': H}, has_touch=TOUCH, is_mobile=TOUCH, record_video_dir='/tmp/dclip', record_video_size={'width': W, 'height': H})
        pg = ctx.new_page()
        pg.goto(f'http://localhost:{PORT}/prototypes/market-test/?dev'); pg.wait_for_function('window.__room', timeout=40000); pg.wait_for_timeout(1500)
        for _ in range(3): pg.click('#btnZoomIn'); pg.wait_for_timeout(450)
        pg.click('#btnZoomOut'); pg.wait_for_timeout(600)
        m = pg.evaluate("window.__room.screenPointOf('monitor')"); (pg.touchscreen.tap if TOUCH else pg.mouse.click)(m['x'], m['y'])
        pg.wait_for_function("window.__view().mode === 'desk'"); pg.wait_for_timeout(800)
        pg.click('#btnOpen'); pg.wait_for_timeout(1200); pg.click('[data-site=boxes]'); pg.wait_for_timeout(800); pg.click('[data-site=bullish]'); pg.wait_for_timeout(600)
        pg.click('#btnStepAway'); pg.wait_for_function("window.__view().mode === 'room'"); pg.wait_for_timeout(1500)
        vid = pg.video.path(); ctx.close(); shutil.copy(vid, f'{OUT}/{tag}_clip.webm')
        b.close()
finally:
    srv.terminate()
from PIL import Image, ImageDraw
ims = [Image.open(f) for f in frames]; f = 4 if W > 1000 else 3
tw, th = ims[0].size[0] // f, ims[0].size[1] // f; cols = 4; rows = (len(ims) + cols - 1) // cols
strip = Image.new('RGB', (cols * (tw + 8), rows * (th + 24)), 'white'); d = ImageDraw.Draw(strip)
for i, (im, name) in enumerate(zip(ims, frames)):
    x, y = (i % cols) * (tw + 8), (i // cols) * (th + 24); strip.paste(im.resize((tw, th)), (x, y + 20)); d.text((x + 4, y + 4), os.path.basename(name)[len(tag) + 1:-4], fill='black')
strip.save(f'{OUT}/{tag}_strip.png')
if shutil.which('ffmpeg'):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{OUT}/{tag}_clip.webm', '-vf', 'fps=24,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', f'{OUT}/{tag}_clip.mp4'])
print(f'{OUT}/{tag}_strip.png')
