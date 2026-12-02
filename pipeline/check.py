"""Fail on missing sources, missing data or coordinates outside Warsaw."""
import json, pathlib, sys
from . import geo
from .build import OUT
from .sources import SOURCES

LAT = (52.09, 52.37)
LON = (20.84, 21.28)


def run():
    errs = []
    m = json.loads((OUT / "map.json").read_text())
    ids = {s["id"] for s in SOURCES}
    for need in ("osm", "uswaw", "bdl", "polciv"):
        if need not in ids:
            errs.append(f"missing source {need}")
    for s in SOURCES:
        for k in ("name_pl", "name_en", "publisher", "url", "licence_pl", "licence_en", "year_pl", "year_en", "feeds_pl", "feeds_en"):
            if not s.get(k):
                errs.append(f"source {s['id']} lacks {k}")
    if len(m["districts"]) != 18:
        errs.append("need 18 districts")
    for dd in m["districts"]:
        for k in ("pop", "area_km2", "density", "schools", "unemployed", "green_m2_pp"):
            if dd.get(k) is None:
                errs.append(f"{dd['name']} lacks {k}")
    tot = sum(d["pop"] for d in m["districts"])
    if not 1.7e6 < tot < 2.0e6:
        errs.append(f"district population sum odd: {tot}")
    pts = [(p["lon"], p["lat"], "landmark " + p["id"]) for p in m["landmarks"]]
    pts += [(p["lon"], p["lat"], "place " + p["name"]) for p in m["places"]]
    pts += [(p["lon"], p["lat"], "bridge " + p["name"]) for p in m["bridges"]]
    pts += [(p["lon"], p["lat"], "metro " + p["name"]) for p in m["metro"]]
    for lon, lat, n in pts:
        if not (LON[0] <= lon <= LON[1] and LAT[0] <= lat <= LAT[1]):
            errs.append(f"outside Warsaw box: {n}")
    # inside the city outline (projected metres)
    ring = m["city"][0][0]
    for p in m["landmarks"]:
        if not geo.pip((p["x"], p["y"]), ring):
            errs.append(f"landmark outside city boundary: {p['id']}")
        if not p["verified"]:
            errs.append(f"landmark not verified against OSM: {p['id']}")
        if not p["district"]:
            errs.append(f"landmark without district: {p['id']}")
    for need, n in (("places", 30), ("bridges", 4), ("metro", 20)):
        if len(m[need]) < n:
            errs.append(f"too few {need}: {len(m[need])}")
    if errs:
        print("CHECK FAILED")
        for e in errs:
            print(" -", e)
        sys.exit(1)
    print(f"check ok: {len(m['districts'])} districts, {len(m['places'])} places, {len(m['landmarks'])} landmarks, {len(m['bridges'])} bridges, {len(m['metro'])} metro, {len(SOURCES)} sources")
