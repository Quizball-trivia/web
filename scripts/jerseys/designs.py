"""
Club and flag jerseys, current and retro, as data: `python3 designs.py` writes jerseys.json for make_jerseys.py.

Owner's brief (2026-12-25): each jersey is as close as possible to one specific, famous real shirt (named in `ref`),
every detail a little changed:
  - the shirt itself (colours, collar, cuffs, stripes, panels) follows that season;
  - the sponsor sits where and how the real one did (colour, case, layout, font feel) under a made-up name that points
    to the original by meaning, never by spelling ("KEEN" for the treble-season electronics brand), and never a
    betting sponsor;
  - the crest is a joke on the club's nickname or symbol (crests.mjs), never its real crest; countries carry their flag;
  - a retro only where the shirt is memorable.
Jerseys on sale today that get a new drawing keep their id: `replaces` names it, the draft is `<id>_v2`.
"""

import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
W, CREAM, BLACK, GOLD, NAVY = "#f4f5f7", "#f3eedf", "#111111", "#f5c400", "#0b1f4f"


def crest(file, v=0.3, u=0.72, size=0.165):
    return {"type": "img", "file": file, "u": u, "v": v, "size": size}


def club(id):
    return crest("club_" + id)


def flag(code, v=0.3):
    return crest("flag_" + code, v=v, size=0.155)


def maker(color, v=0.3, u=0.28):
    return {"type": "maker", "u": u, "v": v, "size": 0.05, "color": color}


def word(text, color, font="black", w=0.46, h=0.085, v=0.45, u=0.5):
    return {"type": "text", "text": text, "color": color, "font": font, "u": u, "v": v, "w": w, "h": h}


def two(text, color, font="trebuchet", v=0.46):
    """A two-line sponsor (the airlines)."""
    return word(text, color, font, w=0.56, h=0.25, v=v)


def stars(n, color, v=0.205):
    return {"type": "stars", "u": 0.72, "v": v, "n": n, "r": 0.017, "gap": 0.038, "color": color}


def kit(shorts, strim, socks, ktrim):
    return {"shorts": [shorts, strim], "socks": [socks, ktrim]}


S = []


def J(id, group, for_, era, ref, en, ka, **spec):
    d = {"id": id, "group": group, "for": for_, "era": era, "ref": ref, "name": {"en": en, "ka": ka}}
    d.update(spec)
    S.append(d)


# ── Clubs ────────────────────────────────────────────────────────────────────────────────────────────
J("barcelona_v2", "club", "FC Barcelona", "current", "2024–25: wide stripes, the music app's green dot", "Barcelona Blue & Red", "ბარსელონას ლურჯ-წითელი",
  replaces="jersey_barcelona", template="crew", base="#a50044", collar=NAVY, piping=GOLD, pattern={"type": "stripes", "n": 5, "colors": ["#a50044", "#16367a"]},
  marks=[{"type": "disk", "u": 0.33, "v": 0.45, "r": 0.036, "color": "#1ed760"}, word("tunes", W, "round", w=0.3, h=0.075, u=0.57), club("barcelona"), maker(W)],
  **kit(NAVY, "#a50044", NAVY, "#a50044"))
J("barcelona_retro", "club", "FC Barcelona", "retro", "2008–09 treble: the white chest box with blue lower case", "Barcelona Blue & Red Retro", "ბარსელონას ლურჯ-წითელი რეტრო",
  template="polo", base="#a50044", collar=NAVY, piping=NAVY, pattern={"type": "stripes", "n": 7, "colors": ["#a50044", NAVY]},
  marks=[{"type": "box", "u": 0.5, "v": 0.45, "w": 0.56, "h": 0.12, "radius": 0.03, "color": W}, word("for every child", "#1a8fd6", "round", w=0.48, h=0.06),
         club("barcelona"), maker(W)], **kit(NAVY, "#a50044", NAVY, "#a50044"))

J("real_v2", "club", "Real Madrid CF", "current", "2024–25: white, gold trim, the airline in black", "Madrid White", "მადრიდის თეთრი",
  replaces="jersey_real", template="crew", base=W, collar=BLACK, piping="#c9a227", pattern={"type": "side", "w": 0.05, "colors": ["#e6e6ea"]},
  marks=[two("Fly\nGulf", BLACK), club("real"), maker(BLACK)], **kit(W, "#c9a227", W, "#c9a227"))
J("real_retro", "club", "Real Madrid CF", "retro", "2002–03 Galácticos: purple-navy trim, dark blue “mobile” word", "Madrid White Retro", "მადრიდის თეთრი რეტრო",
  template="polo", base=CREAM, collar="#3d1f6e", piping="#3d1f6e",
  marks=[word("sigma mobile", "#1f2f7a", "din", w=0.5, h=0.07), club("real"), maker("#3d1f6e")], **kit(CREAM, "#3d1f6e", CREAM, "#3d1f6e"))

J("man_united_v2", "club", "Manchester United", "current", "2024–25: red, white chip-maker word", "Manchester Red", "მანჩესტერის წითელი",
  replaces="jersey_man_united", template="crew", base="#da291c", collar=BLACK, piping=W,
  marks=[word("chipset", W, "din", w=0.42, h=0.075), club("man_united"), maker(W)], **kit(W, "#da291c", BLACK, "#da291c"))
