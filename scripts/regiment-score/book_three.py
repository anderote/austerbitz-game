"""Five old mélodies and an original march for the field orchestra.

Only the tunes are historical. The variations, instrumental lines and
rhythms are for Austerbitz. Sources and attributions are in README.md.
The bar parser reads B- as B flat, lowercase as the higher octave.
"""


def join(*phrases):
    return "|".join(p.strip() for p in phrases)


# Veillons au salut de l'Empire, 6/8. A hush in the middle for the calls,
# an ascending brass answer, then a second, fuller statement of the chorus.
VEILLONS_VERSE = """
A: E2 c#2 A2 G#2 F#2 G#2 | A: A2 c#2 A2 E4 E2 |
D Bm: F#2 E2 D2 d2 c#2 B2 | E7: A6 G#4 E2 |
A E: E2 c#2 A2 G#2 F#2 G#2 | A E: A2 c#2 A2 E4 B2 |
E B7: B2 A2 G#2 F#2 E2 D#2 | E: E8 E2 E2
"""
VEILLONS_CALL = """
E7: B8 G#2 E2 | A: c#8 A2 E2 | E7 A: d2 B2 G#2 A2 E2 C#2 | E: C#6 B,4 E2 |
E7: B8 G#2 E2 | A: c#8 A2 E2 | E7 A: d2 B2 G#2 A2 E2 C#2 | E A: B,2 r2 A2 B4 G#2
"""
VEILLONS_CHORUS = """
A E7: A4 A2 B4 c#2 | D Bm: d2 c#2 B2 F#4 F#2 |
Bm E7: d4 c#2 B2 A2 B2 | A E7: A4 A2 B4 G#2 |
A A7: A4 A2 B4 c#2 | D Bm: d2 c#2 B2 F#4 F#2 |
Bm E7: d4 c#2 B2 A2 B2 | A: A10 r2
"""
VEILLONS = join(
    "A: r6 E2 A2 c#2 | E7: B6 r4 E2",
    VEILLONS_VERSE, VEILLONS_CALL, VEILLONS_CHORUS,
    "F#m: c#6 A2 G#2 F#2 | Bm: d4 c#2 B4 A2 | E7: G#2 B2 e2 B2 A2 G#2 | A E7: A6 E4 E2",
    VEILLONS_VERSE, VEILLONS_CALL, VEILLONS_CHORUS, VEILLONS_CHORUS,
    "D E7: d4 c#2 B2 A2 G#2 | A: A12"
)

# Partant pour la Syrie. The appoggiaturas fall inside the beat. A horn
# trio answers the first verse rather than repeating the vocal line.
DUNOIS_A = """
D A7: A6 A2 B4 c#4 | D A7: d3 e d c# d3 e c#2 r2 A2 |
D: d4 A4 F#6 A2 | A7: E12 r2 F#2 |
D G: G6 G2 A4 B4 | A7 D: c#6 B2 A4 r2 A2 |
Bm E7: B6 F#2 F#4 G#2 A2 | A7: A12 r2 A2
"""
DUNOIS_B = """
A7 D: G4 A4 F#4 A4 | G A7: G6 F#2 E4 A4 |
Em D: G4 A4 F#4 A4 | A7: E8 r4 A3 G |
D: F#6 G2 A2 B2 c#2 d2 | A7: e6 c#2 A4 r2 A2 |
D A7: d6 d2 c#2 e d c# d2 e | D: d12 r4
"""
DUNOIS = join(
    "D: F#6 A2 d4 A4 | G D: B6 G2 F#6 A2 | Em: G4 F#2 G2 B4 e4 | A7: c#8 A4 r2 A2",
    DUNOIS_A, DUNOIS_B,
    "Bm: F#6 D2 B,4 F#4 | F#7: A#4 G#4 F#8 | Bm: B6 A2 F#4 D4 | A7: E8 r6 A2",
    DUNOIS_A, DUNOIS_B,
    "G A7: B6 d2 c#4 B4 | D: A4 F#4 D8"
)

