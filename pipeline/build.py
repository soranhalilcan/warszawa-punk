"""Build web/data/*.json from cached downloads."""
import json, math, pathlib
from . import geo
from .fetch_osm import fetch_all
from .landmarks import LANDMARKS
from .stats import DISTRICTS, CITY_2021, VARS, bdl_city
from .sources import SOURCES

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "data"
LON0, LAT0 = 21.0, 52.23
KX = math.cos(math.radians(LAT0)) * 111320.0
KY = 110574.0


def proj(p):
    return (round((p[0] - LON0) * KX), round(-(p[1] - LAT0) * KY))


def proj_ring(r, eps=0.00002):
    pts = geo.simplify(r, eps)
    out, last = [], None
    for q in map(proj, pts):
        if q != last:
            out.append(q)
        last = q
    return [list(q) for q in out] if len(out) >= 4 else None


def pack_polys(polys, eps=0.00002, minkm2=0.0):
    res = []
    for poly in polys:
        if geo.poly_area_km2(poly) < minkm2:
            continue
        rings = [proj_ring(r, eps) for r in poly]
        if rings[0]:
            res.append([r for r in rings if r])
    return res


def elpolys(els):
    out = []
    for e in els:
        for p in geo.element_polygons(e):
            out.append((e, p))
    return out


def center(e):
    if "center" in e:
        return (e["center"]["lon"], e["center"]["lat"])
    return (e["lon"], e["lat"])


