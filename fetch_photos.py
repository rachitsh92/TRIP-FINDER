#!/usr/bin/env python3
"""One-time helper (Python 3.8+, no packages): downloads a photo for every top place in data.js from Wikipedia
into ./photos and writes photos-data.js, so the site shows them from your own repo (tiles link to the article).

    python3 fetch_photos.py

Better photos (optional), pick one free key (both can be set; Pexels is tried first, Pixabay second, Wikipedia last):
  Pixabay: log in at https://pixabay.com/api/docs/ , your key is shown on that page, then run
      PIXABAY_KEY=your_key python3 fetch_photos.py     (Windows PowerShell:  $env:PIXABAY_KEY="your_key"; python3 fetch_photos.py)
  Pexels (if its key sign-ups are open again): PEXELS_KEY=your_key python3 fetch_photos.py
If a service says "rate limited", just run the script again later; it carries on where it stopped.

Wrong picture? Add  "Place name": "Exact Wikipedia article title"  to photo-overrides.json and run it again;
it only downloads what is missing. Same output as fetch-photos.mjs, use whichever you prefer."""
import json, os, re, subprocess, sys, time, unicodedata, urllib.parse, urllib.request

API = os.environ.get("WIKI_API", "https://en.wikipedia.org/w/api.php")
UA = "BLR-Trip-Finder/1.0 (static travel guide; personal project)"
LIMIT = int(os.environ.get("LIMIT", "0"))

# data.js is JavaScript; let Node read it if present, otherwise parse it with a small fallback.
def load_destinations():
    js = open("data.js", encoding="utf8").read()
    try:
        out = subprocess.run(["node", "-e", "eval(require('fs').readFileSync('data.js','utf8')+';console.log(JSON.stringify(DESTINATIONS.map(d=>({name:d.name,places:d.places}))))')"],
                             capture_output=True, text=True, check=True).stdout
        return json.loads(out)
    except Exception:
        dests = []
        for m in re.finditer(r'name:\s*"([^"]+)".*?places:\s*\[(.*?)\]', js, re.S):
            dests.append({"name": m.group(1), "places": re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(2))})
        return dests

PEXELS_KEY = os.environ.get("PEXELS_KEY", "").strip()
PIXABAY_KEY = os.environ.get("PIXABAY_KEY", "").strip()
class RateLimited(Exception): pass

def get(url, binary=False, headers=None):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})}), timeout=30) as r:
                data = r.read()
                return data if binary else json.loads(data)
        except urllib.error.HTTPError as e:
            if e.code == 429 and headers: raise RateLimited()
            if e.code in (429, 500, 502, 503): time.sleep(1.5 * (i + 1)); continue
            raise
    raise RuntimeError("too many retries")

def slug(s): return re.sub(r"[^\w]+", "-", unicodedata.normalize("NFKD", s.lower())).strip("-")[:60]
def place_query(p): return re.sub(r"\s+", " ", re.sub(r"[()]", " ", p)).strip()

def find_pexels(place, dest):
    country = re.sub(r"\s*\(.*?\)", "", dest["name"])
    q = place_query(place)
    if len(q.split(" ")) <= 2 and not re.search(r"[/&]", country): q += " " + country
    api = os.environ.get("PEXELS_API", "https://api.pexels.com/v1/search")
    j = get(api + "?per_page=1&orientation=portrait&query=" + urllib.parse.quote(q), headers={"Authorization": PEXELS_KEY})
    p = (j.get("photos") or [None])[0]
    if not p: return None
    return {"src": p["src"].get("large") or p["src"]["original"], "page": p["url"], "who": p.get("photographer", ""), "source": "Pexels"}

