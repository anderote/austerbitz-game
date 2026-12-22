"""Instrumental variations on public-domain French melodies, arranged for
the game. Each bar is chord symbols, colon, then melody in sixteenths.
Middle C is C; lowercase is one octave above. '-' is flat, '#' is sharp.
The grave movement quotes the opening drum calls and wind motif of Gossec.
"""

from __future__ import annotations
import argparse
import re
from pathlib import Path
from book_five import BOOK_FIVE, TRIPLE_FIVE, play_1812
from book_four import BOOK_FOUR, TRIPLE, perform
from book_three import BOOK_THREE, band
from book_two import BOOK_TWO, desert, nocturne
from ensemble import Orchestra, midi, prepare

MARSEILLAISE = """
F: r11 C C3 C | F: F4 F4 G4 G4 | F: c6 A2 F3 F A3 F | C: D4 B-8 G3 E |
F: F8 r4 F3 G | F: A4 A4 A4 B-3 A | C: A4 G4 r4 G3 A | Gm C7: B-4 B-4 B-4 c3 B- |
F: A8 r4 c3 c | F: c4 A3 F c4 A3 F | F: C8 r3 C C3 E | C: G8 B-4 G3 E |
C Cm: G4 F4 E-8 | B- F: D4 F3 F F4 E3 F | C: G10 r2 G4 |
Fm Gm: A-6 A-2 A-2 A-2 B-2 c2 | Cm: G12 A-2 G2 | Fm Cm: F6 F2 F2 A-2 G2 F2 |
F C: F8 E2 r5 c | F: c8 c3 c A3 F | C: G12 r3 c | F: c8 c3 c A3 F |
C: G8 r4 C4 | F C: F8 r4 G4 | F: A8 r8 | Gm C7: B-8 c4 d4 |
C: G10 r2 d4 | F C7: c8 c3 A B-3 G | F: F10 r6
"""
DEPART = """
B-: r12 d2 c2 | B-: B-8 B-4 F4 | B-: B-12 B-4 | B- F7: c6 d2 e-4 d4 |
F: d8 c2 e-2 d2 c2 | B-: B-6 B-2 c2 B-2 A2 G2 | F: F8 r4 d2 c2 |
B-: B-4 B-4 B-4 F4 | B-: B-12 B-4 | B- F7: c6 d2 e-4 d4 | F: d8 c2 e-2 d2 c2 |
B-: B-6 B-2 c2 B-2 A2 G2 | F: F8 r4 F4 | Dm Gm: F G A2 B-2 c4 A4 F2 |
B-: B-8 B-4 B-2 B-2 | Cm C7: c4 c4 d-4 B-2 d-2 | F: c12 c4 |
F7: e-2 d-2 c2 B-2 A2 B-2 c2 A2 | F: F8 F4 F2 F2 | B- Fm: B-4 F4 D-4 B-,2 B-,2 |
F: F8 r2 F2 G2 A2 | B-: B-6 B-2 c6 c2 | B-: d4 B-4 r4 B-2 B-2 |
F: c8 d2 f2 e-2 d2 | F7: c12 d2 c2 | B-: B-6 B-2 A2 B-2 c2 d2 |
F: e-8 c4 e-4 | B-: d4 B-2 d2 f4 d2 B-2 | F: F8 r4 d2 c2 |
B-: B-6 B-2 A2 B-2 c2 d2 | F7: e-8 c4 e-4 | B- F7: d4 B-2 d2 f4 A2 A2 | B-: B-10 r6
"""
CARMAGNOLE = """
G: r10 G2 | G: B4 c2 d4 d2 | D7 G: c4 e2 d4 d2 | D7: c4 c2 B6 |
G D: G6 A4 A2 | G: G6 r4 G2 | G: B4 c2 d4 d2 | D7 G: c4 e2 d4 d2 |
D7 G: c4 c2 B6 | G D: G6 A4 A2 | G: G6 d6 | G: B4 B2 G4 B2 | Am D: A6 d6 |
G: B4 B2 G4 B2 | Am G: A6 G6 | Am D: A4 A2 d4 d2 | G D: B4 A2 B2 c2 d2 |
G: G6 A2 G2 A2 | Em G: D6 G6 | Am D: A4 A2 d4 d2 | G D: B4 A2 B2 c2 d2 |
G D7: G6 A4 F#2 | G: G8 r4
"""
IRA = """
G: r4 G2 G A | G D7: G2 G A G2 G A | G: G4 G A B c | G D7: d B e d d c c B |
D7: B2 A2 G2 G A | G D7: G2 G A G2 G A | G: G4 G A B c | G D7: d B e d B2 A2 |
G: G4 r4 | G: B4 d2 B2 | G D7: c B A G F# G A F# | G: G D B,2 G, B d B |
D7: c B A G F# A B c | G: d2 B2 G2 G A | G D7: G2 G A G2 G A | G: G4 G A B c |
G D7: d B e d d c c B | D7: B2 A2 G2 G A | G D7: G2 G A G2 G A | G: G4 G A B c |
G D7: d B e d B2 A2 | G: G6 r2
"""
VIGIL = """
Dm: r16 | Dm: r4 d3 d e2 d6 | Dm: r16 | Dm: r4 d3 d e2 d6 |
B- Gm: d4 d4 d8 | A7: r8 e-8 | Dm: d12 A4 | B-: B-6 A2 F4 D4 |
Gm: G12 F2 E2 | A7: E8 C#8 | Dm: D12 r4 | B- Gm: r4 F3 G A4 B-4 |
Gm A7: d6 B-2 A4 G4 | Dm: F12 E2 F2 | Gm: G8 B-8 | A7: A12 r4 |
Dm: d6 e2 f4 d4 | F: c12 A4 | Gm: B-6 A2 G4 F4 | A7: E12 r4 |
Dm: r4 d3 d e2 d6 | B-: r4 d3 d e2 d6 | Gm A7: d4 d4 c#8 | Dm: d12 r4
"""