def build():
    d = fetch_all()
    # --- city boundary and districts
    city = [p for e in d["city"] for p in geo.element_polygons(e)]
    city_ring = max(city, key=geo.poly_area_km2)
    dists = []
    for e in d["districts"]:
        polys = geo.element_polygons(e)
        name = e["tags"]["name"]
        area = sum(geo.poly_area_km2(p) for p in polys)
        dists.append(dict(id=e["id"], name=name, polys=polys, area=area, tags=e["tags"]))
    dists.sort(key=lambda x: x["name"])
    assert len(dists) == 18, len(dists)
    names = {x["name"] for x in dists}
    assert names == set(DISTRICTS), names ^ set(DISTRICTS)

    def which(pt):
        for x in dists:
            if geo.in_multi(pt, x["polys"]):
                return x
        return None

    # --- counts per district
    for x in dists:
        x.update(schools=0, bus=0, tram=0, metro=0, park_km2=0.0, built_km2=0.0)
    for e in d["schools"]:
        x = which(center(e))
        if x:
            x["schools"] += 1
    for e in d["bus"]:
        x = which((e["lon"], e["lat"]))
        if x:
            x["bus"] += 1
    for e in d["tram"]:
        x = which((e["lon"], e["lat"]))
        if x:
            x["tram"] += 1
    metro = []
    for e in d["metro"]:
        x = which((e["lon"], e["lat"]))
        if x:
            x["metro"] += 1
            metro.append(dict(name=e["tags"].get("name", ""), lon=e["lon"], lat=e["lat"], d=x["name"]))
    # --- parks / built
    parks_p = elpolys(d["parks"])
    built_p = elpolys(d["built"])
    for e, p in parks_p:
        x = which(geo.centroid(p[0]))
        if x:
            x["park_km2"] += geo.poly_area_km2(p)
    for e, p in built_p:
        x = which(geo.centroid(p[0]))
        if x:
            x["built_km2"] += geo.poly_area_km2(p)

    # --- schools/bus index for place metrics
    school_pts = [center(e) for e in d["schools"]]
    stop_pts = [(e["lon"], e["lat"]) for e in d["bus"] + d["tram"]]
    metro_pts = [(m["lon"], m["lat"]) for m in metro]
    park_pts = []
    for e, p in parks_p:
        if geo.poly_area_km2(p) > 0.02:
            park_pts.append((geo.centroid(p[0]), geo.poly_area_km2(p)))

    def count_within(pt, pts, m):
        dl = m / KX
        dp = m / KY
        return sum(1 for q in pts if abs(q[0] - pt[0]) < dl and abs(q[1] - pt[1]) < dp and geo.hav_m(pt, q) <= m)

    # --- district output
    dj = []
    for x in dists:
        s = DISTRICTS[x["name"]]
        pop = s["pop"] * 1000
        rings = pack_polys(x["polys"], 0.00004)
        big = max(x["polys"], key=geo.poly_area_km2)
        cx, cy = geo.centroid(big[0])
        px, py = proj((cx, cy))
        dj.append(dict(
            id=x["id"], name=x["name"], wikidata=x["tags"].get("wikidata"), polys=rings, label=[px, py],
            area_km2=round(x["area"], 2), pop=round(pop), density=round(pop / x["area"]),
            dep=s["dep"], dwellings=s["dw"], dw_per_1000=s["dwpk"], avg_m2=s["m2"], unemployed=s["unemp"],
            unemp_per_1000=s["unk"], jobs_per_1000=s["jobs"], green_m2_pp=s["green"],
            schools=x["schools"], bus_stops=x["bus"], tram_stops=x["tram"], metro=x["metro"],
            park_pct=round(100 * min(1, x["park_km2"] / x["area"]), 1), built_pct=round(100 * min(1, x["built_km2"] / x["area"]), 1),
        ))

    # --- places
    places = []
    seen_pts = []
    for e in d["places"]:
        pt = (e["lon"], e["lat"])
        x = which(pt)
        nm = e["tags"]["name"]
        if not x or any(n == nm and geo.hav_m(pt, q) < 60 for n, q in seen_pts):
            continue
        seen_pts.append((nm, pt))
        npark = [dd for c, a in park_pts for dd in [geo.hav_m(pt, c)]]
        nm_metro = min((geo.hav_m(pt, q) for q in metro_pts), default=None)
        px, py = proj(pt)
        places.append(dict(name=nm, kind=e["tags"]["place"], d=x["name"], x=px, y=py, lon=round(pt[0], 5), lat=round(pt[1], 5),
                           wikidata=e["tags"].get("wikidata"),
                           schools_800=count_within(pt, school_pts, 800), stops_400=count_within(pt, stop_pts, 400),
                           metro_m=round(nm_metro) if nm_metro is not None else None,
                           park_m=round(min(npark)) if npark else None))

    # --- bridges
    bridges = {}
    for e in d["bridges"]:
        nm = e["tags"].get("name", "")
        if not nm.startswith("Most ") or "geometry" not in e:
            continue
        g = [(p["lon"], p["lat"]) for p in e["geometry"]]
        L = sum(geo.hav_m(g[i], g[i + 1]) for i in range(len(g) - 1))
        b = bridges.setdefault(nm, dict(name=nm, lines=[], len=0.0))
        b["lines"].append(g)
        b["len"] += L
    bj = []
    for nm, b in bridges.items():
        if b["len"] < 150:
            continue
        pts = [p for l in b["lines"] for p in l]
        mid = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
        px, py = proj(mid)
        bj.append(dict(name=nm, x=px, y=py, lon=round(mid[0], 5), lat=round(mid[1], 5), length_m=round(b["len"]),
                       lines=[[list(proj(p)) for p in l] for l in b["lines"]]))
    bj.sort(key=lambda b: -b["length_m"])

    # --- landmarks (verified against OSM)
    lj = []
    osm_named = [(e["tags"].get("name", ""), center(e), e["type"] + "/" + str(e["id"])) for e in d["landmarks"] + d["stare_miasto"] + d["green_misc"] if "tags" in e]
    for (lid, icon, onames, (lat, lon), npl, nen, tpl, ten) in LANDMARKS:
        best = None
        for nm, c, oid in osm_named:
            if nm in onames:
                dist = geo.hav_m((lon, lat), c)
                if best is None or dist < best[0]:
                    best = (dist, c, oid)
        verified = best is not None and best[0] <= 900
        c = best[1] if verified else (lon, lat)
        x = which(c)
        px, py = proj(c)
        lj.append(dict(id=lid, icon=icon, pl=npl, en=nen, text_pl=tpl, text_en=ten, lon=round(c[0], 5), lat=round(c[1], 5), x=px, y=py,
                       district=x["name"] if x else None, verified=verified, osm=best[2] if verified else None,
                       offset_m=round(best[0]) if best else None))

    # --- shapes
    water = pack_polys([p for e, p in elpolys(d["water"])], 0.00003, 0.01)
    rivers = []
    for e in d["river"]:
        g = [(p["lon"], p["lat"]) for p in e.get("geometry", [])]
        if len(g) > 1:
            rivers.append([list(q) for q in map(proj, geo.simplify(g, 0.00004))])
    parks = pack_polys([p for e, p in parks_p], 0.00004, 0.02)
    built = pack_polys([p for e, p in built_p], 0.00006, 0.015)
    cb = pack_polys([city_ring], 0.00004)
    xs = [pt[0] for dd in dj for poly in dd["polys"] for r in poly for pt in r]
    ys = [pt[1] for dd in dj for poly in dd["polys"] for r in poly for pt in r]
    bbox = [min(xs), min(ys), max(xs), max(ys)]
    metro_j = [dict(name=m["name"], d=m["d"], x=proj((m["lon"], m["lat"]))[0], y=proj((m["lon"], m["lat"]))[1], lon=round(m["lon"], 5), lat=round(m["lat"], 5)) for m in metro]

    city_stats = bdl_city()
    data = dict(origin=[LON0, LAT0], bbox=bbox, districts=dj, places=places, bridges=bj, landmarks=lj, metro=metro_j,
                water=water, rivers=rivers, parks=parks, built=built, city=cb,
                city2021=CITY_2021, bdl=city_stats,
                totals=dict(schools=len(d["schools"]), bus=len(d["bus"]), tram=len(d["tram"]), metro=len(metro_j), universities=len(d["unis"])))
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "map.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    srcs = list(SOURCES)
    if (ROOT / "web" / "art" / "cover.jpg").exists() or any((ROOT / "web" / "art" / "icons").glob("*.png")):
        srcs.append(dict(id="art", name_pl="Okładka i ikony", name_en="Cover and icons", publisher="AI (z-image-turbo)", url="https://huggingface.co/Tongyi-MAI/Z-Image-Turbo",
                         licence_pl="Własna grafika wygenerowana", licence_en="Own generated art", year_pl="2026", year_en="2026", feeds_pl="Okładka i ikony wygenerowane przez AI (z-image-turbo).",
                         feeds_en="Cover and icons generated by AI (z-image-turbo).", note_pl="", note_en=""))
    (OUT / "sources.json").write_text(json.dumps(srcs, ensure_ascii=False, indent=1))
    write_art_manifest()
    print("built:", {k: (len(v) if isinstance(v, list) else "-") for k, v in data.items()})
    return data


def write_art_manifest():
    """List the owner's optional art (web/art/title.png, cover.jpg, icons/<name>.png) so the page never requests missing files."""
    art = ROOT / "web" / "art"
    icons = sorted(p.stem for p in (art / "icons").glob("*.png")) if (art / "icons").is_dir() else []
    man = dict(title=(art / "title.png").exists(), cover=(art / "cover.jpg").exists(), icons=icons)
    art.mkdir(parents=True, exist_ok=True)
    (art / "manifest.json").write_text(json.dumps(man))
