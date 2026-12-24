#!/usr/bin/env python3
"""Download one distinct, relevant photo for every idea in data/queries.json.

Sources, in order: Pexels (needs PEXELS_API_KEY, much the best), Openverse, Wikimedia Commons.
With ANTHROPIC_API_KEY set, Claude looks at the candidates and picks one that really fits, or none.
Progress is saved after every photo, so a stopped run carries on where it left off."""
import base64, io, json, os, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "photos"
STORE = ROOT / "data" / "photos.json"
UA = "DateNightPhotos/2.0 (https://github.com/okmantz/DATE-NIGHT)"
PEXELS = os.environ.get("PEXELS_API_KEY", "").strip()
CLAUDE = os.environ.get("ANTHROPIC_API_KEY", "").strip()
MODEL = os.environ.get("PHOTO_JUDGE_MODEL", "claude-haiku-5-5")
DEADLINE = time.time() + 60 * float(os.environ.get("MAX_MINUTES", "300"))
POOL_SIZE = 6
BAD = re.compile(r"\b(map|logo|diagram|chart|sign|plan|coat of arms|flag|drawing|engraving|painting of|poster|stamp|scan|document|screenshot|"
                 r"nude|naked|lingerie|war|soldier|funeral|accident|1[5-8]\d\d|19[0-7]\d)\b", re.I)
off = set()   # providers that stopped answering during this run


def get(url, headers=None, data=None, timeout=45):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), r.headers


def words(text):
    return {w[:5] for w in re.findall(r"[a-z]{3,}", text.lower())}


def pexels(query):
    url = "https://api.pexels.com/v1/search?" + urllib.parse.urlencode({"query": query, "orientation": "landscape", "per_page": 20})
    while True:
        try:
            body, head = get(url, {"Authorization": PEXELS})
            break
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            reset = float(e.headers.get("X-Ratelimit-Reset") or 0) - time.time()
            wait = min(max(reset, 300), 900)          # the reset header can refer to the monthly window
            if time.time() + wait > DEADLINE:
                off.add("pexels")
                return []
            print(f"Pexels hourly limit reached, waiting {wait / 60:.0f} min", flush=True)
            time.sleep(wait)
    return [{"uid": f"pexels:{p['id']}", "url": p["src"]["large"], "thumb": p["src"]["medium"], "text": p.get("alt") or "",
             "by": p.get("photographer", ""), "link": p.get("url", ""), "from": "Pexels"} for p in json.loads(body)["photos"]]


def openverse(query):
    url = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(
        {"q": query, "license_type": "commercial,modification", "category": "photograph", "aspect_ratio": "wide", "size": "large", "page_size": 20, "mature": "false"})
    body, _ = get(url)
    return [{"uid": f"openverse:{p['id']}", "url": p["url"], "thumb": p.get("thumbnail") or p["url"],
             "text": " ".join([p.get("title") or ""] + [t.get("name", "") for t in p.get("tags") or []]),
             "by": f"{p.get('creator') or 'Unknown'}, CC {p.get('license', '').upper()}", "link": p.get("foreign_landing_url", ""), "from": "Openverse"}
            for p in json.loads(body)["results"]]


def commons(query):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
        {"action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrsearch": query + " filetype:bitmap",
         "gsrlimit": 30, "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": 960})
    body, _ = get(url)
    time.sleep(1)
    out = []
    for p in sorted(json.loads(body).get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0)):
        i = (p.get("imageinfo") or [{}])[0]
        if not i or i.get("width", 0) < 1000 or not 1.05 <= i["width"] / max(i.get("height", 1), 1) <= 2.4:
            continue
        meta = i.get("extmetadata", {})
        strip = lambda k: re.sub(r"<[^>]+>", "", meta.get(k, {}).get("value", "")).strip()
        text = p["title"][5:].rsplit(".", 1)[0] + " " + strip("ImageDescription")[:300]
        out.append({"uid": f"commons:{p['pageid']}", "url": i["thumburl"], "thumb": i["thumburl"].replace("/960px-", "/330px-"), "text": text,
                    "by": f"{strip('Artist')[:60] or 'Wikimedia Commons'}, {strip('LicenseShortName')}", "link": i.get("descriptionurl", ""), "from": "Wikimedia Commons"})
    return out


