"""Eight original pieces for Austerbitz.

Each phrase below contains chords and a written melody. A digit is a
duration in sixteenths, a comma lowers a note by an octave, a dash is a
flat. The instrumental parts follow the score below the tunes.
"""


def join(*parts):
    return "|".join(p.strip() for p in parts)


# 1. Sous les peupliers. A song for the clarinet in F, in three.
# The second eight bars finish on the dominant. The flute takes the
# tune back from the cellos after an excursion into D minor.
POPLARS = """
F: A6 G2 F2 A2 | C7: G4 E4 r2 C2 | Dm: D2 F2 A4 G2 F2 | Am: E8 C4 |
B-: D4 F4 B-3 A | F: A4 c3 B- A2 G2 | Gm C7: G2 D2 E4 F2 G2 | F: F8 r2 C2
"""
SUN = """
F: A3 B- c4 A4 | C: G6 E2 G2 A2 | Dm: F3 G A4 d4 | Am: c6 A2 E4 |
B-: B-6 d2 c2 B-2 | Gm: G4 B-4 d4 | Dm G7: A4 G3 A B2 A2 | C: G8 r2 E2
"""
SHADE = """
Dm: F6 E2 D2 F2 | A7: E4 C#4 A,4 | Dm: D4 A4 d2 c2 | Gm: B-6 A2 G4 |
B-: F4 D2 F2 B-2 A2 | F: A4 G4 F4 | Gm C7: D4 B-,2 C2 E2 G2 | C7: B-6 G2 E2 C2
"""
PEUPLIERS = join(
    "F: r4 C4 A,4 | B-: B-,6 D2 F4 | F: A4 F4 C4 | C7: E8 r2 C2",
    POPLARS, SUN, SHADE, POPLARS,
    "B-: D4 B-4 A2 G2 | F: F6 A2 c4 | Gm C7: B-4 G4 E3 G | F: F12",
)

# 2. La veillée des cantinières. A brisk 6/8 country dance with an
# off-beat fiddle part and a B minor middle strain.
JIG = """
D: D2 F#2 A2 F#4 D2 | G: G2 B2 d2 B4 G2 | D: A4 d2 F#2 A2 F#2 | A7: E6 r2 C#2 E2 |
D: D2 F#2 A2 d4 c#2 | G: B4 G2 d2 B2 G2 | D A7: F#2 A2 F#2 E2 F#2 E2 | D: D6 D4 r2
"""
PARTNERS = """
A: c#2 B2 A2 E4 A2 | D: F#2 A2 d2 F#6 | Em: G2 B2 e2 d2 B2 G2 | A7: c#6 A2 B2 c#2 |
D: d4 A2 F#4 A2 | G: B2 d2 g2 d4 B2 | D A7: A2 F#2 A2 c#2 B2 A2 | D: d8 r4
"""
LANTERN = """
Bm: B,4 D2 F#4 D2 | F#7: C#4 A#,2 C#4 E2 | Bm: D4 F#2 B4 A2 | Em: G6 r2 F#2 E2 |
G: B4 d2 G4 B2 | D: A2 F#2 D2 A4 B2 | Em: G2 F#2 E2 B2 G2 E2 | A7: C#4 E2 A4 C#2
"""
CANTINE = join(
    "D: r6 A,2 D2 F#2 | A7: E2 C#2 A,2 E4 C#2",
    JIG, PARTNERS, JIG, LANTERN, JIG, PARTNERS,
    "D A7: F#4 A2 E4 C#2 | D: D8 r4",
)

# 3. Premier appel. A horn call in C, answered first by the bassoon,
# then by trumpets above a walking bass. No drums until the last return.
HORN = """
C: C4 G6 E2 G4 | F: A6 G2 F4 C4 | C: E2 F2 G4 c6 B2 | G7: B8 G4 r4 |
Am: A4 E4 C4 E4 | Dm: F6 G2 A4 d4 | C G7: c4 G4 F2 E2 D4 | C: C12 r4
"""
RANKS = """
G: G4 D2 G2 B4 r2 G2 | Am: A6 G2 E4 C4 | D7: F#6 A2 c4 B2 A2 | G: B8 r4 G4 |
F: A2 G2 A4 c4 A4 | C: G6 E2 C4 E4 | Dm: F4 A4 d3 c B2 A2 | G7: G8 D4 r2 G,2
"""
APPEL = join(
    HORN, RANKS,
    "Am: C8 E8 | G: D4 G6 B,2 D4 | F: C4 A,4 C4 F4 | E7: G#8 E6 r2 |"
    "Am: A4 c6 B2 A4 | F: F8 A4 F4 | Dm: D2 F2 A4 d4 c2 A2 | G7: B4 D4 G6 r2",
    HORN,
    "F: F4 C4 A6 G2 | C: E4 G4 c6 G2 | G7: B4 G4 F4 D4 | C: C16",
)

