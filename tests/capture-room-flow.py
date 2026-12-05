# Captures the real rendered room → sit-down → tabs → Step Away flow for visual review (not a pass/fail test).
# python3 tests/capture-room-flow.py [width height]  → tests/captures/flow_<w>x<h>_*.png, a frame strip, and a clip.
# Frames use ?slowmo=12 so in-between camera poses can be grabbed; the clip is recorded at real speed.
import subprocess, sys, time, os, glob, shutil
from playwright.sync_api import sync_playwright
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
OUT = os.environ.get('CAPTURES', 'tests/captures'); os.makedirs(OUT, exist_ok=True)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
PORT = 8801
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '.'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
tag = f'flow_{W}x{H}'
frames = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=GL)
        # 1) ordered frames, slowed so the in-between poses are catchable
        pg = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2).new_page()
        pg.goto(f'http://localhost:{PORT}/prototypes/market-test/?dev&slowmo=12'); pg.wait_for_function('window.__room', timeout=30000); pg.wait_for_timeout(400)
        def shot(name): path = f'{OUT}/{tag}_{len(frames) + 1:02d}_{name}.png'; pg.screenshot(path=path); frames.append(path)
        shot('room')
        pg.click('#btnSit'); pg.wait_for_timeout(500); shot('shoulder_start')
        pg.wait_for_timeout(1300); shot('push_mid')
        pg.wait_for_timeout(1500); shot('push_end_screen_fills_view')
        pg.wait_for_function("window.__view().mode === 'desk'", timeout=20000); pg.wait_for_timeout(150); shot('handoff_after_browser')
        pg.click('#btnOpen'); pg.wait_for_timeout(800); shot('trading_at_open')
        pg.click('[data-speed="4"]'); pg.wait_for_timeout(16000); pg.click('[data-speed="1"]'); pg.wait_for_timeout(300); shot('trading_populated')
        pg.click('[data-site=boxes]'); pg.wait_for_timeout(300); shot('boxdrop_tab')
        pg.click('[data-site=bullish]'); pg.wait_for_timeout(200)
        pg.click('#btnStepAway'); pg.wait_for_timeout(2200); shot('pull_back')
        pg.wait_for_function("window.__view().mode === 'room'", timeout=20000); pg.wait_for_timeout(300); shot('room_returned_live')
        pg.click('#btnOffice'); pg.wait_for_timeout(250); shot('office_preview')
        pg.context.close()
        # 2) a short real-speed clip of the same flow
        ctx = b.new_context(viewport={'width': W, 'height': H}, record_video_dir='/tmp/roomclip', record_video_size={'width': W, 'height': H})
        pg = ctx.new_page()
        pg.goto(f'http://localhost:{PORT}/prototypes/market-test/?dev'); pg.wait_for_function('window.__room', timeout=30000); pg.wait_for_timeout(1200)
        pg.click('#btnSit'); pg.wait_for_function("window.__view().mode === 'desk'"); pg.wait_for_timeout(900)
        pg.click('#btnOpen'); pg.wait_for_timeout(1500)
        pg.click('[data-site=boxes]'); pg.wait_for_timeout(900); pg.click('[data-site=bullish]'); pg.wait_for_timeout(900)
        pg.click('#btnStepAway'); pg.wait_for_function("window.__view().mode === 'room'"); pg.wait_for_timeout(1500)
        vid = pg.video.path(); ctx.close()
        shutil.copy(vid, f'{OUT}/{tag}_clip.webm')
        b.close()
finally:
    srv.terminate()
try:
    from PIL import Image, ImageDraw
    ims = [Image.open(f) for f in frames]; f = 3
    tw, th = ims[0].size[0] // f, ims[0].size[1] // f
    strip = Image.new('RGB', ((tw + 8) * len(ims), th + 26), 'white'); d = ImageDraw.Draw(strip)
    for i, (im, name) in enumerate(zip(ims, frames)):
        strip.paste(im.resize((tw, th)), (i * (tw + 8), 26)); d.text((i * (tw + 8) + 4, 6), os.path.basename(name)[len(tag) + 1:-4], fill='black')
    strip.save(f'{OUT}/{tag}_strip.png')
except Exception as e: print('strip failed', e)
if shutil.which('ffmpeg'):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{OUT}/{tag}_clip.webm', '-vf', 'fps=20,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', f'{OUT}/{tag}_clip.mp4'])
print('\n'.join(frames)); print(f'{OUT}/{tag}_strip.png', f'{OUT}/{tag}_clip.webm')