# slug, material, beat, ticks per bar, voices and dynamics at each change.
PIECES = {
    "marseillaise": (
        MARSEILLAISE,
        108,
        16,
        [(0, "band"), (5, "strings"), (8, "brass"), (10, "winds"), (15, "dark"), (18, "tutti")],
    ),
    "depart": (
        DEPART,
        119,
        16,
        [
            (0, "strings"),
            (6, "band"),
            (12, "winds"),
            (17, "brass"),
            (20, "tutti"),
            (24, "band"),
            (28, "tutti"),
        ],
    ),
    "carmagnole": (CARMAGNOLE, 96, 12, [(0, "winds"), (9, "dance"), (15, "band")]),
    "ira": (IRA, 109, 8, [(0, "dance"), (8, "winds"), (13, "band")]),
    "veille": (
        VIGIL,
        68,
        16,
        [(0, "grave"), (6, "dark"), (11, "strings"), (16, "brass"), (20, "grave")],
    ),
    **BOOK_TWO,
    **BOOK_THREE,
    **BOOK_FOUR,
    **BOOK_FIVE,
}


def chord(symbol):
    match = re.fullmatch("([A-G][#-]?)(m|7|)", symbol)
    bass = 36 + (midi(match[1]) % 12)
    return [bass, bass + 12, bass + (15 if match[2] == "m" else 16), bass + 19] + (
        [bass + 22] if match[2] == "7" else []
    )


def bars(material, count):
    result = []
    for bar in material.split("|"):
        harmony, s = bar.strip().split(":")
        bar_ticks = 12 if harmony.startswith("~") else count
        harmony = harmony.removeprefix("~")
        notes = []
        total = 0
        for text in s.split():
            full = re.fullmatch(r"([A-Ga-gr][#-]?,?)(\d*)", text)
            n = int(full[2] or 1)
            if full[1] != "r":
                notes.append((total, n, midi(full[1])))
            total += n
        assert total == bar_ticks, (bar, total, bar_ticks)
        if bar_ticks != count:
            notes = [(t * count / bar_ticks, n * count / bar_ticks, p) for t, n, p in notes]
        result.append(([chord(item) for item in harmony.split()], notes))
    return result


