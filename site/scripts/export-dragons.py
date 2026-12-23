"""Exports the Sofy Dragons models for the web viewer.

Usage: python3 scripts/export-dragons.py <path to the sofy-dragons repo>
Writes public/sofy-dragons/<kind>.json (one box tree, plus rotations and positions for each pose),
public/sofy-dragons/<kind>.png (its four colors stacked top to bottom), public/sofy-dragons/items.png
(every 16x16 icon the page uses), src/data/dragons.json and src/data/sofy-items.json.
Models and textures are based on Ice and Fire (LGPL-3.0); see the credits on the page.
"""
import json, os, re, sys, zipfile
from PIL import Image

repo = sys.argv[1]
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
out = os.path.join(here, "public", "sofy-dragons")
os.makedirs(out, exist_ok=True)
A = os.path.join(repo, "src/main/resources/assets/iceandfire")
POSES = ["ground", "flight1", "flight2", "flight3", "flight4", "flight5", "flight6", "roar2", "sitting", "attack_stream_breath"]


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
tiers = {}
rarity = open(f"{repo}/src/main/java/dev/sofydragons/kinds/Rarity.java").read()
for tier, word in (("uncommon", "UNCOMMONS"), ("rare", "RARES"), ("epic", "EPICS"), ("legendary", "LEGENDARIES"), ("mythic", "MYTHICS")):
    for k in re.findall(r'"(\w+)"', re.search(rf"\b{word} = Set\.of\((.*?)\)", rarity, re.S).group(1)):
        tiers[k] = tier


def bestiary(kind, page):
    """The paragraphs of a bestiary page, each on one line."""
    text = re.sub(r"<item>.*\n", "", open(f"{A}/lang/bestiary/en_us_0/sofy_{kind}_{page}.txt").read())
    return [" ".join(p.replace("-\n", "-").split()) for p in text.split("\n\n") if p.strip()]


kinds = []
for m in re.finditer(r'^    [A-Z_]+\("(\w+)", "([^"]+)", (true|false), 0x(\w{6}), 0x(\w{6}).*?List\.of\((.*?)\)\)[,;]', src, re.M | re.S):
    kind, name, _, c1, c2, body = m.groups()
    colors = re.findall(r'new Color\("(\w+)", "([^"]+)"', body)
    model = load(kind, "ground")
    base = flat(model["cubes"], -1, [])
    boxes = [[p, c["txOffset"][0], c["txOffset"][1], int(bool(c.get("txMirror")))] + r2(c["dimensions"]) + r2(c["offset"]) for c, p in base]
    poses = {}
    for pose in POSES:
        byname = {c["name"]: c for c, _ in flat(load(kind, pose)["cubes"], -1, [])}
        poses[pose] = [r2((byname.get(c["name"]) or c)["position"]) + r2((byname.get(c["name"]) or c)["rotation"]) for c, _ in base]
    json.dump({"tex": [model["textureWidth"], model["textureHeight"]], "boxes": boxes,
               "head": next(i for i, (c, _) in enumerate(base) if c["name"] == "HeadFront"), "poses": poses},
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
    look, hatch = bestiary(kind, 0), bestiary(kind, 1)
    g = lambda pre: next((p[len(pre):].strip() for p in look if p.startswith(pre)), "")
    moves = re.search(r"Riders can call on (.+?) \(V\) and (.+?) \(B\)", " ".join(look))
    kinds.append({"id": kind, "name": name, "tier": tiers.get(kind, "common"), "dark": "#" + c1, "glow": "#" + c2,
                  "colors": [{"id": a, "name": b} for a, b in colors],
                  "about": look[0], "home": g("Home:").rstrip("."),
                  "breath": next(p for p in look[1:] if not p.startswith(("Home:", "Colors:", "Riders"))),
                  "moves": list(moves.groups()) if moves else [],
                  "hatch": hatch[1]})
json.dump(kinds, open(os.path.join(here, "src/data/dragons.json"), "w"), indent=1)

# Every icon the page shows, in one image. Ids are what the page asks for.
T = os.path.join(repo, "src/main/resources/assets/sofydragons/textures")
icons = {}
for k in kinds:
    i = k["id"]
    for c in k["colors"]:
        icons[f"egg_{c['id']}"] = f"item/dragonegg_{c['id']}"
    icons |= {f"scales_{i}": f"item/scales_{k['colors'][0]['id']}", f"heart_{i}": f"item/{i}_dragon_heart", f"blood_{i}": f"item/{i}_dragon_blood",
              f"sword_{i}": f"item/dragon_sword_{i}", f"ingot_{i}": f"item/dragonsteel_{i}_ingot", f"plate_{i}": f"item/dragonsteel_{i}_chestplate",
              f"brick_{i}": f"block/dragonforge_{i}_brick"}
for n in """dragonwing_cloak dragon_sword_soul ancient_skull ancient_scythe ancient_ribs boss_spoils colossus_boots dragon_journal dragon_soul_gem empty_soul_gem dragon_treat dragon_whistle
        dragonrider_ballista dragonrider_harpoon dragonrider_lance dragonrider_race_horn dragonrider_saddle lair_cleaver lair_heartstone lair_map mythic_chart
        mythic_seed nemesis_blade nemesis_fang raid_crown raid_godfang raid_godshard raid_sigil realm_chronicle realm_compass_00 realm_divine_shard realm_skybell
        realm_wyrmmark siege_horn world_eater_lure world_eater_scale""".split():
    icons[n] = f"item/{n}"
for n in ("awakening_altar_top_lit", "incubator_lamp", "incubator_straw", "incubator_side_lit", "raid_gold", "show_stand_front", "show_stand_top",
          "lair_rune", "realm_altar_top", "hearth_coals", "hearth_embers"):
    f = next((x for x in os.listdir(f"{T}/block") if x.endswith(n + ".png")), None)
    if f:
        icons[n] = f"block/{f[:-4]}"
    else:
        print("no block", n)
cols = 32
rows = -(-len(icons) // cols)
sheet = Image.new("RGBA", (cols * 16, rows * 16))
for n, (key, path) in enumerate(icons.items()):
    t = Image.open(f"{T}/{path}.png").convert("RGBA")
    sheet.paste(t.crop((0, 0, t.width, t.width)).resize((16, 16), Image.NEAREST), (n % cols * 16, n // cols * 16))
sheet.save(f"{out}/items.png", optimize=True)
json.dump({"cols": cols, "rows": rows, "ids": list(icons)}, open(os.path.join(here, "src/data/sofy-items.json"), "w"))
print(len(kinds), "kinds,", len(icons), "icons")