J("man_united_retro", "club", "Manchester United", "retro", "1998–99 treble: black-and-white collar, black bold capitals", "Manchester Red Retro", "მანჩესტერის წითელი რეტრო",
  template="polo", base="#d01f2c", collar=W, piping=BLACK, pattern={"type": "pinstripes", "n": 22, "w": 0.5, "colors": ["#c21b27"]},
  marks=[word("KEEN", BLACK, "black", w=0.38, h=0.085), club("man_united"), maker(W)], **kit(W, BLACK, BLACK, W))

J("arsenal_current", "club", "Arsenal", "current", "2024–25: red with white sleeves, the airline in white", "London Red & White", "ლონდონის წითელ-თეთრი",
  template="crew", base="#db0007", sleeves=W, collar=W,
  marks=[two("Fly\nGulf", W), club("arsenal"), maker(W)], **kit(W, "#db0007", W, "#db0007"))

J("liverpool_v2", "club", "Liverpool", "current", "2024–25: red, white bank name in two lines", "Liverpool Red", "ლივერპულის წითელი",
  replaces="jersey_liverpool", template="crew", base="#c8102e", collar=W, piping="#00b2a9",
  marks=[two("Royal\nCharter", W), club("liverpool"), maker(W)], **kit("#c8102e", W, "#c8102e", W))
J("liverpool_retro", "club", "Liverpool", "retro", "2004–05 Istanbul: red, white beer-slogan word", "Liverpool Red Retro", "ლივერპულის წითელი რეტრო",
  template="polo", base="#c8102e", collar=W, piping=W,
  marks=[word("Probably", W, "italic", w=0.48, h=0.09), club("liverpool"), maker(W)], **kit("#c8102e", W, "#c8102e", W))

J("chelsea_v2", "club", "Chelsea", "current", "2024–25: royal blue, thin gold trim, a small white word", "London Blue", "ლონდონის ლურჯი",
  replaces="jersey_chelsea", template="crew", base="#034694", collar="#034694", piping="#dba111",
  marks=[word("endless", W, "din", w=0.36, h=0.065), club("chelsea"), maker(W)], **kit("#034694", W, W, "#034694"))
J("chelsea_retro", "club", "Chelsea", "retro", "2004–05 first title: white collar, white phone-brand capitals", "London Blue Retro", "ლონდონის ლურჯი რეტრო",
  template="polo", base="#0a3a9c", collar=W, piping="#d71920",
  marks=[word("TRI STAR mobile", W, "bold", w=0.52, h=0.07), club("chelsea"), maker(W)], **kit("#0a3a9c", W, W, "#d71920"))

J("boca_juniors_v2", "club", "Boca Juniors", "current", "2024–25: the gold band, crew neck, dark side panels", "Buenos Aires Blue & Gold", "ბუენოს-აირესის ლურჯ-ოქროსფერი",
  replaces="jersey_boca_juniors", template="crew", base="#0b3a8c", collar="#f4b400", piping="#f4b400",
  pattern={"type": "band", "v0": 0.41, "v1": 0.53, "sleeves": True, "colors": ["#f4b400"]}, layers=[{"type": "side", "w": 0.06, "colors": ["#082a68"]}],
  marks=[club("boca") | {"v": 0.28}, maker(W, v=0.28)], **kit("#0b3a8c", "#f4b400", "#0b3a8c", "#f4b400"))
J("boca_juniors_retro", "club", "Boca Juniors", "retro", "1981 Maradona: gold polo collar, thinner band, no sponsor", "Buenos Aires Blue & Gold Retro", "ბუენოს-აირესის ლურჯ-ოქროსფერი რეტრო",
  template="polo", base="#0b2a6f", collar="#f4b400", piping="#f4b400", pattern={"type": "band", "v0": 0.43, "v1": 0.5, "colors": ["#f4b400"]},
  marks=[club("boca"), maker(W)], **kit("#0b2a6f", "#f4b400", "#0b2a6f", "#f4b400"))

J("man_city_v2", "club", "Manchester City", "current", "2024–25: sky blue, the airline in navy", "Manchester Blue", "მანჩესტერის ლურჯი",
  replaces="jersey_man_city", template="crew", base="#6cabdd", collar="#1c2c5b", piping=W,
  marks=[two("Union\nAirways", "#1c2c5b"), club("man_city"), maker("#1c2c5b")], **kit(W, "#1c2c5b", "#6cabdd", W))
J("man_city_retro", "club", "Manchester City", "retro", "2011–12 last-minute title: lighter sky, navy collar, the airline in white", "Manchester Sky Retro", "მანჩესტერის ცისფერი რეტრო",
  template="polo", base="#8cc4ea", collar="#1c2c5b", piping="#1c2c5b",
  marks=[word("Union Airways", W, "trebuchet", w=0.52, h=0.075), club("man_city"), maker(W)], **kit(W, "#1c2c5b", "#8cc4ea", "#1c2c5b"))

J("river_plate_v2", "club", "River Plate", "current", "2024–25: the red sash, red crew neck", "Buenos Aires Red Stripe", "ბუენოს-აირესის წითელი ზოლი",
  replaces="jersey_river_plate", template="crew", base=W, collar="#d71920", piping="#d71920", pattern={"type": "sash", "flip": True, "w": 0.085, "colors": ["#d71920"]},
  marks=[club("river") | {"v": 0.27}, maker(BLACK, v=0.27, u=0.24)], **kit(BLACK, W, W, "#d71920"))
