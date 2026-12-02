"""Phone audit: bounding-box overlaps, min font 14px, targets >= 44px, no horizontal scroll; 3 sizes x PL/EN x 4 states."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = "http://127.0.0.1:8765/"
UI = [".brand", "#lang", ".top a.btn", "#menu", ".zoomfab", "#right", "#left", "#about", ".bot"]
JS_RECTS = """(sels) => sels.map(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  if (cs.display === 'none' || cs.visibility === 'hidden' || e.hidden || r.width < 2 || r.height < 2) return null; return [s, r.left, r.top, r.right, r.bottom]; }).filter(Boolean)"""
JS_FONTS = """() => { const out = []; for (const e of document.querySelectorAll('body *')) { if (['SCRIPT','STYLE','CANVAS','NOSCRIPT'].includes(e.tagName)) continue;
  if (e.closest('#boot') || e.closest('.scan')) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const cs = getComputedStyle(e);
  if (cs.display === 'none' || cs.visibility === 'hidden') continue; let p = e, hid = false; while (p && p !== document.body) { if (p.hidden || getComputedStyle(p).display === 'none') { hid = true; break; } p = p.parentElement; } if (hid) continue;
  const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length); if (!own) continue; const fs = parseFloat(cs.fontSize); if (fs < 14) out.push(e.tagName + (e.id ? '#' + e.id : '') + '.' + e.className + ' ' + fs + 'px "' + e.textContent.trim().slice(0, 20) + '"'); } return out; }"""
JS_TARGETS = """() => [...document.querySelectorAll('button, select, input[type=search], a.btn, summary, #results li, #layers label')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]') && e.offsetParent !== null && (r.height < 43.5 || r.width < 43.5); }).map(e => (e.id || e.tagName + '.' + e.className) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))"""
errs = []

def audit(pg, tag):
    rs = pg.evaluate(JS_RECTS, UI)
    for i in range(len(rs)):
        for j in range(i + 1, len(rs)):
            a, b = rs[i], rs[j]
            if a[1] < b[3] - 1 and a[3] > b[1] + 1 and a[2] < b[4] - 1 and a[4] > b[2] + 1:
                errs.append(f"{tag}: overlap {a[0]} / {b[0]}")
    for f in pg.evaluate(JS_FONTS): errs.append(f"{tag}: font {f}")
    for t in pg.evaluate(JS_TARGETS): errs.append(f"{tag}: target {t}")
    w = pg.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    if w[0] > w[1]: errs.append(f"{tag}: horizontal scroll {w}")

with sync_playwright() as p:
    b = p.chromium.launch()
    for (w, h) in ((390, 844), (360, 740), (430, 932)):
        for lang in ("pl", "en"):
            ctx = b.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True)
            ctx.add_init_script(f"try{{localStorage.setItem('lang','{lang}')}}catch(e){{}}")
            pg = ctx.new_page()
            pg.on("console", lambda m: errs.append("console: " + m.text) if m.type in ("error", "warning") else None)
            pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
            pg.goto(URL); pg.wait_for_selector("#detail .dh", state="attached"); pg.wait_for_timeout(2600)
            sh = (lambda n: pg.screenshot(path=str(ROOT / "shots" / f"m-{n}-{lang}.png"))) if w == 390 else (lambda n: None)
            tag = f"{w}x{h}/{lang}"
            audit(pg, tag + "/closed"); sh("1-closed")
            pg.click("#menu"); pg.wait_for_timeout(250); audit(pg, tag + "/drawer"); sh("2-drawer")
            pg.click("#lclose"); pg.wait_for_timeout(150)
            pg.evaluate("window.__app.select('district','Mokotów')"); pg.wait_for_timeout(500); audit(pg, tag + "/peek"); sh("3-peek")
            pg.click("#grab"); pg.wait_for_timeout(300); audit(pg, tag + "/expanded"); sh("4-expanded")
            pg.click("#grab"); pg.evaluate("window.__app.select('landmark','zamek')"); pg.wait_for_timeout(500); audit(pg, tag + "/landmark"); sh("5-landmark")
            pg.click("#close"); pg.wait_for_timeout(150)
            if pg.evaluate("getComputedStyle(document.querySelector('#right')).display") != "none" and pg.evaluate("document.querySelector('#right').getBoundingClientRect().height") > 2 and not pg.evaluate("document.querySelector('#right').classList.contains('city')"):
                errs.append(tag + ": x did not close sheet")
            ctx.close()
    b.close()
seen = sorted(set(errs))
print("\n".join(seen[:60]) or "audit ok"); print(len(seen), "issues")
sys.exit(1 if seen else 0)
