"""Additional concert pieces. A leading ~ gives the bar two dotted beats.

Only the old single-line tunes are taken from the cited songbooks. The
march's middle eight, the Gossec interlude, transitions, harmony, reprises,
orchestration and the two pieces for bivouac and desert are original.
"""

# The verse swings in 6/8. The quicker subdivision straightens into
# two groups of four for the marching refrain, without a tempo jump.
OIGNON_VERSE = """
~G: r6 D2 D2 D2 | ~G D7: G6 A4 A2 | ~G: B4 B2 A2 B2 A2 |
~G: G4 G2 B4 B2 | ~D7: A6 D2 D2 D2 | ~G D7: G6 A4 A2 |
~G: B4 B2 A2 B2 A2 | ~G D7: G4 A2 B4 A2 | ~G: G8 r2 d2
"""
OIGNON_REFRAIN = """
G: B2 B B B2 d2 | G: B2 B B B2 d2 | E7: e2 d2 c2 B2 | Am: c6 c2 |
D7: A2 A A A2 c2 | D7: A2 A A A2 c2 | D7: d2 c2 B2 A2 | G: B6 d2 |
G: B2 B B B2 d2 | G: B2 B B B2 d2 | E7: e2 d2 c2 B2 | Am: c6 c2 |
D7: A2 A A A2 c2 | D7: A2 A A A2 c2 | D7: d2 c2 B2 A2 | G: G6 r2
"""
OIGNON = "|".join(
    [
        OIGNON_VERSE,
        OIGNON_REFRAIN,
        OIGNON_VERSE,
        OIGNON_REFRAIN,
        "G: B2 d2 B2 G2 | C: c2 e2 c2 G2 | D7: d2 c2 B2 A2 | G: G6 r2",
    ]
)

# Fanchon, the dotted tune and answering high strain.
FANCHON = """
C: r4 G4 | C: c6 G2 | G7: G3 A G3 F | C: E4 D4 |
C: C3 D E3 F | G: G3 G D3 D | C: G4 G3 G | C: G4 G3 G |
F: A3 G A3 B | C: c3 c B3 c | G7: d3 c B3 A | G7: B4 A4 |
C: G6 G B | C: c2 r2 G3 G | C: G3 F E3 D | C: C3 D E3 F |
C: G3 G F3 F | G7: G6 B A | C: G3 r D4 | G: D4 D3 E |
G7: G3 F D3 E | G: F4 F4 | G7: G,4 G,3 D | G7: D4 D3 E |
G7: G3 F D3 E | C: C3 E E3 F | C: G3 F E3 F | C: G3 F E3 F |
G7: G3 F E3 F | C: G3 r c4 | C: c6 B2 | G7: d3 c B3 c |
G: B4 G4 | C: G3 r c4 | C: c6 B2 | G7: d3 c B3 c |
C: c4 G4 | C: C4 G4 | C: c6 r2
"""

# Two calls from the Marche consulaire with a new minor-key trio in the middle.
MARENGO_CALL = """
A: c#4 c#3 c# | A: c#4 e3 d | A: c#4 c#3 c# | A: c#4 e3 d |
A E7: c#4 A3 G# | D E7: F#4 B4 | E7: G#4 G#3 F# | E7: E2 r6 |
A: c#4 c#3 c# | A: c#4 e3 d | A: c#4 c#3 c# | A: c#4 e3 d |
A E7: c#4 A3 G# | D E7: F#4 c#3 B | A: A8 | E7: G#3 F# G#3 B
"""
MARENGO_TRIO = """
F#m: c#4 A3 F# | C#7: G#2 E#2 G#2 c#2 | D: d4 A3 F# | A: E2 A2 c#4 |
Bm: B3 A B2 d2 | F#m: c#2 B2 A2 F#2 | Bm: D2 F#2 A2 B2 | E7: G#6 r2
"""
MARENGO_END = """
A: A2 E E E2 E2 | A: A2 E2 A2 c#2 | D: e2 B B B2 B2 | E7: c#2 B2 A2 B2 |
A: c#2 E E E2 E2 | A: A2 E2 A2 c#2 | D: e2 B B B2 B2 | E7: c#2 B2 A2 B2 |
A: c#2 E E C#2 E2 | E7: B2 E E C#2 E2 | A: A2 r6 | A: A2 r2 A2 r2 | A: A6 r2
"""
MARENGO = "|".join([MARENGO_CALL, MARENGO_TRIO, MARENGO_TRIO, MARENGO_CALL, MARENGO_END])