# Cadet Rousselle, 6/8. Leave space for a short answer to each chuckle.
CADET_VERSE = """
G: G4 G2 G4 B2 | Em: G6 A2 A2 A2 | Am D7: A4 G2 F#4 E2 | D: D6 D2 E2 F#2 |
G: G4 G2 G4 B2 | Em: G6 A2 A2 A2 | Am D7: A4 G2 F#4 E2 | D: D6 A2 A2 A2 |
D7: A4 B2 c4 d2 | G: c4 B2 A2 A2 A2 | D7: A4 B2 c4 d2 | G: c4 B2 G2 r4
"""
CADET_REFRAIN = """
G A7: G2 r4 G2 F#2 E2 | D Em: D6 G2 G2 G2 |
Am D7: A4 A2 E4 F#2 | G: G6 G2 r4 |
G A7: G2 r4 G2 F#2 E2 | D Em: D6 G2 G2 G2 |
Am D7: A4 A2 E4 F#2 | G: G10 r2
"""
CADET = join(
    "G: d2 B2 G2 d2 B2 G2 | D7: A4 r2 D2 E2 F#2",
    CADET_VERSE, CADET_REFRAIN,
    "Em: E2 G2 B2 e4 B2 | C: c2 e2 c2 G6 | Am: A4 c2 e4 c2 | D7: d4 A2 D2 E2 F#2",
    CADET_VERSE, CADET_REFRAIN, CADET_REFRAIN,
    "C G: e2 d2 c2 B4 G2 | D7 G: A2 F#2 D2 G6"
)

# A quick waltz in camp, with a shadow of the tune in the minor.
MAL_A = """
D: F#8 F#4 | D: F#8 E4 | G: G12 | D: F#4 G4 F#4 |
A7: E4 E4 E4 | A7: E4 D4 E4 | D: F#12 | A7: D4 r4 E4 |
D: F#8 F#4 | D: F#8 E4 | G: G12 | D: B8 B4 |
A7: A8 A4 | A7: G8 E4 | D: D12 | A7: D4 r4 F#4
"""
MAL_B = """
D: A8 A4 | G: B8 B4 | D: A12 | A: A4 r4 F#4 |
D: A8 A4 | G: B8 B4 | D: A12 | A7: A4 r4 D4 |
D: F#8 F#4 | D: F#8 E4 | G: G12 | D: B8 B4 |
A7: A8 A4 | A7: G8 E4 | D: D12 | D: D4 r8
"""
MALBROUGH = join(
    "D: A4 D4 F#4 | A7: E8 D4", MAL_A, MAL_B,
    "Dm: F8 F4 | Dm: F8 E4 | Gm: G12 | Dm: F4 G4 F4 | A: E8 D4 | A7: C#8 E4 | Dm: D8 F4 | A7: E8 F#4",
    MAL_B
)

# Au clair de la lune. After the melody, let the clarinet and solo cello
# trade fragments in E minor before returning over a quiet G pedal.
LUNE_A = "G: G4 G4 G4 A4 | G D7: B8 A8 | G D: G4 B4 A4 A4 | G: G12 r4"
LUNE_B = "A: A4 A4 A4 A4 | A: E8 E8 | A7: A4 G4 F#4 E4 | D7: D16"
LUNE = join(
    "G: r8 D4 G4 | Em: B8 E8 | C: G4 E4 C4 E4 | D7: F#12 r4",
    LUNE_A,LUNE_A,LUNE_B,LUNE_A,
    "Em: B6 A2 G4 E4 | B7: F#6 E2 D#8 | Em: E4 G4 B4 d4 | Am: c8 B4 A4 | C: G8 E4 G4 | Am: A8 G4 E4 | D7: D2 E2 F#4 A4 c4 | D7: B8 A8",
    LUNE_A,
    "C: E4 G4 c8 | G D7: B4 A4 G4 F#4 | G: G16"
)

