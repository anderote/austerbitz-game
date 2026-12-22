"""Five original movements for the 1812 campaign.

A rising fifth and a falling third travel from the river dance through
the column calls to the final slow movement. See pieces.py for notation.
"""

from book_four import join

# Au bord du Dniepr. Three beats, a pizzicato dance for two winds.
BANK = """
D: D2 A2 F#4 E2 D2 | G: G4 B4 A2 G2 | D: F#3 E D2 E2 F#2 A2 | A7: E8 r2 A,2 |
Bm: D2 F#2 B3 A G2 F#2 | G: G2 A2 B2 d2 c#2 B2 | Em A7: A4 G2 F#2 E2 C#2 | D: D8 r2 A,2
"""
BANK_HIGH = """
D: A4 d3 c# B2 A2 | G: B3 A G2 F#2 E2 D2 | Em: E2 B2 G4 F#2 E2 | A7: C#6 E2 A2 G2 |
D: F#2 d2 c#2 A2 B2 c#2 | G: d4 B2 A2 G2 F#2 | Em A7: G3 F# E2 C#2 E2 A,2 | D: D6 F#2 A4
"""
FORD = """
Bm: B4 F#4 r2 B,2 | F#7: C#2 A#2 F#2 E2 C#2 A#,2 | Bm: B,2 D2 F#4 E2 D2 | A: E8 r4 |
G: D4 B2 A2 G2 F#2 | Bm: F#6 D2 B,2 D2 | E7: E2 G#2 B2 A2 G#2 B2 | A7: A4 E4 r2 A,2
"""
DOCK = """
G: B3 A G2 F#2 G2 D2 | D: F#2 A2 d4 r4 | Em A7: B4 G2 E4 C#2 | D: D9 r3
"""

# La route de Smolensk. A low horn finds its answer at the far end
# of the column. The drums enter after the distance has closed.
CALL = """
Em: E4 r2 B2 G6 r2 | D: F#4 A3 F# D4 r4 | C: E4 B2 A2 G3 E D2 C2 | B7: B,8 r4 B,4
"""
ROAD = """
Em: E3 F# G2 B2 e4 B2 G2 | Bm: F#6 D2 B,4 D2 F#2 | C: E4 G3 A B2 G2 E2 D2 | G: B,6 D2 G4 r2 D2 |
Am: C2 E2 A4 c3 B A2 G2 | Em: G3 F# E4 B4 G2 E2 | F#7: F#3 G A#2 C#2 F#4 A#4 | B7: B8 r4 B,4
"""
POST = """
G: B4 d4 G3 A B2 d2 | D7: c6 A2 F#4 D2 F#2 | Em: G2 B2 e4 d2 B2 G2 E2 | Am: c8 A4 r2 E2 |
C: G4 c2 B2 c3 B A2 G2 | D: A4 d2 c2 B2 A2 F#2 D2 | C B7: E4 G4 F#3 E D#2 F#2 | Em: E8 r4 B,4
"""
HILL = """
Am: A6 E2 C4 E2 A2 | G: B4 d3 B G4 B4 | D7: A4 c4 A3 G F#2 D2 | Em: G6 F#2 E8 |
C: E2 G2 c4 e3 d c2 B2 | Am: A4 E2 A2 c4 A4 | B7: F#3 G F#2 D#2 B,4 D#4 | Em: E10 r6
"""

# Sous les clochers. Opposed calls in G minor. A held G under the
# second strain recalls the bell, with bassoons in contrary motion.
BELLS = """
Gm: G,6 D2 B-,8 | E-: G,8 r2 G,2 B-,2 D2 | Cm: C4 E-4 G6 F2 | D7: D8 r8
"""
STREETS = """
Gm: G3 A B-2 G2 D4 D2 E-2 | F: F2 A2 c4 A3 G F2 D2 | E-: E-3 G B-2 G2 E-2 D2 C2 B-,2 | D: A,4 F#,4 D6 r2 |
Gm: D3 G A2 B-2 d3 c B-2 A2 | Cm: G2 c2 E-2 G2 c4 B-2 G2 | D7: A4 F#3 D A,2 D2 F#2 A2 | Gm: G8 D4 r4
"""
ASH = """
B-: d6 c2 B-4 F4 | F: c4 A4 F8 | Gm: D4 G4 B-6 A2 | D: F#4 D4 A,4 r4 |
Cm: E-6 D2 C2 E-2 G2 B-2 | Gm: d4 B-4 G6 D2 | A7: C#2 E2 A4 c#6 B-2 | D7: A4 F#4 D4 r4
"""
GATE = """
Gm: G2 d2 B-3 G D2 G2 B-2 d2 | Cm: e-3 d c2 G2 E-4 C4 | F: A3 B- c4 d2 c2 A2 F2 | B-: B-4 F2 D2 B-,8 |
E-: G2 B-2 e-4 d3 c B-2 G2 | Cm: c4 G2 E-2 C2 E-2 G2 c2 | D7: A3 G F#2 A2 d4 F#4 | Gm: G10 r6
"""

