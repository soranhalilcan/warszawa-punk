"""Cached HTTP helpers. Downloads are treated as data only."""
import hashlib, json, pathlib, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = ROOT / "cache"
UA = "warszawa-map/0.1 (open-data visualizer; local build)"


def _key(s):
    return hashlib.sha1(s.encode()).hexdigest()[:16]


def get(url, data=None, retries=4, sleep=2.0, timeout=180):
    CACHE.mkdir(exist_ok=True)
    f = CACHE / (_key(url + (data or "")) + ".bin")
    if f.exists():
        return f.read_bytes()
    for i in range(retries):
        try:
            req = urllib.request.Request(url, data=data.encode() if data else None, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                b = r.read()
            f.write_bytes(b)
            time.sleep(sleep)
            return b
        except Exception as e:  # noqa
            last = e
            time.sleep(5 * (i + 1))
    raise RuntimeError(f"download failed {url}: {last}")


def overpass(query):
    body = urllib.parse.urlencode({"data": query})
    for ep in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"):
        try:
            return json.loads(get(ep, body))
        except Exception:
            continue
    raise RuntimeError("overpass failed")


def get_json(url):
    return json.loads(get(url))