# Gossec, instrumental prelude from Le Chant du 14 juillet. Wind band,
# a lower answer by the string section and a new processional bridge.
HYMN = """
B-: r12 B-2 B-2 | E-: e-8 f4 f4 | E-: g10 g2 b-2 g2 |
B-: e-4 f g a-6 g4 | B-7: g2 f2 f2 f2 f4 d2 e-2 | E-: f8 f2 g2 a-2 f2 |
Cm B-: e-2 B-2 f2 e-2 B-4 e-2 f2 | E- A-: g4 g4 g4 a-4 |
E- B-7: g8 f4 b-2 a-2 | B-7: g4 a-3 g f4 e-4 | B-: d4 d3 d d4 B-2 B-2
"""
INTERLUDE = """
E-: e-8 B-4 G4 | A-: c6 B-2 A-4 G4 | Fm: F4 A-4 c4 e-4 | B-7: d8 B-4 c2 d2 |
Cm: e-6 f2 e-4 c4 | A-: c4 A-4 F4 G4 | Fm B-: A-4 c4 d4 B-4 | B-7: f8 r4 B-2 B-2
"""
JUILLET = "|".join([HYMN, INTERLUDE, HYMN, "E-: e-4 B-4 G4 B-4 | E-: e-12 r4"])

# A quiet 3/4 handoff across the evening watches. The same melody returns
# with the oblique movement in the bass replaced by a horn countermelody.
VESPER = """
G: r8 B2 A2 | G: G6 D2 G2 A2 | Em: B8 d2 B2 | C: c6 B2 A2 G2 |
D7: F#8 D4 | Em: E4 G4 B4 | C: c6 B2 G4 | Am D7: A4 c2 B2 A2 F#2 |
G: G8 B2 d2 | G: g6 d2 B2 G2 | Bm: F#4 A4 d4 | C: e6 d2 c2 B2 |
Am: A8 c2 A2 | Em: B6 A2 G4 | C: E4 G4 c4 | D7: A6 F#2 D2 F#2 |
G: G8 D4 | Em: B,4 E4 G4 | Am: A8 c2 B2 | C: G6 E2 C4 |
D7: D6 A2 G2 F#2 | Bm: D4 F#4 B4 | Em: E6 F#2 G2 B2 | C D7: c4 G2 A2 F#4 |
G: G8 B2 d2 | G: g6 d2 B2 G2 | Em: B8 d2 B2 | C: c6 B2 A2 G2 |
Am: E6 F#2 G2 A2 | G: B4 G4 D4 | C: E4 G4 c4 | D7: A6 F#2 D2 F#2 |
G: G8 B2 A2 | Em: G6 D2 E2 F#2 | C: G8 E4 | D7: F#8 D4 | G: G10 r2
"""

# A long approach across the sand. The strings mark the footfall under
# a solo clarinet, then the instruments exchange the rising call.
ROSETTE = """
Dm: r8 D3 E- F2 A2 | Dm: d6 c#2 d4 A4 | E-: G2 F2 E-4 G4 B-4 |
Dm: A6 F2 E-2 F2 D4 | A7: C#8 A,8 | Dm: D2 F2 A4 d4 c#2 d2 |
Gm: B-6 A2 G4 F4 | E-: G4 B-4 G2 F2 E-4 | A7: E4 C#4 A,4 r4 |
Dm: F6 E-2 D4 A4 | B-: B-4 d4 c4 B-4 | Gm: A2 G2 F2 G2 D4 G4 |
A7: A6 B-2 A4 c#4 | Dm: d8 A4 d4 | E-: e-8 d4 c4 | Gm A7: B-4 G4 A2 E2 C#4 |
Dm: D8 r4 A,2 C#2 | Dm: D6 A,2 D4 F4 | Gm: G6 D2 G4 B-4 | A7: A8 G2 F2 E4 |
Dm: F4 E-4 D4 A,4 | E-: E-2 F2 G4 B-4 G4 | Gm: D4 G4 A4 B-4 |
A7: A6 G2 E4 C#4 | Dm: D8 D3 E- F2 A2 | Dm: d6 c#2 d4 A4 |
E-: G2 F2 E-4 G4 B-4 | Dm: A6 F2 E-2 F2 D4 | A7: C#8 A,8 |
Dm: A2 F2 D4 d4 A4 | E-: G4 B-4 G2 F2 E-4 | Gm A7: D4 G4 A2 E2 C#4 | Dm: D12 r4
"""