# Les chasseurs de Medyn. Two beats in six-eight. Hooves break
# apart into little groups, then meet again at the double bar.
RIDE = """
Am: A,2 E C2 A, E2 A c2 B | E: G#2 E B,2 E G#3 r2 E |
Am: A2 B c2 A E2 C A,2 C | G: B,2 D G2 A B3 G3 |
F: A2 F C2 F A2 c f2 e | Dm: d2 A F2 D A3 r2 F |
E7: E2 G# B2 d c2 B A2 G# | Am: A4 E2 A,3 r3
"""
SCOUT = """
C: G2 E C2 E G2 c e2 d | G: d3 B2 G D2 B, D2 G |
Am: A2 B c2 A E2 C A,2 E | Em: G2 F# E2 B, G,3 B,3 |
Dm: D2 F A2 d f3 e2 d | C: e2 c G2 E C4 E2 |
B7: F#2 A B2 F# D#2 B, F#2 A | E7: G#3 B3 E3 r2 E
"""
COVER = """
Am: E6 A3 B3 | F: c4 A2 F3 r3 | Dm: A4 F2 D2 E F2 A | E: B6 G#3 E3 |
C: c3 G3 E3 D3 | G: D2 G B2 d g3 d3 | Dm E7: f2 e d2 c B2 A G#2 E | Am: A6 r6
"""
HUNT = """
Am: A2 E C2 E A2 B c2 d | G: B2 G D2 G B2 c d2 e |
F: c2 A F2 A c2 d e2 f | E: e3 B3 G#3 E3 |
Dm: d2 A F2 A d2 e f2 d | Am: e2 c A2 E C3 r2 E |
E7: G#2 B d2 B G#2 E B,2 E | Am: A7 r5
"""

# Les ponts de la Bérézina. The same call in augmentation with the
# lower strings in three, an ascending counterline, then only the winds.
WATER = """
Bm: B,4 F#4 D4 | G: B,6 D2 G4 | Em: E4 G4 B4 | F#7: A#8 r4
"""
LAMPS = """
Bm: B6 A2 F#4 | D: A4 F#4 D4 | G: B,2 D2 G4 A2 B2 | D: F#8 r2 D2 |
Em: E6 F#2 G4 | Bm: D4 B,4 D2 E2 | C#7: G#6 E#2 C#4 | F#7: F#8 r4
"""
ICE = """
G: G4 B4 d4 | A: c#6 B2 A4 | D: F#2 A2 d4 e2 d2 | Bm: B8 r4 |
Em: G6 F#2 E2 D2 | D: A4 F#2 E2 D4 | Em F#7: E4 G2 F#4 A#2 | Bm: B8 F#4
"""
SHORE = """
Em: E4 B4 G4 | G: D6 B,2 D4 | D: F#4 A2 F#2 D4 | A: E8 r4 |
G: B,2 D2 G6 F#2 | Bm: D4 B,4 F#4 | F#7: E4 C#4 A#,4 | Bm: B,10 r2
"""

BOOK_FIVE = {
    "dniepr": (join(BANK, BANK_HIGH, FORD, BANK, BANK_HIGH, DOCK), 96, 12,
               [(0, "reed"), (8, "dance"), (16, "ford"), (24, "air"), (32, "duet"), (40, "reed")]),
    "route": (join(CALL, ROAD, POST, CALL, ROAD, HILL), 102, 16,
              [(0, "far"), (4, "road"), (12, "post"), (20, "answer"), (24, "muster"), (32, "summit")]),
    "clochers": (join(BELLS, STREETS, ASH, STREETS, BELLS, GATE), 112, 16,
                 [(0, "bell"), (4, "street"), (12, "ash"), (20, "alarm"), (28, "bell"), (32, "gate")]),
    "medyn": (join(RIDE, SCOUT, RIDE, COVER, HUNT, SCOUT, HUNT, RIDE), 123, 12,
              [(0, "rider"), (8, "scouts"), (16, "spur"), (24, "covert"),
               (32, "hunt"), (40, "echo"), (48, "spur"), (56, "hunt")]),
    "ponts": (join(WATER, LAMPS, ICE, WATER, LAMPS, SHORE), 74, 12,
              [(0, "water"), (4, "lamps"), (12, "ice"), (20, "cold"), (24, "crossing"), (32, "shore")]),
}