# Original pas redoublé. The leading four measures alternate the two
# halves of the band. A trio switches to the subdominant and quiet feet.
MARCH_A = """
B-: F3 D B-,2 D2 | F7: C3 D E-2 C2 | B-: D2 F2 B-2 B-2 | F7: A4 F2 r2 |
Gm: G2 G2 A2 B-2 | Cm: c2 G2 E-2 G2 | F7: A3 G F2 E-2 | B-: D4 B-,4 |
B-: F2 D F B-2 d2 | F7: c2 A F c2 A2 | Gm: B-2 d2 G2 B-2 | D7: A4 F#4 |
Gm: G3 A B-2 G2 | Cm: E-2 G2 c2 B-2 | F7: A2 G2 F2 A2 | B-: B-6 r2
"""
MARCH_B = """
E-: G3 B- e-2 d2 | B-: d4 B-4 | Cm: c2 G2 E-2 G2 | B-: F6 r2 |
A-: E-3 F G2 A-2 | E-: G2 F2 E-2 G2 | F7: A2 c2 B-2 A2 | B-: B-8 |
E-: G2 F2 G2 B-2 | Cm: c2 B-2 G2 E-2 | Fm: A-4 c4 | B-7: B-4 F4 |
Gm: G3 A B-2 G2 | Cm: E-2 G2 c2 B-2 | F7: A2 G2 F2 A2 | B-: B-6 r2
"""
TAMBOURS = join(
    "B-: r4 F F F2 | B-: D4 r4 | F7: r4 C C C2 | F7: A,2 C2 F4",
    MARCH_A, MARCH_A,MARCH_B,MARCH_A,
    "E-: G2 B-2 e-4 | F7: c3 A F2 A2 | B-: B-2 F2 D2 F2 | B-: B-4 r4"
)

# Source, pulse, subdivisions per measure, changes of colour.
BOOK_THREE = {
    "veillons": (VEILLONS, 92, 12, [
        (0,"call"),(2,"reeds"),(10,"answer"),(18,"brass"),(26,"trio"),
        (30,"strings"),(38,"call"),(46,"brass"),(54,"full")
    ]),
    "dunois": (DUNOIS, 104, 16, [
        (0,"call"),(4,"strings"),(12,"reeds"),(20,"trio"),(24,"brass"),(32,"full"),
    ]),
    "cadet": (CADET, 104, 12, [
        (0,"pipes"),(14,"reeds"),(22,"trio"),(26,"strings"),(38,"pipes"),(46,"full"),
    ]),
    "malbrough": (MALBROUGH, 131, 12, [
        (0,"reeds"),(10,"strings"),(18,"pipes"),(26,"reeds"),(34,"trio"),
        (42,"strings"),(50,"reeds")
    ]),
    "lune": (LUNE, 79, 16, [
        (0,"trio"),(4,"reeds"),(8,"flute"),(12,"strings"),(16,"reeds"),
        (20,"trio"),(28,"strings"),(32,"flute")
    ]),
    "tambours": (TAMBOURS, 116, 8, [
        (0,"call"),(4,"pipes"),(12,"reeds"),(20,"brass"),(36,"trio"),
        (44,"reeds"),(52,"full")
    ]),
}


