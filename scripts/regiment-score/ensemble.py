"""Render the original arrangements for Austerbitz.

Requires Python 3.10+, scipy, numpy, ffmpeg and curl. Only the musical
masters are loaded in play. The VSCO 2 CE samples (CC0) are cached outside
the project and verified against the pinned Git blobs before use.
"""

import json
import hashlib
import math
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
from urllib.parse import quote

import numpy as np
from scipy import signal
from scipy.io.wavfile import read

RATE = 32000
SOURCE = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
PAN = {
    "fl": 0.31,
    "cl": -0.21,
    "vn": -0.45,
    "sp": -0.36,
    "vc": 0.37,
    "pizz": 0.42,
    "tb": 0.19,
    "tp": -0.06,
    "hn": 0.24,
    "bs": -0.15,
}
BASE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi(name):
    return (
        60
        + BASE[name[0].upper()]
        + int("#" in name)
        - int("-" in name)
        + 12 * (int(name[0].islower()) - name.count(",") + name.count("'"))
    )


def prepare(bank):
    parts = json.loads(Path(__file__).with_name("instruments.json").read_text())
    bank.mkdir(exist_ok=True, parents=True)

    def get(item):
        path, (stem, sha) = item
        f = bank / (stem + ".wav")
        if not f.exists():
            subprocess.run(
                ["curl", "-fsSL", "--retry", "3", SOURCE + quote(path), "-o", str(f)], check=True
            )
        data = f.read_bytes()
        if hashlib.sha1(("blob %d\0" % len(data)).encode() + data).hexdigest() != sha:
            raise ValueError("Wrong instrument sample: " + str(f))

    with ThreadPoolExecutor(6) as pool:
        list(pool.map(get, parts.items()))
    result = {}
    for k, sha in parts.values():
        if k.split("_")[0] not in PAN:
            result[k] = {0: bank / (k + ".wav")}
        else:
            inst, p = k.split("_")
            root = midi(p[:-1]) + (int(p[-1]) - 3) * 12
            result.setdefault(inst, {})[root] = bank / (k + ".wav")
    return result


@lru_cache(maxsize=96)
def sample(f):
    rate, a = read(f)
    a = a.astype("float32")
    if a.ndim == 2:
        a = a.mean(axis=1)
    a -= a.mean()
    # Align the attacks without removing their air, bow and room transients.
    start = max(0, int(np.flatnonzero(abs(a) > abs(a).max() * 0.08)[0]) - int(rate * 0.036))
    a = a[start : int(start + rate * 5)]
    g = math.gcd(RATE, rate)
    a = signal.resample_poly(a, RATE // g, rate // g)
    a /= max(float(np.percentile(np.abs(a[: int(RATE * 0.7)]), 97)), float(np.max(np.abs(a)) * 0.25), 1e-8)
    return a


class Orchestra:
    def __init__(self, samples, bpm, beats, compound=False):
        self.samples = samples
        self.rng = np.random.default_rng(121812)
        self.pulse = 60 / bpm
        self.ticks = self.pulse / (6 if compound else 4)
        self.take = np.zeros((int((5 + beats * self.pulse) * RATE), 2), dtype=np.float32)

    def play(self, inst, note, at, length, force):
        bank = self.samples[inst]
        root = min(bank, key=lambda k: abs(k - note))
        src = sample(bank[root])
        fraction = 2 ** ((note - root + self.rng.normal(0, 0.012)) / 12)
        release = 0.072 if length < 0.3 else 0.13
        count = min(int(len(src) / fraction) - 2, int(RATE * (length + release)))
        data = np.interp(
            np.arange(count) * fraction,
            np.arange(min(len(src), int(count * fraction) + 3)),
            src[: int(count * fraction) + 3],
        )
        tail = min(count // 2, round(RATE * release))
        data[-tail:] *= np.linspace(1, 0, tail) ** 1.4
        data[:64] *= np.linspace(0, 1, 64)
        start = round((at + 0.16 + self.rng.normal(0, 0.006) - min(0.028, 0.21 * length)) * RATE)
        pan = PAN.get(inst, -0.14 if "snare" in inst else 0.06) + self.rng.uniform(-0.05, 0.05)
        data *= force * self.rng.uniform(0.93, 1.05)
        self.take[start : start + count, 0] += data * math.sqrt(1 - pan)
        self.take[start : start + count, 1] += data * math.sqrt(1 + pan)

    def drums(self, at, energy, roll=False, light=False):
        def beat(kind, step, level, tail=0.5):
            self.play(kind, 0, at + step * self.pulse, tail, level * energy)

        if not light:
            beat("BDrumNewhit_v6_rr1_Sum", 0, 0.86, 1.35)
        beat("snare3_f_1" if not light else "snare3_mp_1", 0, 0.6)
        beat("snare3_p_2", 0.5, 0.26)
        beat("snare3_f_2", 1, 0.5)
        if roll:
            for i in range(7):
                beat("snare3_f_1" if i % 2 else "snare3_f_2", 1.125 + i * 0.125, 0.18 + 0.044 * i, 0.21)
        else:
            beat("snare3_mp_1", 1.5, 0.37)
            beat("snare3_p_2", 1.75, 0.31)

    def save(self, path):
        # A small diffuse stereo hall with early reflections.
        sr = RATE
        n = int(sr * 1.95)
        mono = self.take.mean(axis=1)
        for side in range(2):
            r = self.rng.normal(0, 1, n) * np.exp(np.arange(n) * (-4.1 / sr))
            r[: int(0.028 * sr)] = 0
            r = signal.sosfilt(signal.butter(2, 6200, fs=sr, output="sos"), r)
            r /= np.linalg.norm(r)
            for delay, gain in [(0.036, 0.12), (0.051, 0.10), (0.083, 0.075)]:
                r[int((delay + 0.004 * side) * sr)] += gain
            self.take[:, side] += signal.oaconvolve(mono, r, mode="full")[: len(mono)] * 0.31
        self.take = signal.sosfilt(
            signal.butter(2, 38, fs=sr, btype="highpass", output="sos"), self.take, axis=0
        )
        cutoff = np.where(np.abs(self.take).max(axis=1) > 0.0006)[0][-1]
        self.take = self.take[: cutoff + int(sr * 0.23)]
        self.take[-1600:] *= np.linspace(1, 0, 1600)[:, None]
        a = self.take / max(np.sqrt(np.mean(self.take**2)), 0.001)
        out = np.tanh(a * 0.173) * 0.91
        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-loglevel",
                "error",
                "-y",
                "-f",
                "f32le",
                "-ar",
                str(sr),
                "-ac",
                "2",
                "-i",
                "pipe:0",
                "-af",
                "alimiter=limit=0.90:level=false",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "112k",
                str(path),
            ],
            input=out.astype("<f4").tobytes(),
            check=True,
        )
        print(path.name, round(len(out) / sr, 1), "s", flush=True)