J("river_plate_retro", "club", "River Plate", "retro", "1986 world club champions: cream, black-edged sash, black collar", "Buenos Aires Red Stripe Retro", "ბუენოს-აირესის წითელი ზოლი რეტრო",
  template="polo", base=CREAM, collar=BLACK, pattern={"type": "sash", "flip": True, "w": 0.1, "edge": 0.012, "colors": ["#d71920", BLACK]},
  marks=[club("river") | {"v": 0.27}, maker(BLACK, v=0.27, u=0.24)], **kit(BLACK, CREAM, CREAM, "#d71920"))

J("galatasaray_v2", "club", "Galatasaray", "current", "2024–25: red and yellow halves, the car-rental word", "Istanbul Red & Yellow", "სტამბოლის წითელ-ყვითელი",
  replaces="jersey_galatasaray", template="crew", base="#a90432", collar="#fdb912", piping="#fdb912", pattern={"type": "halves", "colors": ["#a90432", "#fdb912"]},
  marks=[word("RENTAL", W, "black", w=0.26, h=0.07, u=0.3), club("galatasaray"), maker("#a90432")], **kit(W, "#a90432", "#a90432", "#fdb912"))
J("galatasaray_retro", "club", "Galatasaray", "retro", "2000 UEFA Cup: wide red-yellow stripes, the phone-network word", "Istanbul Red & Yellow Retro", "სტამბოლის წითელ-ყვითელი რეტრო",
  template="polo", base="#a90432", collar="#a90432", piping="#fdb912", pattern={"type": "stripes", "n": 4, "colors": ["#a90432", "#fdb912"]},
  marks=[word("CELLNET", W, "black", w=0.44, h=0.075), club("galatasaray"), maker(W)], **kit(W, "#a90432", "#a90432", "#fdb912"))

J("bayern_v2", "club", "FC Bayern Munich", "current", "2024–25: red, the magenta telecom square", "Munich Red", "მიუნხენის წითელი",
  replaces="jersey_bayern", template="crew", base="#dc052d", collar=W, piping=W,
  marks=[{"type": "box", "u": 0.5, "v": 0.45, "w": 0.17, "h": 0.17, "radius": 0.015, "color": "#e20074"}, word("• •  •", W, "black", w=0.13, h=0.04),
         club("bayern"), maker(W)], **kit("#dc052d", W, "#dc052d", W))
J("bayern_retro", "club", "FC Bayern Munich", "retro", "2001 Champions League: red with navy lines, the carmaker word", "Munich Red & Navy Retro", "მიუნხენის წითელ-ლურჯი რეტრო",
  template="polo", base="#dc052d", collar=W, piping="#0b2a6f", pattern={"type": "pinstripes", "n": 9, "w": 0.22, "colors": ["#0b2a6f"]},
  marks=[word("MOTOR", W, "black", w=0.4, h=0.08), club("bayern"), maker(W)], **kit("#dc052d", W, "#dc052d", "#0b2a6f"))

J("milan_v2", "club", "AC Milan", "current", "2024–25: red-black stripes, the airline in white", "Milan Red & Black", "მილანის წითელ-შავი",
  replaces="jersey_milan", template="crew", base="#d71920", collar=BLACK, piping=BLACK, pattern={"type": "stripes", "n": 7, "colors": ["#d71920", BLACK]},
  marks=[two("Fly\nGulf", W), club("milan"), maker(W)], **kit(W, BLACK, BLACK, "#d71920"))
J("milan_retro", "club", "AC Milan", "retro", "1988–89 Sacchi: thin stripes, white collar, white bank name", "Milan Red & Black Retro", "მილანის წითელ-შავი რეტრო",
  template="polo", base="#d71920", collar=W, piping=W, pattern={"type": "stripes", "n": 11, "colors": ["#d71920", BLACK]},
  marks=[word("MILANO BANCA", W, "din", w=0.5, h=0.07), club("milan"), maker(W)], **kit(W, BLACK, W, "#d71920"))

J("fenerbahce_v2", "club", "Fenerbahçe", "current", "2024–25: navy with thin yellow lines", "Istanbul Yellow & Navy", "სტამბოლის ყვითელ-ლურჯი",
  replaces="jersey_fenerbahce", template="crew", base="#13235b", collar="#f5c500", piping="#f5c500", pattern={"type": "pinstripes", "n": 9, "w": 0.18, "colors": ["#f5c500"]},
  marks=[club("fenerbahce"), maker("#f5c500")], **kit(W, "#13235b", "#13235b", "#f5c500"))
J("fenerbahce_retro", "club", "Fenerbahçe", "retro", "The classic “canary” stripes, white collar", "Istanbul Canary Retro", "სტამბოლის კანარა რეტრო",
  template="polo", base="#f9d000", collar=W, piping=NAVY, pattern={"type": "stripes", "n": 7, "colors": ["#f9d000", NAVY]},
  marks=[club("fenerbahce"), maker(W)], **kit(W, NAVY, NAVY, "#f9d000"))