def band(slug, note, changes, melody, style, last, i, beats, ticks):
    """Set distinct rhythms, voice leading and instrumentation for each dance."""
    quiet = slug == "lune"
    triple = slug == "malbrough"
    double = beats == 2
    forte = style in ("brass","full")
    answer = style in ("trio","answer")
    unit = beats / ticks
    # A soft lower octave is answered by a brighter one over the second half.
    leader = {"call":"hn", "reeds":"cl", "brass":"tp", "full":"tp", "flute":"fl",
              "pipes":"fl", "strings":"vn", "trio":"vc", "answer":"hn"}[style]
    if style == "call" and i%2:
        leader = "tp"
    if style == "answer" and i%2:
        leader = "cl"
    if style == "trio" and (i//2)%2:
        leader = "hn"
    low = leader in ("vc","hn")
    high = style == "pipes"
    for at, length, n in melody:
        pos = at * unit
        hold = length * unit
        accent = 1.08 if pos.is_integer() else .87
        length = hold*(.99 if quiet else .91 if hold>.7 else .81)
        note(leader,n+(-12 if low else 12 if high else 0), pos,length,
             (.84 if leader in ("fl","tp") else .96)*accent)
        if forte:
            note("vn",n,pos,length*.97,.49*accent)
            if style=="full":
                note("fl",n+12,pos,length*.96,.39*accent)
                note("hn",n-12,pos,length,.45*accent)
        if high and (i%4>=2 or slug=="tambours"):
            note("cl",n,pos,length*.87,.58*accent)
        if quiet and (i in (8,9,10,11,28,29,30,31)):
            note("vc",n-12,pos,length,.3*accent)

    for k, chord in enumerate(changes):
        span = beats / len(changes)
        offset = k * span
        bass,root,third,fifth = chord[:4]
        # Hold inner parts in a narrow register, even across a root change.
        def near(n,centre):
            return centre + (n-centre+6)%12-6
        inner = sorted([near(root,57),near(third,59),near(fifth,62)])
        if quiet:
            note("vc",bass,offset,span*.99,.43)
            note("vn",inner[2],offset+.03,span*.95,.21)
            for j in range(int(span*2)):
                pick=(root, fifth, third+12, fifth, root+12, third, fifth, third)[j]
                note("pizz",near(pick,56),offset+j/2,.72,.25 if j else .4)
            if i%4==3 and not last:
                note("fl",inner[-1]+12,offset+span*.55,span*.41,.32)
        elif triple:
            note("pizz",bass,offset,.8,.74)
            note("vc",bass,offset,1.12,.33)
            for j in (1,2):
                note("sp",inner[1],j,.48,.48 if j==1 else .38)
                note("cl" if leader=="fl" else "pizz",inner[2],j+.02,.43,.25)
            if i%4==3:
                for j,n in enumerate([inner[0],inner[1],inner[2]]):
                    note("bs",n-12,1.5+j*.5,.45,.41)
        elif slug=="cadet":
            note("pizz",bass,offset,.53,.79)
            note("bs",bass,offset,.66,.41)
            for j in range(int(span)):
                note("sp",inner[2],offset+j+2/3,.32,.45)
                note("pizz",inner[1],offset+j+2/3,.45,.52)
                if j: note("vc",near(fifth,46),offset+j,.5,.39)
            if i in (13,17,21,37,41,45,49,53):
                note("hn",root,1.4,.47,.49)
                note("bs",third,1.5,.29,.6)
        elif answer:
            note("vc",bass,offset,.9*span,.38)
            note("hn",inner[1],offset,.9*span,.23)
            note("vn",inner[2],offset,.92*span,.31)
            for j in range(int(span*2)):
                note("pizz",inner[(j+k+i)%3],offset+.5*j,.55,.24)
        else:
            for j in range(int(span)):
                t=offset+j
                pitch=bass if j%2==0 else near(fifth,47)
                note("bs",pitch,t,.7,.55)
                note("vc",pitch,t,.69,.57)
                if forte:
                    note("tb",pitch,t,.79,.42)
                if not last:
                    off=t+(2/3 if double and ticks==12 else .5)
                    note("sp",inner[1],off,.42,.52)
                    note("sp",inner[2],off,.46,.46)
                    note("hn",inner[0],off,.4,.25)
            if len(chord)==5:
                note("cl",near(chord[-1],60),offset,span*.9,.28)
        if last:
            for inst,pitch in zip(("vc","hn","vn"),(bass,inner[1],inner[2])):
                note(inst,pitch,offset,span*1.17,.31)

    if slug=="tambours" or (forte and not triple and not quiet):
        level=.82 if slug=="tambours" else .54
        if answer:level*=.36
        for j in range(beats):
            if j%2==0:
                note("BDrumNewhit_v6_rr1_Sum",0,j,1.26,level*.79)
            if not last or not j:
                note("snare3_f_1" if j%2==0 else "snare3_mp_1",0,j,.46,level)
            if last:continue
            if j==beats-1 and (i+1)%4==0:
                for k in range(1,8):
                    note("snare3_f_2" if k%2 else "snare3_p_2",0,j+k/8,.31,level*(.23+k*.054))
            else:
                note("snare3_p_2",0,j+(2/3 if ticks==12 else .5),.3,level*.45)
    if style=="full" and (last or i%8==0):
        note("cymbal-crash1_pp_rr1",0,0,3,.29)