def candidates(query):
    """Yield lists of plausible candidates, best source first."""
    short = " ".join(query.split()[:2])
    plan = ([("pexels", pexels, query)] if PEXELS else []) + [("openverse", openverse, query), ("commons", commons, query), ("commons", commons, short)]
    want = words(query)
    for name, fn, q in plan:
        if name in off:
            continue
        try:
            found = fn(q)
        except urllib.error.HTTPError as e:
            print(f"  {name}: HTTP {e.code}")
            if e.code in (401, 403, 429):
                off.add(name)
            continue
        except Exception as e:
            print(f"  {name}: {e}")
            continue
        found = [c for c in found if not BAD.search(c["text"]) or BAD.search(query)]
        if name != "pexels":   # open archives need a word match; Pexels ranking is already reliable
            need = 1 if len(want) < 2 else 2
            found = sorted([c for c in found if len(words(c["text"]) & want) >= need], key=lambda c: -len(words(c["text"]) & want))
        if found:
            yield found


def judge(title, query, cands):
    """Ask Claude which thumbnail suits the date idea. Returns candidates in preference order."""
    content, kept = [], []
    for c in cands[:6]:
        try:
            im = Image.open(io.BytesIO(get(c["thumb"])[0])).convert("RGB")
        except Exception:
            continue
        im.thumbnail((384, 384))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=80)
        kept.append(c)
        content += [{"type": "text", "text": f"Photo {len(kept)}:"},
                    {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}}]
    if not kept:
        return []
    content.append({"type": "text", "text": f'These are options for the cover photo of a couples date idea titled "{title}" (search: {query}). '
                    "Pick the one that is attractive, clear, well lit and obviously shows this activity. Reject off-topic, dull, blurry, "
                    "watermarked or text-heavy images. Reply with only the photo number, or 0 if none is good."})
    body, _ = get("https://api.anthropic.com/v1/messages", {"x-api-key": CLAUDE, "anthropic-version": "2023-06-01", "content-type": "application/json"},
                  json.dumps({"model": MODEL, "max_tokens": 1024, "messages": [{"role": "user", "content": content}]}).encode(), 90)
    text = "".join(b.get("text", "") for b in json.loads(body)["content"] if b.get("type") == "text")
    m = re.search(r"\d+", text)
    n = int(m.group()) if m else 0
    return [kept[n - 1]] if 0 < n <= len(kept) else []


def ahash(im):
    px = list(im.convert("L").resize((9, 8)).getdata())
    return sum(1 << (r * 8 + c) for r in range(8) for c in range(8) if px[r * 9 + c] > px[r * 9 + c + 1])


def save(cand, path):
    raw = get(cand["url"], timeout=60)[0]
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    if im.width < 600:
        raise ValueError("too small")
    im.thumbnail((960, 960))
    h = ahash(im)
    im.save(path, "WEBP", quality=80, method=6)
    return h


def pick(title, query, used, hashes, path):
    for group in candidates(query):
        group = [c for c in group if c["uid"] not in used]
        if CLAUDE and "claude" not in off and group:
            try:
                group = judge(title, query, group)
            except Exception as e:
                print(f"  photo check unavailable ({e}); continuing without it")
                off.add("claude")
        for c in group[:4]:
            try:
                h = save(c, path)
            except Exception as e:
                print(f"  download failed: {e}")
                continue
            if any(bin(h ^ other).count("1") <= 4 for other in hashes):
                path.unlink()
                used.add(c["uid"])
                continue
            used.add(c["uid"])
            hashes.append(h)
            return {"src": path.relative_to(ROOT).as_posix(), "uid": c["uid"], "by": c["by"], "link": c["link"], "from": c["from"], "hash": f"{h:x}"}
    return None