# 4. Les éclaireurs. Alternating pairs of short clarinet and fife
# phrases above a light side drum. The second half turns to B flat.
SCOUTS = """
Gm: G3 A B-2 G2 | D7: F#4 D2 A2 | Gm: G2 A B- d2 B-2 | Cm: c4 G2 r2 |
B-: F3 G B-2 d2 | E-: c2 B-2 G2 E-2 | D7: F#2 A2 c2 A2 | Gm: G6 r2
"""
RUNNERS = """
B-: B-2 F2 D2 F2 | F7: A3 G F2 c2 | B-: d2 B- c d2 F2 | E-: G4 E-2 r2 |
Cm: C2 E-2 G2 c2 | B-: B-3 A F2 D2 | F7: C2 A2 G2 F2 | B-: B-6 F2
"""
WATCH = """
Gm: D2 G2 B-3 A | Cm: G2 E-2 C4 | D7: A2 c2 F#3 A | Gm: G4 D4 |
E-: G2 B-2 e-2 d2 | Cm: c2 G2 E-2 G2 | D7: A3 G F#2 E2 | D7: D6 r2
"""
ECLAIREURS = join(SCOUTS, WATCH, SCOUTS, RUNNERS, WATCH, RUNNERS, SCOUTS,
    "Cm: c3 B- G2 E-2 | Gm: D2 G2 B-2 G2 | D7: A4 F#4 | Gm: G8")


# 5. La charge des hussards. A gallop in E minor. A four-bar unison
# figure in the basses leads into a reprise in the upper winds.
CHARGE = """
Em: E4 B2 e4 B2 | Em: G2 F#2 E2 B4 G2 | D: F#4 A2 d2 c2 A2 | G: B6 G4 r2 |
Am: A4 c2 e4 d2 | Em: B2 G2 E2 G4 B2 | B7: F#2 B2 A2 F#2 D#2 B,2 | Em: E6 r2 B,2 D#2
"""
CANTER = """
G: G4 B2 d4 B2 | D7: A2 B2 c2 A4 F#2 | Em: B4 e2 G2 B2 e2 | Bm: d6 B6 |
C: c4 G2 e2 c2 G2 | G: d4 B2 G4 B2 | Am D7: A2 c2 e2 d2 c2 A2 | G: B8 r4
"""
RIDGE = """
Em: E2 F#2 G2 B4 G2 | C: c6 G4 E2 | Am: A2 G2 F#2 E4 C2 | B7: D#6 B,6 |
Em: E4 B2 G4 E2 | Am: A4 E2 c4 A2 | B7: B2 A2 F#2 D#4 F#2 | B7: B6 r2 B,2 D#2
"""
HUSSARDS = join(
    "Em: E4 r2 E2 F#2 G2 | D: A4 r2 A2 G2 F#2 | C: E4 r2 E2 F#2 G2 | B7: F#6 D#4 B,2",
    CHARGE, RIDGE, CHARGE, CANTER, RIDGE, CANTER, CHARGE,
    "C: e4 c2 G4 E2 | Am: c4 A2 E4 A2 | B7: B2 A2 F#2 D#4 B,2 | Em: E10 r2",
)

# 6. La redoute. A longer 4/4 movement. Cornets take the dotted
# phrase, violins answer in thirds and the middle section opens into F.
WORKS = """
Dm: D3 A, D4 F4 A3 G | Dm: F4 D6 A,2 D4 | C: E3 G E2 C2 G4 c4 | A7: A8 E4 r2 A2 |
B-: B-4 F3 D B-4 d4 | Gm: c2 B-2 A2 G2 D4 G4 | Dm A7: A2 F2 D4 E3 F E2 C#2 | Dm: D12 r2 A,2
"""
GUNS = """
Dm: F6 G2 A4 F4 | Am: E4 A4 c4 A4 | B-: B-6 d2 c4 B-4 | F: A8 F4 r4 |
Gm: G3 A B-2 G2 D4 G4 | Dm: F3 G A4 d6 c2 | Gm: B-4 D4 G4 B-4 | A7: A4 E4 C#4 A,4
"""
BREACH = """
F: F4 A4 c6 A2 | C7: G4 r2 C2 E2 F2 G4 | Dm: A4 D2 F2 A4 d4 | C: c8 G8 |
B-: B-3 A G2 F2 D4 F2 G2 | F: A2 G2 F2 E2 F4 A4 | Gm C7: B-4 G4 E2 G2 c4 | F: A8 F4 r4
"""
REDOUTE = join(WORKS, GUNS, BREACH, GUNS, WORKS,
    "Gm: D4 B-4 G4 D4 | Dm: F4 A4 d6 c2 | A7: A2 E2 A4 C#4 E4 | Dm: D16")

