"""Open the local site in headless Chromium, fail on console errors, save screenshots to shots/."""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = "http://127.0.0.1:8765/"
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1600, "height": 900})
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    pg.on("requestfailed", lambda r: errs.append(f"requestfailed: {r.url}") if "fonts.g" not in r.url else None)
    pg.on("response", lambda r: errs.append(f"http {r.status}: {r.url}") if r.status >= 400 else None)
    pg.on("request", lambda r: errs.append(f"external request: {r.url}") if not r.url.startswith(URL) else None)
    out = ROOT / "shots"; out.mkdir(exist_ok=True)
    pg.goto(URL); pg.wait_for_timeout(600); pg.screenshot(path=str(out / "0-intro.png"))
    pg.wait_for_function("window.__app && document.querySelector('#detail').innerHTML.length>50"); pg.wait_for_timeout(1500)
    pg.screenshot(path=str(out / "1-city.png"))
    pg.evaluate("window.__app.select('place','Przyczółek Grochowski')"); pg.evaluate("(() => { const o = window.__app.state.sel.o; window.__app.focus(o.x, o.y, 0.4); })()"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / "5-osiedla.png"))
    pg.select_option("#lens", "density"); pg.evaluate("window.__app.select('district','Mokotów')"); pg.wait_for_timeout(700)
    pg.screenshot(path=str(out / "2-dzielnica.png"))
    pg.evaluate("window.__app.select('landmark','zamek')"); pg.wait_for_timeout(700)
    pg.screenshot(path=str(out / "3-landmark.png"))
    pg.goto(URL + "sources.html"); pg.wait_for_selector(".src"); pg.wait_for_timeout(500)
    pg.screenshot(path=str(out / "4-sources.png"), full_page=True)
    b.close()
print("\n".join(errs) or "no console errors")
sys.exit(1 if errs else 0)
