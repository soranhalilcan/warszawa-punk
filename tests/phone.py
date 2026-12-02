"""Phone layout check: no horizontal scroll, controls reachable, targets >= 44px. Saves shots/phone-*.png."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, tag in ((390, 844, ""), (360, 740, "-360")):
        pg = b.new_page(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True)
        pg.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://127.0.0.1:8765/"); pg.wait_for_selector('#detail .dh', state='attached'); pg.wait_for_timeout(2600)
        pg.screenshot(path=str(ROOT / "shots" / f"phone-closed{tag}.png"))
        pg.click("#menu"); pg.wait_for_timeout(300)
        pg.screenshot(path=str(ROOT / "shots" / f"phone-open{tag}.png"))
        sw = pg.evaluate("document.documentElement.scrollWidth")
        if sw > w: errs.append(f"horizontal scroll {sw}>{w}")
        small = pg.evaluate("[...document.querySelectorAll('#left button, #left select, #left input[type=search], #left label, #menu')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43).map(e=>e.id||e.tagName)")
        if small: errs.append(f"targets <44px: {small}")
        vis = pg.evaluate("getComputedStyle(document.querySelector('#right')).display")
        if vis != "none": errs.append("detail panel visible with menu open")
        pg.click("#lclose"); pg.wait_for_timeout(200); pg.evaluate("window.__app.select('district','Mokotów')"); pg.wait_for_timeout(500); pg.screenshot(path=str(ROOT / "shots" / f"phone-detail{tag}.png"))
        pg.click("#menu"); pg.wait_for_timeout(200)
        pg.fill("#q", "zamek"); pg.click("#results li"); pg.wait_for_timeout(500)
        if pg.evaluate("document.body.classList.contains('menu-open')"): errs.append("menu stayed open after pick")
        pg.close()
    b.close()
print("\n".join(errs) or "phone ok")
sys.exit(1 if errs else 0)