BOOK_TWO = {
    "marengo": (
        MARENGO,
        98,
        8,
        [
            (0, "band"),
            (8, "brass"),
            (16, "strings"),
            (24, "winds"),
            (32, "band"),
            (40, "brass"),
            (48, "tutti"),
        ],
    ),
    "fanchon": (
        FANCHON + "|" + FANCHON,
        122,
        8,
        [
            (0, "winds"),
            (12, "dance"),
            (21, "strings"),
            (29, "band"),
            (39, "dance"),
            (52, "winds"),
            (60, "strings"),
            (68, "tutti"),
        ],
    ),
    "juillet": (
        JUILLET,
        87,
        16,
        [(0, "winds"), (5, "brass"), (11, "dark"), (15, "strings"), (19, "band"), (25, "tutti")],
    ),
    "oignon": (
        OIGNON,
        106,
        8,
        [(0, "winds"), (9, "dance"), (17, "band"), (25, "strings"), (34, "brass"), (42, "tutti")],
    ),
    "bivouac": (
        VESPER,
        81,
        12,
        [(0, "dusk"), (8, "bow"), (16, "solo"), (24, "bow"), (32, "dusk")],
    ),
    "rosette": (
        ROSETTE,
        99,
        16,
        [(0, "dunes"), (9, "patrol"), (17, "shadow"), (24, "column")],
    ),
}


def nocturne(note, changes, melody, style, last, i):
    """Waltz in three with a quiet echo, no drums or closing crash."""
    for j, group in enumerate(changes):
        low, root, third, fifth = group[:4]
        length = 3 / len(changes)
        at = j * length
        note("vc", low, at, length * 0.92, 0.45)
        if last:
            note("vn", third + 12, 0, 3.2, 0.19)
            note("hn", fifth, 0, 3.2, 0.34)
            note("pizz", low, 0, 1.1, 0.35)
            continue
        if style == "bow":
            note("hn", third, at, length * 0.96, 0.32)
            note("bs", root, at, length * 0.91, 0.24)
        if style == "solo":
            note("sp", fifth, at, 0.48, 0.26)
            note("vn", third, at, length * 0.87, 0.24)
        for k in range(1, int(length * 2)):
            p = [root, fifth, third, root, third, fifth][k]
            note("pizz", p, at + k * 0.5, 0.46, 0.30 if k % 2 else 0.40)
        if i % 4 == 3 and style != "solo":
            note("fl", fifth + 12, at + length * 0.5, length * 0.38, 0.23)
            note("fl", third + 12, at + length * 0.88, length * 0.12, 0.18)
    for start, ticks, pitch in melody:
        length = ticks * 0.25
        at = start * 0.25
        if style == "bow":
            note("vn", pitch + 12, at, length, 0.60)
            note("cl", pitch, at, length * 0.94, 0.49)
        elif style == "solo":
            note("hn", pitch, at, length * 0.98, 0.75)
            note("vc", pitch - 12, at, length * 0.94, 0.43)
        else:
            note("cl", pitch, at, length * 0.96, 0.82)
            if last or i % 4 in (2, 3):
                note("fl", pitch + 12, at, length * 0.86, 0.24)


def desert(note, changes, melody, style, last, i):
    """A pedal in the cellos and a change of weight over four beats."""
    quiet = style in ("dunes", "shadow")
    tutti = style == "column"
    for j, group in enumerate(changes):
        low, root, third, fifth = group[:4]
        length = 4 / len(changes)
        at = j * length
        note("vc", low, at, length * 0.95, 0.61)
        note("hn", root, at, length * 0.93, 0.23 if quiet else 0.45)
        if last:
            note("tb", low, 0, 3.3, 0.50)
            note("vn", fifth, 0, 3.4, 0.31)
            note("cl", third, 0, 3.5, 0.31)
            break
        for k in range(int(length * 2)):
            key = [1, 3, 2, 1, 3, 1, 2, 3][k]
            note("pizz" if quiet else "sp", group[key], at + k / 2, 0.40, 0.30 + 0.12 * (k % 3 == 0))
        if not quiet:
            note("bs", third, at, length * 0.86, 0.33)
            note("tb", low, at, 0.92, 0.41)
    if style != "shadow" or i % 2 == 0:
        note("BDrumNewhit_v6_rr1_Sum", 0, 0, 1.6, 0.56 if quiet else 0.90)
    if not last and style != "shadow":
        for step, level in [(0, 0.52), (0.75, 0.25), (1.5, 0.44), (2.5, 0.21), (3, 0.41), (3.75, 0.22)]:
            note("snare3_p_2" if quiet else "snare3_mp_1", 0, step, 0.30, level * (0.45 if quiet else 1))
    for start, ticks, pitch in melody:
        length, at = ticks * 0.25, start * 0.25
        if style == "shadow":
            note("vc", pitch, at, length * 0.97, 0.68)
            note("bs", pitch - 12, at, length * 0.88, 0.43)
        else:
            note("cl", pitch, at, length * 0.92, 0.83 if quiet else 0.48)
            if i % 4 == 3 or tutti:
                note("fl", pitch + 12, at, length * 0.88, 0.24)
            if not quiet:
                note("vn", pitch + (0 if tutti else 12), at, length * 0.97, 0.65)
            if tutti:
                note("tp", pitch, at, length * 0.88, 0.68)
                note("hn", pitch - 12, at, length * 0.92, 0.34)