# 7. La nuit des cendres. Slow dotted sarabande. A descending ground
# passes between the cello and bassoon under widely spaced wind entries.
CINDERS = """
Cm: r2 G2 E-6 D2 | Gm: B-,4 D8 | A-: C4 E-6 C2 | G7: D8 r2 G,2 |
Cm: C6 D2 E-4 | Fm: F4 A-4 G2 F2 | G7: D6 E-2 B,4 | Cm: C8 r4
"""
FROST = """
E-: G6 F2 E-4 | B-: D2 F2 B-6 F2 | Cm: E-4 G4 c4 | Gm: B-8 r4 |
A-: A-6 E-2 C4 | Fm: F4 C4 A-,4 | G7: B,4 D6 F2 | G7: G8 r4
"""
CENDRES = join(
    "Cm: C8 r4 | Gm: B-,8 r4 | A-: A-,8 r4 | G7: G,12", CINDERS, FROST,
    "Cm: G6 E-2 G4 | Fm: A-6 G2 F4 | B-: D4 F4 B-4 | E-: G6 F2 E-4 |"
    "A-: C8 A-4 | Fm: F8 C4 | G7: B,4 G,4 D4 | G7: F6 D2 B,4",
    CINDERS,
)

# 8. La lettre. A broad, unhurried walk home in G. The opening is
# restated with a new violin counterline after the E minor passage.
LETTER = """
G: B4 A2 G2 D4 G4 | D: F#6 E2 D4 r2 D2 | Em: E4 B4 G6 F#2 | C: E8 C4 r2 E2 |
Am: A6 G2 E4 A4 | G: B4 d4 G4 B4 | C D7: c2 B2 A4 F#6 A2 | G: G12 r4
"""
HOME = """
Em: G6 F#2 E4 B,4 | C: C4 E2 G2 c4 B2 A2 | G: B8 G4 D4 | D7: F#4 A4 c8 |
Em: B4 G2 F#2 E6 D2 | Am: C4 E4 A4 c4 | G: B6 A2 G4 B4 | D7: A8 F#4 D4
"""
LETTRE = join(LETTER, HOME, LETTER,
    "C: E4 G4 c6 B2 | G: G6 D2 B,4 G,4 | Am D7: C4 E4 D6 F#2 | G: G16")

# The initial number is the first bar of each new texture.
BOOK_FOUR = {
    "peupliers": (PEUPLIERS, 86, 12, [(0,"air"),(4,"reed"),(12,"lilt"),(20,"cello"),(28,"garden"),(36,"air")]),
    "cantine": (CANTINE, 92, 12, [(0,"pluck"),(2,"fiddle"),(10,"pipe"),(18,"round"),(26,"pluck"),(34,"pipe"),(42,"round")]),
    "appel": (APPEL, 96, 16, [(0,"bugle"),(8,"answer"),(16,"inner"),(24,"muster"),(32,"bugle")]),
    "eclaireurs": (ECLAIREURS, 109, 8, [(0,"step"),(8,"reed"),(16,"quick"),(24,"pipe"),(32,"hush"),(40,"step"),(48,"quick")]),
    "hussards": (HUSSARDS, 119, 12, [(0,"hooves"),(4,"gallop"),(12,"chase"),(20,"ride"),(28,"song"),(36,"hooves"),(44,"chase"),(52,"ride")]),
    "redoute": (REDOUTE, 122, 16, [(0,"battery"),(8,"steel"),(16,"chorale"),(24,"steps"),(32,"charge")]),
    "cendres": (CENDRES, 69, 12, [(0,"tread"),(4,"hollow"),(12,"snow"),(20,"ashes"),(28,"cold")]),
    "lettre": (LETTRE, 78, 16, [(0,"letter"),(8,"march"),(16,"return"),(24,"letter")]),
}
TRIPLE = ("peupliers", "cendres")