TRIPLE_FIVE = ("dniepr", "ponts")

LEADS = {
    "reed":"cl", "dance":"vn", "ford":"vc", "air":"fl", "duet":"cl",
    "far":"hn", "road":"cl", "post":"vn", "answer":"bs", "muster":"tp", "summit":"hn",
    "bell":"vc", "street":"sp", "ash":"cl", "alarm":"hn", "gate":"tp",
    "rider":"sp", "scouts":"cl", "spur":"tp", "covert":"cl", "hunt":"vn", "echo":"fl",
    "water":"bs", "lamps":"vc", "ice":"cl", "cold":"hn", "crossing":"vn", "shore":"cl",
}


def near(n, centre):
    return n + 12 * round((centre-n) / 12)


def play_1812(slug, note, changes, theme, style, last, i, beats, ticks):
    lead = LEADS[style]
    loud = style in ("muster", "summit", "alarm", "gate", "hunt", "spur")
    quiet = style in ("water", "cold", "far", "bell", "shore")
    pulse = beats / ticks
    span = beats / len(changes)
    # Give the line to a different desk halfway through each exchange.
    if style == "answer" and i%4 >= 2:
        lead = "cl"
    if style == "post" and i%4 >= 2:
        lead = "fl"
    if style == "shore" and i>=36:
        lead = "bs"
    if style == "hunt" and i>=56:
        lead = "tp"
    shift = -12 if lead in ("vc","hn","bs") else 12 if lead == "fl" else 0

    def snare(at, volume, hard=False):
        shade = "f_1" if hard and int(8*at+i)%2 else "f_2" if hard else "mp_1" if volume>.26 else "p_2"
        note("snare3_"+shade, 0, at, .35, volume)

    def roll(end, peak):
        for k in range(6):
            snare(end - .75 + k*.125, (.37+.12*k)*peak, k>3)

    def bass(at, volume):
        note("BDrumNewhit_v6_rr1_Sum", 0, at, 2.2, volume)

    def melody():
        for t, duration, n in theme:
            at, sustain = t*pulse, duration*pulse
            short = sustain < .53
            if lead == "sp" and not short:
                desk = "vn"
            elif lead == "vn" and short:
                desk = "sp"
            else:
                desk = lead
            strength = (.84 if at%1 else .95) * (1.12 if t==0 else 1)
            if desk in ("tp","fl"):
                strength *= .81
            if desk == "sp":
                strength *= 1.11
            if style == "shore" and i>=38:
                strength *= .76
            release = sustain * (.81 if short and slug in ("medyn","route") else .962)
            note(desk,n+shift,at,release,strength)
            chord = changes[int(at/span)]
            lower = max(x - ((x-n+14)//12)*12 for x in chord[1:])
            if loud:
                note("sp" if short else "vn", n if lead!="vn" else lower, at, release*.95, .46*strength)
                if i%8>=4:
                    note("fl", n+12, at, release, .32*strength)
                if lead!="hn" and (not at%1 or not short):
                    note("hn", n-12, at, release*.89, .47*strength)
            if style in ("duet","ice","dance","air","crossing"):
                second = "cl" if lead=="fl" else "vn" if lead=="cl" else "cl"
                note(second, lower+12 if style=="duet" else lower, at, release*.94, .51*strength)
            if style=="bell" and sustain>1.1:
                note("hn", n, at+.05, sustain*.8, .32)
            if style=="ash" and t==0:
                note("fl", n+12, at+.12, min(2,sustain*.85), .24)
    melody()

    for j, harmony in enumerate(changes):
        low, root, third, fifth = harmony[:4]
        start = j*span
        if last:
            note("vc", low, start, span*.93, .67)
            note("hn", root, start, span*.91, .36)
            note("bs", near(third,53), start, span*.87, .32)
            if loud:
                note("tb", low, start, span*.8, .4)
                note("cl", near(fifth,65), start, span*.72, .36)
                bass(start,.55)
                note("cymbal-crash1_pp_rr1", 0, start, 3, .31)
            continue

        if slug=="dniepr":
            note("pizz", low, start, .86, .92)
            for k in range(1,3):
                if k>=span:
                    break
                note("pizz",near(third if k==1 else fifth,55),start+k,.64,.59)
                note("sp",near(fifth if k==1 else third,69),start+k,.32,.36)
            if style=="ford" or i%4==2:
                note("bs",near(root,47),start,span*.88,.36)
            if style in ("duet","dance","air"):
                note("hn",near(third,55),start,span*.9,.29)
                if i%4==3:
                    for k,n in enumerate((root,third,fifth,third)):
                        note("sp",near(n,66),start+span-1+k*.25,.22,.3+k*.045)
            if i==39:
                note("cymbal-crash1_pp_rr1",0,2,2,.14)

        elif slug=="route":
            if i<2:
                if i==1:
                    note("bs",near(fifth,50),2.2,1.53,.35)
                continue
            note("vc",low,start,span*.91 if quiet else .85,.67)
            if quiet or style=="answer":
                note("pizz",near(fifth,48),start+2,.78,.62)
                if i%4==3:
                    note("hn",near(third,57),2,1.77,.39)
                    roll(4,.31)
                continue
            for k in range(int(span)):
                note("pizz",near(root if k%2==0 else fifth,44),start+k,.61,.74)
                note("sp",near(fifth if not k%2 else third,64),start+k+.5,.36,.39)
            if i%4==1 or loud:
                note("hn" if lead!="hn" else "tb",near(third,54),start,span*.93,.36)
            if not j:
                bass(0,.58 if loud else .39)
                for k in range(4):
                    snare(k,.46 if k%2==0 else .34,loud and not k%2)
                    if k==1 or (k==2 and loud):
                        snare(k+.5,.22)
                        snare(k+.75,.18)
                if i%4==3:
                    roll(4,.56)

        elif slug=="clochers":
            if style=="bell":
                bass(0,.56)
                note("pizz",43,0,1.9,.85)
                note("tb",43,0,2,.36)
                note("vn",74,0,3.7,.21)
                if i%4==3:
                    roll(4,.63)
                continue
            if style=="ash":
                note("vc",low,start,span*.97,.72)
                note("hn",near(third,55),start,span*.94,.31)
                note("vn",67,start,span*.93,.26)
                if i%2:
                    bass(0,.31)
                continue
            for k in range(4):
                note("vc",low if not k%2 else near(fifth,45),k,.7,.73)
                note("sp",near(root,62),k+.5,.35,.56)
                if k in (0,2):
                    note("bs",near(third,54),k,1.28,.4)
            if loud:
                note("tb",low,0,2.6,.46)
                note("vn",near(harmony[-1],69),0,3.5,.3)
            for k in (0,.75,1,1.5,2,3):
                snare(k,.33 if k%1 else .57,loud and not k%1)
            if i%4==3:
                roll(4,.65)
            bass(0,.68)
            if style=="gate" or i%4==3:
                bass(2.5,.47)
            if i in (4,20,32):
                note("cymbal-crash1_mf_rr1",0,0,3,.22)

        elif slug=="medyn":
            if style=="covert":
                note("hn",near(third,55),start,span*.94,.48)
                note("vc",low,start,span*.97,.66)
                if i==31:
                    roll(2,.51)
                continue
            for k in range(round(span)):
                at=start+k
                note("pizz",low if not k else near(fifth,45),at,.56,.91)
                note("sp",near(third,62),at+2/3,.27,.5)
                if loud:
                    note("sp",near(fifth,70),at+1/3,.27,.42)
                if i%4!=1:
                    snare(at,.46 if loud else .29,loud and not k)
                    snare(at+2/3,.24)
            if style=="scouts":
                note("bs",near(third,54),start,span*.94,.4)
            if loud:
                note("vc",low,start,span*.83,.62)
                if i%8==7:
                    note("cymbal-crash1_pp_rr1",0,1,1.8,.19)
                bass(0,.58)

        elif slug=="ponts":
            # Sparse bass in the outer sections. The steps go silent at
            # the last post and the phrase ends over a single sustained D.
            note("vc" if lead!="vc" else "bs",low,start,span*.99,.68)
            if style=="shore" and i>=36:
                note("vn",62,start,span*.97,.24)
                continue
            if not quiet and span==3:
                note("pizz",root,start,.79,.61)
                note("pizz",near(fifth,52),start+1.5,.69,.42)
            if i%4==3 or style=="cold":
                bass(0,.31)
            if style in ("ice","lamps","crossing","shore"):
                note("hn",near(third,54),start+.04,span*.91,.34)
                if style=="crossing":
                    note("bs",near(fifth,48),start,span*.93,.41)
                    if not j:
                        for k in (0,1,1.5,2):
                            snare(k,.22 if k in (0,2) else .13)
            if style in ("water","ice","cold") and not j:
                note("vn",66 if i%4<2 else 69,0,2.89,.25)