J("psg", "club", "Paris Saint-Germain", "current", "2024–25: navy, the red centre stripe, the airline in white", "Paris Navy", "პარიზის მუქი ლურჯი",
  template="crew", base=NAVY, collar=NAVY, piping="#d71920", pattern={"type": "centre", "w": 0.22, "edge": 0.03, "colors": ["#d71920", W]},
  marks=[{"type": "box", "u": 0.5, "v": 0.47, "w": 0.52, "h": 0.2, "radius": 0.03, "color": NAVY}, two("Pearl\nAirways", W, v=0.47), club("psg"), maker(W)], **kit(NAVY, "#d71920", NAVY, "#d71920"))
J("psg_retro_v2", "club", "Paris Saint-Germain", "retro", "1990s: navy polo, wide red centre stripe with white edges", "Paris Blue", "პარიზის ლურჯი",
  replaces="jersey_psg_retro", template="polo", base=NAVY, collar=W, pattern={"type": "centre", "w": 0.3, "edge": 0.035, "colors": ["#d71920", W]},
  marks=[club("psg"), maker(W)], **kit(W, NAVY, NAVY, "#d71920"))

J("tottenham_v2", "club", "Tottenham Hotspur", "current", "2024–25: white, the insurer's letters in red", "London White", "ლონდონის თეთრი",
  replaces="jersey_tottenham", template="crew", base=W, collar="#132257", piping="#132257",
  marks=[word("ASSURE", "#d7182a", "black", w=0.4, h=0.08), club("tottenham"), maker("#132257")], **kit("#132257", W, W, "#132257"))
J("tottenham_retro", "club", "Tottenham Hotspur", "retro", "1980s: cream, navy collar, the navy lager word", "London White Retro", "ლონდონის თეთრი რეტრო",
  template="polo", base=CREAM, collar="#132257", piping="#132257", pattern={"type": "pinstripes", "n": 14, "w": 0.06, "colors": ["#c9cbd6"]},
  marks=[word("LAGER", "#132257", "black", w=0.38, h=0.08), club("tottenham"), maker("#132257")], **kit("#132257", CREAM, CREAM, "#132257"))

J("flamengo", "club", "Flamengo", "current", "2024–25: red-black hoops", "Rio Red & Black", "რიოს წითელ-შავი",
  template="crew", base="#c8102e", collar=BLACK, pattern={"type": "hoops", "n": 9, "top": 0.1, "colors": ["#c8102e", BLACK]},
  marks=[club("flamengo") | {"v": 0.27}, maker(W, v=0.27)], **kit(W, "#c8102e", "#c8102e", BLACK))
J("flamengo_retro", "club", "Flamengo", "retro", "1981 Zico world champions: thick hoops, white collar", "Rio Red & Black Retro", "რიოს წითელ-შავი რეტრო",
  template="polo", base="#c8102e", collar=W, pattern={"type": "hoops", "n": 5, "top": 0.14, "colors": ["#c8102e", BLACK]},
  marks=[club("flamengo"), maker(W)], **kit(W, BLACK, W, "#c8102e"))

J("besiktas", "club", "Beşiktaş", "current", "2024–25: white with black side panels", "Istanbul White & Black", "სტამბოლის თეთრ-შავი",
  template="crew", base=W, collar=BLACK, piping=BLACK, pattern={"type": "side", "w": 0.09, "colors": [BLACK]},
  marks=[club("besiktas"), maker(BLACK)], **kit(BLACK, W, W, BLACK))
J("besiktas_retro", "club", "Beşiktaş", "retro", "The classic black-and-white stripes", "Istanbul Stripes Retro", "სტამბოლის ზოლიანი რეტრო",
  template="polo", base=BLACK, collar=BLACK, pattern={"type": "stripes", "n": 9, "colors": [BLACK, W]},
  marks=[club("besiktas"), maker(W)], **kit(BLACK, W, BLACK, W))

J("aston_villa", "club", "Aston Villa", "current", "2024–25: claret with sky-blue sleeves", "Birmingham Claret & Blue", "ბირმინგემის ბორდო-ცისფერი",
  template="crew", base="#7a1e3c", sleeves="#8fc3e8", collar="#8fc3e8", marks=[club("aston_villa"), maker("#8fc3e8")], **kit(W, "#7a1e3c", "#8fc3e8", "#7a1e3c"))
J("aston_villa_retro", "club", "Aston Villa", "retro", "1982 European Cup: polo, sky collar, tonal stripes", "Birmingham Claret Retro", "ბირმინგემის ბორდო რეტრო",
  template="polo", base="#7a1e3c", sleeves="#8fc3e8", collar="#8fc3e8", piping="#7a1e3c", pattern={"type": "pinstripes", "n": 18, "w": 0.5, "colors": ["#721b38"]},
  marks=[club("aston_villa"), maker(W)], **kit(W, "#7a1e3c", "#7a1e3c", "#8fc3e8"))

J("corinthians", "club", "Corinthians", "current", "2024–25: white with black trims", "São Paulo White & Black", "სან-პაულუს თეთრ-შავი",
  template="crew", base=W, collar=BLACK, piping=BLACK, marks=[club("corinthians"), maker(BLACK)], **kit(BLACK, W, W, BLACK))
J("corinthians_retro", "club", "Corinthians", "retro", "1982 Sócrates: cream, black collar, the “democracy” word", "São Paulo White Retro", "სან-პაულუს თეთრი რეტრო",
  template="polo", base=CREAM, collar=BLACK, piping=BLACK,
  marks=[word("DEMOCRACIA", BLACK, "condensed", w=0.48, h=0.075), club("corinthians"), maker(BLACK)], **kit(BLACK, CREAM, CREAM, BLACK))

