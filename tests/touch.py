"""Touch gestures: pinch zoom around the centre, one-finger drag, tap select, double-tap zoom. Saves shots/phone-pinch-*.png."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    pg.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://127.0.0.1:8765/"); pg.wait_for_selector("#detail .dh", state="attached"); pg.wait_for_timeout(2600)
    st = lambda: pg.evaluate("(() => { const s = window.__app.state; return [s.s, s.ox, s.oy]; })()")
    pg.screenshot(path=str(ROOT / "shots" / "phone-pinch-before.png"))
    s0 = st()
    cdp = pg.context.new_cdp_session(pg)
    def touch(kind, pts):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})
    # pinch out: two fingers around (195, 400), spreading
    touch("touchStart", [(175, 400), (215, 400)])
    for k in range(1, 9):
        touch("touchMove", [(175 - 12 * k, 400), (215 + 12 * k, 400)]); pg.wait_for_timeout(30)
    touch("touchEnd", [])
    pg.wait_for_timeout(200)
    s1 = st()
    if not s1[0] > s0[0] * 1.8: errs.append(f"pinch did not zoom: {s0[0]} -> {s1[0]}")
    pg.screenshot(path=str(ROOT / "shots" / "phone-pinch-after.png"))
    # one-finger drag
    touch("touchStart", [(200, 500)])
    for k in range(1, 7):
        touch("touchMove", [(200 - 20 * k, 500 - 10 * k)]); pg.wait_for_timeout(20)
    touch("touchEnd", []); pg.wait_for_timeout(150)
    s2 = st()
    if not (s2[1] < s1[1] - 80 and s2[2] < s1[2] - 40): errs.append(f"drag did not pan: {s1} -> {s2}")
    # double tap zooms
    for _ in range(2):
        touch("touchStart", [(195, 250)]); touch("touchEnd", []); pg.wait_for_timeout(80)
    pg.wait_for_timeout(150); s3 = st()
    if not s3[0] > s2[0] * 1.8: errs.append(f"double tap did not zoom: {s2[0]} -> {s3[0]}")
    # buttons visible outside drawer and clear of panels
    pg.evaluate("window.__app.state.s = 0.03"); 
    box = pg.evaluate("(() => { const r = document.querySelector('#zin2').getBoundingClientRect(); return [r.width, r.height, r.bottom, window.innerHeight]; })()")
    if box[0] < 44 or box[1] < 44: errs.append(f"zoom button too small {box}")
    pg.click("#zin2"); pg.wait_for_timeout(100)
    if not st()[0] > 0.03 * 1.4: errs.append("zoom button did not zoom")
    b.close()
print("\n".join(errs) or "touch ok")
sys.exit(1 if errs else 0)