def titles():
    out = {}
    for f in ("data.js", "data-more.js"):
        for line in (ROOT / "js" / f).read_text().splitlines():
            m = re.match(r"([a-z0-9][\w-]*)\|([^|]+)\|", line)
            if m:
                out[m[1]] = m[2]
    out.update(re.findall(r'"id":"([\w-]+)","title":"([^"]+)"', (ROOT / "js" / "data-unique.js").read_text()))
    return out


def write(store):
    STORE.write_text(json.dumps(store, indent=1) + "\n")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    queries = json.loads((ROOT / "data" / "queries.json").read_text())
    reject = set(json.loads((ROOT / "data" / "photo-reject.json").read_text()))
    store = json.loads(STORE.read_text()) if STORE.exists() else {}
    pools = store.pop("_pools", {})
    ok = lambda e: bool(e.get("uid")) and e["uid"] not in reject and (ROOT / e["src"]).exists()
    store = {k: v for k, v in store.items() if k in queries["ideas"] and ok(v)}
    pools = {k: [e for e in v if ok(e) and (not PEXELS or e["from"] == "Pexels")] for k, v in pools.items() if k in queries["pools"]}
    entries = list(store.values()) + [e for v in pools.values() for e in v]
    used = reject | {e["uid"] for e in entries}
    hashes = [int(e["hash"], 16) for e in entries]
    names = titles()
    print(f"Sources: {'Pexels, ' if PEXELS else ''}Openverse, Wikimedia Commons. Photo check: {'on' if CLAUDE else 'off'}.")
    if not PEXELS:
        print("::warning::No PEXELS_API_KEY secret. Photos will be noticeably weaker. A key is free at pexels.com/api.")

    # Theme nights and at-home ideas first: they are what people see first.
    order = sorted(queries["ideas"], key=lambda i: (not i.startswith("u-"), not i.startswith(("f-", "h-", "x-"))))
    missed = []
    for n, key in enumerate(order, 1):
        old = store.get(key)
        upgrade = old and PEXELS and old["from"] != "Pexels"     # found before the Pexels key was added
        if (old and not upgrade) or time.time() > DEADLINE:
            continue
        print(f"[{n}/{len(order)}] {names.get(key, key)}", flush=True)
        path = OUT / f"{key}.webp"
        if old and old["src"] == path.relative_to(ROOT).as_posix():
            path = OUT / f"{key}-2.webp"           # keep the old file until a better one is in hand
        got = pick(names.get(key, key), queries["ideas"][key], used, hashes, path)
        if got:
            store[key] = got
            write({**store, "_pools": pools})
        elif not old:
            missed.append(key)

    for name, query in queries["pools"].items():
        have = pools.setdefault(name, [])
        slug = re.sub(r"\W+", "-", name.lower())
        taken = {e["src"] for e in have}
        for k in range(1, POOL_SIZE + 1):
            path = OUT / f"pool-{slug}-{k}.webp"
            if len(have) >= POOL_SIZE or time.time() > DEADLINE:
                break
            if path.relative_to(ROOT).as_posix() in taken:
                continue
            got = pick(f"a {name} to visit", query, used, hashes, path)
            if not got:
                break
            have.append(got)
            write({**store, "_pools": pools})

    write({**store, "_pools": pools})
    wanted = {e["src"] for e in list(store.values()) + [e for v in pools.values() for e in v]}
    for f in OUT.glob("*.webp"):
        if f.relative_to(ROOT).as_posix() not in wanted:
            f.unlink()
    print(f"{len(store)} of {len(order)} ideas have a photo; {len(missed)} found nothing suitable this run.")
    if not store:
        sys.exit("No photos could be downloaded. See the messages above.")


if __name__ == "__main__":
    main()