J("atletico_madrid_v2", "club", "Atlético de Madrid", "current", "2024–25: wide stripes, the desert airline", "Madrid Red & White", "მადრიდის წითელ-თეთრი",
  replaces="jersey_atletico_madrid", template="crew", base="#cb3524", collar="#272e61", piping="#272e61", pattern={"type": "stripes", "n": 5, "colors": ["#cb3524", W]},
  marks=[two("Desert\nAir", "#272e61"), club("atletico"), maker("#272e61")], **kit("#272e61", "#cb3524", "#272e61", "#cb3524"))
J("atletico_madrid_retro", "club", "Atlético de Madrid", "retro", "1995–96 double: thin stripes, navy collar, the sunny-coast word", "Madrid Red & White Retro", "მადრიდის წითელ-თეთრი რეტრო",
  template="polo", base="#cb3524", collar="#1a2c64", piping="#1a2c64", pattern={"type": "stripes", "n": 9, "colors": ["#cb3524", W]},
  marks=[word("COSTA SOL", "#1a2c64", "black", w=0.46, h=0.075), club("atletico"), maker("#1a2c64")], **kit("#1a2c64", "#cb3524", "#1a2c64", "#cb3524"))


# Serie A and La Liga top 5 by our players (production, 2026-12-24): Juventus 369, Inter 236, Roma 173, Napoli 77; Betis 234, Athletic 139.
J("juventus_v2", "club", "Juventus", "current", "2024–25: black-and-white stripes, the off-road carmaker", "Turin Black & White", "ტურინის შავ-თეთრი",
  replaces="jersey_juve", template="crew", base=W, collar=BLACK, piping=BLACK, pattern={"type": "stripes", "n": 7, "colors": [BLACK, W]},
  marks=[{"type": "box", "u": 0.5, "v": 0.46, "w": 0.4, "h": 0.12, "radius": 0.02, "color": BLACK}, word("4X4", W, "black", w=0.24, h=0.07, v=0.46), club("juventus"), maker(BLACK)],
  **kit(W, BLACK, W, BLACK))
J("juventus_retro", "club", "Juventus", "retro", "1995–96 Del Piero, European champions: thin stripes, polo, the electronics word", "Turin Black & White Retro", "ტურინის შავ-თეთრი რეტრო",
  template="polo", base=W, collar=W, piping=BLACK, pattern={"type": "stripes", "n": 11, "colors": [BLACK, W]},
  marks=[{"type": "box", "u": 0.5, "v": 0.45, "w": 0.4, "h": 0.1, "radius": 0.015, "color": W}, word("SOUND", BLACK, "black", w=0.3, h=0.065), club("juventus"), maker(BLACK)],
  **kit(W, BLACK, W, BLACK))
J("inter_v2", "club", "Inter Milan", "current", "2024–25: blue-black stripes", "Milan Blue & Black", "მილანის ლურჯ-შავი",
  replaces="jersey_inter", template="crew", base="#0068a8", collar=BLACK, piping="#c9a227", pattern={"type": "stripes", "n": 7, "colors": ["#0068a8", BLACK]},
  marks=[club("inter"), maker(W)], **kit(BLACK, "#0068a8", BLACK, "#0068a8"))
J("inter_retro", "club", "Inter Milan", "retro", "1997–98 Ronaldo, UEFA Cup: thin stripes, polo, the white tyre-maker word", "Milan Blue & Black Retro", "მილანის ლურჯ-შავი რეტრო",
  template="polo", base="#1d3f95", collar=BLACK, piping=BLACK, pattern={"type": "stripes", "n": 11, "colors": ["#1d3f95", BLACK]},
  marks=[word("GOMMA", W, "italic", w=0.42, h=0.085), club("inter"), maker(W)], **kit(BLACK, "#1d3f95", BLACK, "#1d3f95"))
J("roma_v2", "club", "AS Roma", "current", "2024–25: deep red, orange-yellow trim", "Rome Red & Yellow", "რომის წითელ-ყვითელი",
  replaces="jersey_roma", template="crew", base="#8e1f2f", collar="#f0bc42", piping="#f0bc42", marks=[club("roma"), maker("#f0bc42")], **kit(W, "#8e1f2f", BLACK, "#f0bc42"))
J("roma_retro", "club", "AS Roma", "retro", "2000–01 Totti title: red polo, yellow collar, the insurer's word", "Rome Red & Yellow Retro", "რომის წითელ-ყვითელი რეტრო",
  template="polo", base="#9a1d2e", collar="#f0bc42", piping="#f0bc42", marks=[word("ASSICURA", W, "black", w=0.46, h=0.075), club("roma"), maker(W)], **kit(W, "#9a1d2e", BLACK, "#f0bc42"))
J("napoli_v2", "club", "SSC Napoli", "current", "2024–25: sky blue, the cruise-line word", "Naples Blue", "ნეაპოლის ლურჯი",
  replaces="jersey_napoli", template="crew", base="#12a0d7", collar=W, piping=W, marks=[word("CRUISE", W, "black", w=0.4, h=0.075), club("napoli"), maker(W)], **kit(W, "#12a0d7", "#12a0d7", W))