def arrange(slug, samples, out):
    material, bpm, ticks, sections = PIECES[slug]
    sections = sections.copy()
    score = bars(material, ticks)
    beats = 3 if slug in ("bivouac", "malbrough", *TRIPLE, *TRIPLE_FIVE) else 4 if ticks == 16 else 2
    if slug == "ira":
        score = score + score[1:] + score[1:8] + [score[-1]]
        sections += [(22, "strings"), (29, "dance"), (34, "brass"), (43, "tutti")]
    if slug == "carmagnole":
        score = score + score[1:]
        sections += [(23, "strings"), (28, "winds"), (34, "dance"), (37, "tutti")]
    if slug == "marseillaise":
        score[-1] = bars("F: F8 r7 c", ticks)[0]
        sections += [(29, "brass"), (32, "tutti")]
        score += bars(MARSEILLAISE, ticks)[19:]
    if slug == "depart":
        score[-1] = bars("B-: B-8 r2 F2 G2 A2", ticks)[0]
        sections += [(33, "band"), (37, "tutti")]
        score += bars(DEPART, ticks)[21:]
    orc = Orchestra(samples, bpm, beats * len(score), ticks == 12 and beats == 2)
    q = orc.pulse
    for i, (changes, theme) in enumerate(score):
        where = i * q * beats
        style = [s for k, s in sections if i >= k][-1]
        last = i == len(score) - 1
        brass = style in ["brass", "band", "tutti"]
        full = style == "tutti"
        light = style in ["dance", "winds"]
        slow = slug == "veille"
        response = style == "grave"
        phrase = 0.93 + 0.065 * (i % 4) + (0.10 if full else 0)

        def note(inst, n, beat, hold, volume):
            orc.play(inst, n, where + beat * q, max(0.07, hold * q), volume * phrase)

        if slug in BOOK_FIVE:
            play_1812(slug, note, changes, theme, style, last, i, beats, ticks)
            continue
        if slug in BOOK_FOUR:
            perform(slug, note, changes, theme, style, last, i, beats, ticks)
            continue
        if slug in BOOK_THREE:
            band(slug, note, changes, theme, style, last, i, beats, ticks)
            continue
        if slug == "bivouac":
            nocturne(note, changes, theme, style, last, i)
            continue
        if slug == "rosette":
            desert(note, changes, theme, style, last, i)
            continue
        if slug == "marengo" and (i in (7, 31, 58)):
            for j in range(8):
                note("snare3_f_1" if j % 2 else "snare3_f_2", 0, 1 + j * 0.125, 0.24, 0.19 + j * 0.03)
        if response and i in [0, 2]:
            for j in (0, 1.5, 1.666, 1.833, 2, 3):
                note("snare3_mp_1" if j % 1 else "snare3_f_1", 0, j, 0.44, 0.66 if j % 1 else 1.05)
            continue
        if i > 0 and style in ("band", "tutti", "brass") and not slow and not last:
            for half in range(beats // 2):
                orc.drums(
                    where + half * q * 2, 0.65 if full else 0.49, (i % 4 == 3 and half == beats // 2 - 1)
                )
        if style == "dance" and i % 2 == 0:
            orc.drums(where, 0.32, False, True)
        if last or (full and any(i == bar for bar, _ in sections)) or (slow and i in (5, 20)):
            note(
                "cymbal-crash1_mf_rr1" if not slow else "cymbal-crash1_pp_rr1",
                0,
                0,
                4,
                0.35 if not slow else 0.32,
            )
            note("BDrumNewhit_v6_rr1_Sum", 0, 0, 2, 0.97)
        for j, group in enumerate(changes):
            period = beats / len(changes)
            at = period * j
            low, root, third, fifth = group[:4]
            if last or slow or style == "dark":
                note("vc", low, at, period * 0.96, 0.5)
                note("hn", root, at, period * 0.91, 0.32)
                note("bs", third, at, period * 0.9, 0.29)
                note("vn", fifth, at, period * 0.95, 0.24)
                if slow:
                    note("BDrumNewhit_v6_rr1_Sum", 0, at, 1.98, 0.68)
                    if i % 4 == 1 or response:
                        note("tb", low, at, period * 0.89, 0.32)
                    if len(group) > 4:
                        note("cl", group[4], at, period * 0.85, 0.22)
                if last and not slow:
                    note("tb", root, at, period * 0.7, 0.56)
                continue
            note("vc" if brass else "pizz", low, at, period * 0.65, 0.67 if brass else 0.61)
            if brass:
                note("tb", low, at, 0.63, 0.4)
            if period >= 2:
                for t in range(0, int(period), 2):
                    if t:
                        note("pizz", low + 7, at + t, 0.81, 0.51)
                    note("hn" if brass else "bs", third, at + t + 1, 0.67, 0.31)
                    note("sp", group[-1], at + t + 1, 0.61, 0.32)
                    if full:
                        note("hn", root, at + t, 1.61, 0.29)
            else:
                note("sp", third, at + 0.5, 0.38, 0.29)
            if style in ["dance", "strings", "tutti"]:
                swing = ticks == 12 or slug == "oignon" and (i < 9 or 25 <= i < 34)
                step = 0.33333333 if swing else 0.5
                for m in range(round(period / step)):
                    n = group[[1, 2, 3, 2][m % 4]]
                    note("sp", n + 12 if n < 57 else n, at + step * m, 0.9 * step, 0.22 if full else 0.27)
            if light and period >= 2:
                note("hn", root, at, period * 0.96, 0.22)
        for tick, n, pitch in theme:
            if slug == "juillet" and style in ("winds", "brass", "band", "tutti"):
                pitch -= 12
            at = tick * beats / ticks
            hold = n * beats / ticks
            accent = 1.06 if tick in [0, ticks // 2] else 0.94
            if last:
                hold = max(hold, beats * 0.79)
            if response:
                note("fl", pitch + 12, at, hold * 0.87, 0.47)
                note("cl", pitch, at, hold * 0.94, 0.78)
                note("bs", pitch - 12, at, hold * 0.85, 0.53)
                continue
            if style in ("winds", "band", "dance", "tutti"):
                note("fl", pitch + 12, at, hold * 0.88, 0.37 if brass else 0.52)
            if style in ("dark", "dance", "winds", "band", "tutti"):
                note("cl", pitch, at, hold * 0.94, (0.9 if not brass else 0.41) * accent)
            if style in ("tutti", "strings", "dark", "dance", "brass"):
                note(
                    "vn" if hold > 0.54 else "sp",
                    pitch + 12 if style == "strings" else pitch,
                    at,
                    hold * 0.94,
                    (0.76 if style == "strings" else 0.43) * accent,
                )
            if brass:
                note("tp", pitch, at, hold * 0.9, (0.85 if full else 0.76) * accent)
                if full or style == "brass":
                    note("hn", pitch - 12, at, hold * 0.91, 0.48 * accent)
            elif style == "strings":
                note("cl", pitch, at, hold * 0.89, 0.57 * accent)
            elif style == "dark":
                note("vc", pitch - 12, at, hold * 0.96, 0.58 * accent)
    print(slug, len(score), "bars", bpm, "bpm", flush=True)
    orc.save(out / (slug + ".mp3"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path.home() / ".cache" / "last-regiment" / "vsco")
    parser.add_argument(
        "--out", type=Path, default=Path(__file__).resolve().parents[2] / "src" / "regiment" / "music"
    )
    parser.add_argument("tracks", nargs="*", help="Render just the named pieces")
    args = parser.parse_args()
    if unknown := set(args.tracks) - PIECES.keys():
        parser.error(f"Unknown tracks: {sorted(unknown)}")
    args.out.mkdir(parents=True, exist_ok=True)
    for song, (_, _, ticks, _) in PIECES.items():
        bars(PIECES[song][0], ticks)
    samples = prepare(args.cache)
    for song in args.tracks or PIECES:
        arrange(song, samples, args.out)