def perform(slug, note, changes, theme, style, last, i, beats, ticks):
    """Set the written parts. Times are in beats, independent of metre."""
    section = {
        "air": "fl", "reed": "cl", "lilt": "vn", "cello": "vc", "garden": "fl",
        "pluck": "cl", "fiddle": "sp", "pipe": "fl", "round": "vn",
        "bugle": "hn", "answer": "bs" if i % 4 < 2 else "cl", "inner": "vn", "muster": "tp",
        "step": "cl", "quick": "fl", "hush": "bs",
        "hooves": "vc", "gallop": "tp", "chase": "sp", "ride": "tp", "song": "cl",
        "battery": "tp", "steel": "vn", "chorale": "hn", "steps": "cl", "charge": "tp",
        "tread": "vc", "hollow": "cl", "snow": "fl", "ashes": "vn", "cold": "bs",
        "letter": "cl" if i < 24 else "vc", "march": "vc", "return": "fl",
    }
    voice = section[style]
    short = slug in ("eclaireurs", "cantine", "hussards")
    strong = style in ("ride", "muster", "charge", "quick", "round")
    at_end = last or (slug == "hussards" and i == 59)
    pulse = beats / ticks
    span = beats / len(changes)

    def near(n, centre):
        return n + 12 * round((centre - n) / 12)

    def answer(harmony, below):
        # Contrary motion to the closest available inner chord tone.
        return max(k - (k - below + 14) // 12 * 12 for k in harmony[1:])

    def drum(at, level, hard=False):
        name = ("snare3_f_1" if (i + round(at*4)) % 2 else "snare3_f_2") if hard else "snare3_mp_1"
        note(name, 0, at, .4, level)

    def bass(at, volume):
        note("BDrumNewhit_v6_rr1_Sum", 0, at, 1.8, volume)

    def roll(end, peak):
        for j in range(8):
            note("snare3_f_2" if j % 2 else "snare3_f_1", 0, end - 1 + j/8, .22, peak * (.34+.089*j))

    for step, n, pitch in theme:
        at = step * pulse
        length = n * pulse
        vol = (1.02 if step == 0 else .94 if not at % 1 else .83) * (1.09 if strong else 1)
        sustain = length * (.79 if short and n <= 2 else .92 if short else .98)
        octave = -12 if voice in ("bs","vc","hn") else 12 if voice == "fl" or style in ("lilt","steel","inner") else 0
        part = "sp" if voice == "vn" and length < .56 else voice
        note(part, pitch + octave, at, sustain, vol * (.8 if part in ("fl","tp") else .91))
        harmony = changes[int(at / span)]
        inner = answer(harmony, pitch)
        if style in ("ride","charge","muster","quick"):
            note("vn" if length >= .7 else "sp", pitch, at, sustain*.91, .46*vol)
            note("hn", pitch-12, at, sustain*.91, .47*vol)
        if style in ("round","garden","lilt","return","steel","chase"):
            note("cl", pitch if octave == 12 else inner, at, sustain, .52*vol)
        if style in ("round","chase","ride","charge","muster") and i % 8 >= 4:
            note("fl", pitch+12, at, sustain*.97, .4*vol)
        if style in ("answer","bugle","battery","chorale") and i % 4 >= 2:
            note("cl" if voice != "cl" else "vn", inner + (12 if octave == -12 else 0), at, sustain, .38*vol)
        if style == "return":
            note("vn", inner, at, sustain, .42*vol)
        if style == "ashes" and n >= 4:
            note("cl", pitch, at+.12, sustain*.92, .34)

    for j, harmony in enumerate(changes):
        offset = j * span
        low, root, third, fifth = harmony[:4]
        colour = near(harmony[-1], 63)
        middle, top = near(third,58), near(root,67)
        if last:
            for inst,pitch,vol in (("vc", low, .67), ("hn", middle, .36), ("vn", top, .31), ("cl", colour, .26)):
                note(inst, pitch, offset, span * (.93 if not short else .77), vol)
            if slug in ("redoute","hussards","appel"):
                note("tb", low, 0, span*.74, .53)
                bass(0,.72)
                note("cymbal-crash1_pp_rr1",0,0,3,.36)
            continue

        if slug == "peupliers":
            note("pizz", low, offset, .83, .7)
            if style in ("air","cello"):
                note("vn", near(third,68), offset, span*.96, .21)
            for k in range(1, int(span*2)):
                pitch = [low, fifth, third+12, fifth, root+12, third][k]
                note("pizz", near(pitch, 55 if k % 2 else 62), offset+k/2, .42, .33 if k % 2 else .49)
            if i % 4 in (1,2) and span == 3 and style != "air":
                note("bs", middle, 1, 1.65, .29)
                note("fl" if voice!="fl" else "vn", near(fifth,76), 2, .85, .23)
        elif slug == "cantine":
            note("pizz", low if i%2==0 or j else fifth-12, offset, .57, .81)
            if span==2:
                note("bs", fifth-12, offset+1, .47, .56)
                if style in ("round","fiddle"):
                    note("sp", near(root,67), offset+1.66, .21, .34)
            for k in range(int(span)):
                note("sp", near(third,66), offset+k+2/3, .27, .51)
                note("pizz", near(fifth,58), offset+k+1/3, .4, .37)
            if style=="round" and not j:
                drum(0,.19)
                drum(1,.14)
        elif slug == "appel":
            note("vc", low, offset, min(1.8,span*.95), .67)
            if span>2:
                note("vc", fifth-12, offset+2, 1.64, .57)
                if style=="answer":
                    note("pizz", root, offset+3, .83, .53)
            note("vn", near(third,66), offset, span*.97, .27)
            if style in ("inner","muster"):
                note("hn", near(fifth,58), offset+.94, span-1, .39)
            if style=="muster" and not j:
                bass(0,.55)
                drum(0,.35,True)
                drum(1.5,.29)
                drum(2,.4)
                if i%4==3:
                    roll(4,.41)
        elif slug=="eclaireurs":
            note("pizz",low,0,.82,.72)
            note("pizz",fifth-12,1,.6,.54)
            for pos in (.5,1.5):
                note("sp", near(third,65),pos,.29,.42)
            if style in ("step","quick"):
                drum(0,.43,True)
                drum(.75,.18)
                drum(1,.34)
                drum(1.5,.21)
                if i%8==6:
                    roll(2,.4)
            elif style=="hush":
                note("hn",near(root,54),0,1.85,.24)
        elif slug == "hussards":
            # Three attacks against a two-beat canter. Leave the trio
            # open for the clarinet and answer on the last eighth.
            for k in range(int(span)):
                pos = offset+k
                tone = low if k==0 else fifth-12
                note("vc",tone,pos,.46,.81)
                note("sp",near(third,65),pos+1/3,.21,.31)
                note("sp",near(fifth,65),pos+2/3,.23,.52)
            if style in ("gallop","ride","hooves"):
                note("tb",low,offset,span*.74,.45)
                if not j:
                    bass(0,.67)
                    drum(0,.46,True)
                    drum(2/3,.24)
                    drum(1,.38,True)
                    if i%4==3:
                        roll(2,.5)
                    else:
                        drum(5/3,.28)
            if style in ("chase","ride","song"):
                note("hn",middle,offset,span*.84,.44)
        elif slug == "redoute":
            for k in range(int(span)):
                pos=offset+k
                note("vc",low if k%2==0 else fifth-12,pos,.73,.72 if not k%2 else .5)
                if style!="chorale":
                    note("sp",near(third if k%2==0 else root,65),pos+.5,.36,.54)
            if style=="chorale":
                note("vn",near(third,70),offset,span*.98,.36)
                note("cl",near(fifth,61),offset,span*.96,.46)
            else:
                note("tb" if style=="charge" else "hn",root,offset,span*.87,.47)
            if style in ("battery","steps","charge") and not j:
                bass(0,.66)
                for t in (0,.75,1,1.5,2,2.75,3):
                    drum(t,.48 if t in (0,2) else .29,not t%1)
                if i%4==3:
                    roll(4,.51)
                if i in (0,24,32,40):
                    note("cymbal-crash1_mf_rr1",0,0,3,.29)
        elif slug == "cendres":
            if i<4:
                note("hn", near(fifth,54), 1.05, 1.84, .23)
                continue
            note("vc",low,offset,span*.99,.73)
            note("pizz",root,offset+1,.73,.51)
            if i%2 or style=="ashes":
                note("hn",middle,offset+.93,span-.96,.28)
            if style in ("snow","ashes"):
                note("vn",near(harmony[-1],72),offset,span*.98,.27)
                note("vc",fifth-12,offset+2,.74,.47)
            if i in (4,12,18,20,28):
                bass(0,.34)
        elif slug == "lettre":
            note("vc" if voice!="vc" else "bs",low,offset,span*.96,.65)
            note("hn",middle,offset,span*.88,.28)
            for k in range(int(span)):
                pitch=near([root,fifth,third,fifth][k],57)
                note("pizz",pitch,offset+k+.45,.54,.43)
            if style in ("return","march"):
                note("vn",near(fifth,69),offset,span*.88,.27)
                if i%2:
                    note("cl",top,offset+2,1.58,.24)
    if at_end and slug=="hussards" and not last:
        note("cymbal-crash1_pp_rr1",0,0,3,.38)