J("napoli_retro", "club", "SSC Napoli", "retro", "1986–87 Maradona's first title: sky blue polo, the pasta-maker word", "Naples Blue Retro", "ნეაპოლის ლურჯი რეტრო",
  template="polo", base="#3aa6dd", collar=W, piping=W, marks=[word("PASTA", "#d7182a", "black", w=0.38, h=0.085), club("napoli"), maker(W)], **kit(W, "#3aa6dd", "#3aa6dd", W))
J("betis", "club", "Real Betis", "current", "2024–25: green-and-white stripes", "Seville Green & White", "სევილიის მწვანე-თეთრი",
  template="crew", base=W, collar="#00954c", piping="#00954c", pattern={"type": "stripes", "n": 7, "colors": ["#00954c", W]},
  marks=[club("betis"), maker("#00954c")], **kit(W, "#00954c", "#00954c", W))
J("athletic", "club", "Athletic Club", "current", "2024–25: red-and-white stripes, black shorts", "Bilbao Red & White", "ბილბაოს წითელ-თეთრი",
  template="crew", base=W, collar=BLACK, piping=BLACK, pattern={"type": "stripes", "n": 7, "colors": ["#ee2523", W]},
  marks=[club("athletic"), maker(BLACK)], **kit(BLACK, W, BLACK, "#ee2523"))
J("athletic_retro", "club", "Athletic Club", "retro", "1983–84 double, no sponsor: thick stripes, polo", "Bilbao Red & White Retro", "ბილბაოს წითელ-თეთრი რეტრო",
  template="polo", base=W, collar=BLACK, pattern={"type": "stripes", "n": 5, "colors": ["#d81e1e", W]}, marks=[club("athletic"), maker(BLACK)], **kit(BLACK, W, BLACK, "#d81e1e"))

# ── Flags ────────────────────────────────────────────────────────────────────────────────────────────
J("georgia", "nation", "GE", "alt", "A second home shirt: white, red trims and side panels", "Georgia Home", "საქართველო",
  template="crew", base=W, collar="#da291c", piping="#da291c", pattern={"type": "side", "w": 0.06, "colors": ["#da291c"]},
  marks=[flag("GE"), maker("#da291c")], **kit(W, "#da291c", W, "#da291c"))
J("georgia_90s", "nation", "GE", "retro", "1990s: white polo, red collar, a red chest band", "Georgia Retro", "საქართველო რეტრო",
  template="polo", base=W, collar="#da291c", piping="#da291c", pattern={"type": "chest", "bands": [[0.42, 0.45]], "colors": ["#da291c"]},
  marks=[flag("GE"), maker("#da291c")], **kit(W, "#da291c", "#da291c", W))
J("argentina", "nation", "AR", "current", "2022 world champions: stripes, three stars", "Argentina Home", "არგენტინა",
  template="crew", base=W, collar=BLACK, piping=BLACK, pattern={"type": "stripes", "n": 5, "phase": 0.5, "colors": ["#74acdf", W]},
  marks=[stars(3, GOLD), flag("AR"), maker(BLACK)], **kit(BLACK, W, W, "#74acdf"))
J("argentina_retro_v2", "nation", "AR", "retro", "1986 Maradona: narrower stripes, sky-blue polo collar", "Argentina Retro", "არგენტინა რეტრო",
  replaces="jersey_argentina_retro", template="polo", base=W, collar="#74acdf", pattern={"type": "stripes", "n": 7, "phase": 0.5, "colors": ["#74acdf", W]},
  marks=[flag("AR"), maker("#1f3fa8")], **kit(BLACK, W, W, "#74acdf"))
J("brazil", "nation", "BR", "current", "Today: yellow with a fine pattern, blue trim, green side panels, five stars", "Brazil Home", "ბრაზილია",
  template="crew", base="#ffdc02", collar="#1f3fa8", piping="#1f3fa8", pattern={"type": "pinstripes", "n": 26, "w": 0.5, "colors": ["#f7d400"]}, layers=[{"type": "side", "w": 0.05, "colors": ["#009c3b"]}],
  marks=[stars(5, "#009c3b"), flag("BR"), maker("#1f3fa8")], **kit("#1f3fa8", W, W, "#009c3b"))
J("brazil_retro_v2", "nation", "BR", "retro", "1970 Pelé: plain yellow, green round collar and cuffs", "Brazil Retro", "ბრაზილია რეტრო",
  replaces="jersey_brazil_retro", template="crew", base="#ffdc02", collar="#009c3b", piping="#009c3b", marks=[flag("BR"), maker("#009c3b")], **kit("#1f3fa8", W, W, "#ffdc02"))
J("spain_v2", "nation", "ES", "current", "Today: red, yellow trim, one star", "Spain", "ესპანეთი",
  replaces="jersey_spain", template="crew", base="#c60b1e", collar=NAVY, piping="#ffc400", marks=[stars(1, GOLD), flag("ES"), maker("#ffc400")], **kit(NAVY, "#ffc400", NAVY, "#c60b1e"))
J("spain_retro", "nation", "ES", "retro", "1982 home World Cup: red polo, yellow collar", "Spain Retro", "ესპანეთი რეტრო",
  template="polo", base="#c60b1e", collar="#ffc400", piping=NAVY, marks=[flag("ES"), maker(W)], **kit(NAVY, "#c60b1e", NAVY, "#ffc400"))