def find_pixabay(place, dest):
    country = re.sub(r"\s*\(.*?\)", "", dest["name"])
    q = place_query(place)
    if len(q.split(" ")) <= 2 and not re.search(r"[/&]", country): q += " " + country
    api = os.environ.get("PIXABAY_API", "https://pixabay.com/api/")
    url = api + "?key=" + urllib.parse.quote(PIXABAY_KEY) + "&image_type=photo&orientation=vertical&safesearch=true&per_page=3&q=" + urllib.parse.quote(q[:100])
    for wait in (0, 30, 60):  # Pixabay allows 100 requests per minute; if we hit it, wait it out
        time.sleep(wait)
        try:
            j = get(url); break
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
    else:
        raise RateLimited()
    h = (j.get("hits") or [None])[0]
    if not h: return None
    return {"src": h.get("webformatURL") or h["largeImageURL"], "page": h["pageURL"], "who": h.get("user", ""), "source": "Pixabay"}

def find_photo(place, dest, overrides):
    base = API + "?action=query&format=json&prop=pageimages%7Cinfo&piprop=thumbnail&pithumbsize=640&inprop=url&redirects=1"
    if place in overrides:
        j = get(base + "&titles=" + urllib.parse.quote(overrides[place]))
    else:
        country = re.sub(r"\s*\(.*?\)", "", dest["name"])
        q = place_query(place)
        if len(q.split(" ")) <= 2 and not re.search(r"[/&]", country): q += " " + country
        j = get(base + "&generator=search&gsrlimit=4&pilimit=4&gsrsearch=" + urllib.parse.quote(q))
    pages = sorted(((j.get("query") or {}).get("pages") or {}).values(), key=lambda p: p.get("index", 0))
    return next((p for p in pages if p.get("thumbnail")), None)

def main():
    overrides = json.load(open("photo-overrides.json")) if os.path.exists("photo-overrides.json") else {}
    out = {}
    if os.path.exists("photos-data.js"):
        txt = open("photos-data.js", encoding="utf8").read()
        out = json.loads(re.sub(r";\s*$", "", txt[txt.index("{"):] if "{" in txt.split("\n", 2)[-1] else "{}")) if "{\n" in txt else {}
    os.makedirs("photos", exist_ok=True)
    done = fetched = 0; missing = []; stop = False
    for d in load_destinations():
        if stop: break
        for place in d["places"]:
            if LIMIT and done >= LIMIT: break
            done += 1
            if place in out and os.path.exists(out[place]["file"]): continue
            try:
                px = find_pexels(place, d) if (PEXELS_KEY and place not in overrides) else None
                if not px and PIXABAY_KEY and place not in overrides: px = find_pixabay(place, d); time.sleep(0.7)
                hit = None if px else find_photo(place, d, overrides)
                if not px and not hit: missing.append(place); print("no photo:", place); continue
                src = px["src"] if px else hit["thumbnail"]["source"]
                m = re.search(r"\.(jpe?g|png|webp)$", src.split("?")[0], re.I)
                path = f"photos/{slug(d['name'])}-{slug(place)}{('.' + m.group(1).lower()) if m else '.jpg'}"
                open(path, "wb").write(get(src, binary=True))
                if px:  # tile opens a Wikipedia search for info; the photographer is credited on hover and in the README
                    out[place] = {"file": path, "url": "https://en.wikipedia.org/w/index.php?search=" + urllib.parse.quote(place_query(place)),
                                  "title": place, "credit": f"Photo: {px['who']} / {px['source']}", "creditUrl": px["page"]}
                else:
                    out[place] = {"file": path, "url": hit["fullurl"], "title": hit["title"]}
                fetched += 1; print("ok:", place, "->", px["source"] if px else hit["title"])
                if px: time.sleep(0.4)
            except RateLimited:
                print("\nRate limited: run the script again in about an hour, it will carry on."); stop = True; break
            except Exception as e:
                missing.append(place); print("failed:", place, "-", e)
            time.sleep(0.2)
    open("photos-data.js", "w", encoding="utf8").write(
        "// Generated by fetch_photos.py: place name -> local photo file + Wikipedia article. Safe to re-generate.\nconst PLACE_PHOTOS = "
        + json.dumps(out, indent=1, ensure_ascii=False) + ";\n")
    print(f"\nDone. {fetched} new photo(s), {len(out)} in total, {len(missing)} without a photo.")
    if missing: print("Missing:", " | ".join(missing), "\nAdd them to photo-overrides.json and run again.")

main()
