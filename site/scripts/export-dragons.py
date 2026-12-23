"""Exports the Sofy Dragons models for the web viewer.

Usage: python3 scripts/export-dragons.py <path to the sofy-dragons repo>
Writes public/sofy-dragons/<kind>.json (one box tree, plus rotations and positions for each pose)
and public/sofy-dragons/<kind>.png (its four colors stacked top to bottom), and src/data/dragons.json.
Models and textures are based on Ice and Fire (LGPL-3.0); see the credits on the page.
"""
import json, os, re, sys, zipfile
from PIL import Image

repo = sys.argv[1]
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
out = os.path.join(here, "public", "sofy-dragons")
os.makedirs(out, exist_ok=True)
A = os.path.join(repo, "src/main/resources/assets/iceandfire")
POSES = ["ground", "flight1", "flight2", "flight3", "flight4", "flight5", "flight6", "roar2", "sitting"]


def load(kind, pose):
    with zipfile.ZipFile(f"{A}/models/tabula/{kind}dragon/{kind}dragon_{pose}.tbl") as z:
        return json.loads(z.read("model.json"))


def flat(cubes, parent, acc):
    for c in cubes:
        if c.get("hidden"):
            continue
        i = len(acc)
        acc.append((c, parent))
        flat(c.get("children", []), i, acc)
    return acc


r2 = lambda v: [round(x, 2) for x in v]
src = open(f"{repo}/src/main/java/dev/sofydragons/DragonKind.java").read()
kinds = []
for m in re.finditer(r'^    [A-Z_]+\("(\w+)", "([^"]+)", (true|false), 0x(\w{6}), 0x(\w{6}).*?List\.of\((.*?)\)\)[,;]', src, re.M | re.S):
    kind, name, _, c1, c2, body = m.groups()
    colors = re.findall(r'new Color\("(\w+)", "([^"]+)"', body)
    base = flat(load(kind, "ground")["cubes"], -1, [])
    model = load(kind, "ground")
    boxes = [[p, c["txOffset"][0], c["txOffset"][1], int(bool(c.get("txMirror")))] + r2(c["dimensions"]) + r2(c["offset"]) for c, p in base]
    poses = {}
    for pose in POSES:
        byname = {c["name"]: c for c, _ in flat(load(kind, pose)["cubes"], -1, [])}
        poses[pose] = [r2((byname.get(c["name"]) or c)["position"]) + r2((byname.get(c["name"]) or c)["rotation"]) for c, _ in base]
    json.dump({"tex": [model["textureWidth"], model["textureHeight"]], "boxes": boxes, "poses": poses},
              open(f"{out}/{kind}.json", "w"), separators=(",", ":"))
    skins = []
    for cid, _ in colors:
        t = Image.open(f"{A}/textures/entity/{kind}dragon/{cid}_5.png").convert("RGBA")
        eyes = f"{A}/textures/entity/{kind}dragon/{cid}_5_eyes.png"
        if os.path.exists(eyes):
            t = Image.alpha_composite(t, Image.open(eyes).convert("RGBA"))
        skins.append(t)
    w, h = skins[0].size
    sheet = Image.new("RGBA", (w, h * len(skins)))
    for i, t in enumerate(skins):
        sheet.paste(t, (0, h * i))
    sheet.save(f"{out}/{kind}.png", optimize=True)
    paras = [" ".join(p.split("\n")) for p in re.sub(r"<item>.*\n", "", open(f"{A}/lang/bestiary/en_us_0/sofy_{kind}_0.txt").read()).split("\n\n") if p.strip()]
    paras = [p.strip() for p in paras]
    g = lambda pre: next((p[len(pre):].strip() for p in paras if p.startswith(pre)), "")
    kinds.append({"id": kind, "name": name, "dark": "#" + c1, "glow": "#" + c2,
                  "colors": [{"id": a, "name": b} for a, b in colors],
                  "about": paras[0], "home": g("Home:"), "breath": next((p for p in paras[1:] if "breath" in p.lower() and not p.startswith(("Home", "Color", "Rider"))), "")})
json.dump(kinds, open(os.path.join(here, "src/data/dragons.json"), "w"), indent=1)
print(len(kinds), "kinds")