J("turkey", "nation", "TR", "current", "Today: red with a white chest band", "Turkey Home", "თურქეთი",
  template="crew", base="#e30a17", collar=W, piping=W, pattern={"type": "band", "v0": 0.42, "v1": 0.48, "colors": [W]}, marks=[flag("TR"), maker(W)], **kit(W, "#e30a17", "#e30a17", W))
J("turkey_retro", "nation", "TR", "retro", "2002 World Cup third place: red polo, white collar and band", "Turkey Retro", "თურქეთი რეტრო",
  template="polo", base="#e30a17", collar=W, piping=W, pattern={"type": "band", "v0": 0.41, "v1": 0.47, "colors": [W]}, marks=[flag("TR"), maker(W)], **kit(W, "#e30a17", "#e30a17", W))
J("usa", "nation", "US", "current", "Today: white, navy collar, thin chest stripes", "USA Home", "აშშ",
  template="crew", base=W, collar="#0a2463", piping="#0a2463",
  pattern={"type": "chest", "bands": [[0.4, 0.425], [0.44, 0.465], [0.48, 0.505]], "colors": ["#c8102e", "#0a2463", "#c8102e"]}, marks=[flag("US"), maker("#0a2463")], **kit("#0a2463", W, W, "#0a2463"))
J("usa_retro", "nation", "US", "retro", "1994 home World Cup: red-and-white stripes, navy collar", "USA Retro", "აშშ რეტრო",
  template="polo", base=CREAM, collar="#0a2463", piping="#0a2463", pattern={"type": "stripes", "n": 9, "colors": ["#c8102e", CREAM]}, marks=[flag("US"), maker("#0a2463")], **kit("#0a2463", CREAM, CREAM, "#c8102e"))
J("england_v2", "nation", "GB-ENG", "current", "Today: white, navy collar, one star", "England Home", "ინგლისი",
  replaces="jersey_england_home", template="crew", base=W, collar="#0a2463", piping="#c8102e", marks=[stars(1, "#0a2463"), flag("GB-ENG"), maker("#0a2463")], **kit("#0a2463", W, W, "#0a2463"))
J("england_retro", "nation", "GB-ENG", "retro", "1966 world champions: plain red, white round collar", "England Retro", "ინგლისი რეტრო",
  template="crew", base="#c8102e", collar=W, marks=[flag("GB-ENG"), maker(W)], **kit(W, "#c8102e", "#c8102e", W))
J("scotland", "nation", "GB-SCT", "current", "Today: navy, white trim", "Scotland Home", "შოტლანდია",
  template="crew", base="#0b2a5b", collar=W, piping=W, marks=[flag("GB-SCT"), maker(W)], **kit(W, "#0b2a5b", "#0b2a5b", W))
J("scotland_retro", "nation", "GB-SCT", "retro", "1978 World Cup: navy polo, white collar, tonal stripes", "Scotland Retro", "შოტლანდია რეტრო",
  template="polo", base="#0b2a5b", collar=W, piping="#c8102e", pattern={"type": "pinstripes", "n": 18, "w": 0.45, "colors": ["#0e3166"]},
  marks=[flag("GB-SCT"), maker(W)], **kit(W, "#0b2a5b", "#c8102e", "#0b2a5b"))
J("wales", "nation", "GB-WLS", "current", "Today: red, green-and-white trim", "Wales Home", "უელსი",
  template="crew", base="#c8102e", collar=W, piping="#00b140", marks=[flag("GB-WLS"), maker(W)], **kit("#c8102e", W, "#c8102e", "#00b140"))
J("northern_ireland", "nation", "GB-NIR", "current", "Today: green, white trim", "Northern Ireland Home", "ჩრდილოეთ ირლანდია",
  template="crew", base="#009a49", collar=W, piping=W, marks=[flag("GB-NIR"), maker(W)], **kit(W, "#009a49", "#009a49", W))
J("india", "nation", "IN", "current", "Today: blue, saffron trim", "India Home", "ინდოეთი",
  template="crew", base="#1f4fa8", collar="#ff9933", piping="#ff9933", marks=[flag("IN"), maker("#ff9933")], **kit(W, "#1f4fa8", "#1f4fa8", "#ff9933"))
J("colombia", "nation", "CO", "current", "Today: yellow, navy collar, red trim", "Colombia Home", "კოლუმბია",
  template="crew", base="#fcd116", collar="#003893", piping="#ce1126", marks=[flag("CO"), maker("#003893")], **kit("#003893", "#fcd116", W, "#ce1126"))
J("colombia_retro", "nation", "CO", "retro", "1990s Valderrama: yellow polo, blue-and-red chest stripes", "Colombia Retro", "კოლუმბია რეტრო",
  template="polo", base="#fcd116", collar="#003893", pattern={"type": "chest", "bands": [[0.41, 0.44], [0.44, 0.47]], "colors": ["#003893", "#ce1126"]},
  marks=[flag("CO"), maker("#003893")], **kit("#003893", "#fcd116", "#ce1126", "#fcd116"))
J("mexico_v2", "nation", "MX", "current", "Today: green, red collar, darker side panels", "Mexico", "მექსიკა",
  replaces="jersey_mexico", template="crew", base="#006847", collar="#ce1126", piping=W, pattern={"type": "side", "w": 0.07, "colors": ["#00573c"]},
  marks=[flag("MX"), maker(W)], **kit(W, "#006847", "#ce1126", W))
J("mexico_retro", "nation", "MX", "retro", "1986 home World Cup: green polo, white collar, red trim", "Mexico Retro", "მექსიკა რეტრო",
  template="polo", base="#006847", collar=W, piping="#ce1126", marks=[flag("MX"), maker(W)], **kit(W, "#006847", "#ce1126", W))
J("chile", "nation", "CL", "current", "Today: red, blue collar", "Chile Home", "ჩილე",
  template="crew", base="#d52b1e", collar="#0039a6", piping=W, marks=[flag("CL"), maker(W)], **kit("#0039a6", W, W, "#d52b1e"))
J("greece", "nation", "GR", "current", "Today: white, thin blue chest stripes", "Greece Home", "საბერძნეთი",
  template="crew", base=W, collar="#0d5eaf", piping="#0d5eaf", pattern={"type": "chest", "bands": [[0.4, 0.42], [0.44, 0.46], [0.48, 0.5]], "colors": ["#0d5eaf"]},
  marks=[flag("GR"), maker("#0d5eaf")], **kit(W, "#0d5eaf", W, "#0d5eaf"))
J("greece_retro", "nation", "GR", "retro", "2004 European champions: blue polo, white chest band", "Greece Retro", "საბერძნეთი რეტრო",
  template="polo", base="#0d5eaf", collar=W, pattern={"type": "band", "v0": 0.42, "v1": 0.48, "colors": [W]}, marks=[flag("GR"), maker(W)], **kit("#0d5eaf", W, "#0d5eaf", W))
J("peru", "nation", "PE", "current", "Today: white, the red sash", "Peru Home", "პერუ",
  template="crew", base=W, collar="#d91023", pattern={"type": "sash", "w": 0.075, "colors": ["#d91023"]},
  marks=[flag("PE", v=0.27) | {"u": 0.76}, maker("#d91023", v=0.27)], **kit(W, "#d91023", W, "#d91023"))
J("peru_retro", "nation", "PE", "retro", "1970 Cubillas: cream polo, wide red sash", "Peru Retro", "პერუ რეტრო",
  template="polo", base=CREAM, collar="#d91023", pattern={"type": "sash", "w": 0.1, "colors": ["#d91023"]},
  marks=[flag("PE", v=0.27) | {"u": 0.76}, maker("#d91023", v=0.27)], **kit(CREAM, "#d91023", CREAM, "#d91023"))
J("germany", "nation", "DE", "current", "Today: white, thin flag stripe, four stars", "Germany Home", "გერმანია",
  template="crew", base=W, collar=BLACK, piping=BLACK,
  pattern={"type": "chest", "bands": [[0.41, 0.425], [0.425, 0.44], [0.44, 0.455]], "colors": [BLACK, "#dd0000", "#ffce00"]},
  marks=[stars(4, BLACK), flag("DE"), maker(BLACK)], **kit(BLACK, W, W, BLACK))
J("germany_retro_v2", "nation", "DE", "retro", "1990 world champions: the black-red-gold chevron", "Germany Retro", "გერმანია რეტრო",
  replaces="jersey_germany_retro", template="polo", base=W, collar=BLACK,
  pattern={"type": "chevron", "v0": 0.3, "slope": 0.5, "widths": [0.03, 0.03, 0.03], "colors": [BLACK, "#dd0000", "#ffce00"]},
  marks=[flag("DE", v=0.24), maker(BLACK, v=0.24)], **kit(BLACK, W, W, BLACK))
J("portugal_v2", "nation", "PT", "current", "Today: deep red, green collar, gold trim", "Portugal", "პორტუგალია",
  replaces="jersey_portugal", template="crew", base="#a6192e", collar="#006600", piping="#f5c400", marks=[flag("PT"), maker("#f5c400")], **kit("#006600", "#a6192e", "#a6192e", "#006600"))
J("portugal_retro", "nation", "PT", "retro", "Euro 2004 at home: maroon polo, green chest band", "Portugal Retro", "პორტუგალია რეტრო",
  template="polo", base="#8b1a2b", collar="#006600", pattern={"type": "band", "v0": 0.4, "v1": 0.46, "colors": ["#006600"]}, marks=[flag("PT"), maker(W)], **kit("#006600", "#8b1a2b", "#8b1a2b", "#006600"))

# Left out on purpose (owner 2026-12-25: a retro only where the shirt is memorable): India, Chile, Wales, Northern Ireland.
NO_RETRO = ["IN", "CL", "GB-WLS", "GB-NIR"]

# Retro polo shirts get the button strip under the collar (owner 2026-12-25: "make the retro classics even better").
for d in S:
    if d["era"] == "retro" and d.get("template") == "polo":
        d.setdefault("marks", []).insert(0, {"type": "placket", "v0": 0.235, "v1": 0.335, "w": 0.036, "color": d.get("collar", d["base"]), "button": d["base"] if d.get("collar") != d["base"] else W, "buttons": 2})

if __name__ == "__main__":
    json.dump(S, open(os.path.join(HERE, "jerseys.json"), "w"), ensure_ascii=False, indent=1)
    print(len(S), "jerseys")
