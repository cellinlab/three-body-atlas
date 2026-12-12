"""Chamber and electroacoustic cues for episodes 4–10, in story seconds."""

import subprocess
import sys
from pathlib import Path

import numpy as np
from studio import (
    RATE,
    add,
    band,
    bed,
    blend,
    db,
    fade,
    field,
    frames,
    peak,
    reflections,
    rms,
    tune,
)
from syzygy import note, orchestra, verify

OUTPUT = Path(__file__).resolve().parents[2] / "public/audio/atlas"

# Each row specifies a new phrase: onset, bass, upper voice, orchestration,
# melody notes. Spacing inside a phrase is given in fractions of its length.
cues = {
    "universe-647": [
        (0, 38, 69, "meadow", [62, 69, 71, 76, 74]),
        (9, 43, 71, "meadow", [71, 69, 66, 64]),
        (18, 35, 66, "meadow", [62, 69, 71, 76, 74]),
        (26, 40, 67, "night", [76, 71, 69]),
        (34, 33, 64, "glass", [69, 71, 73, 76, 83, 81]),
        (40, 28, 59, "ebb", [71, 64]),
        (48, 38, 69, "night", [74, 78]),
        (57, 43, 71, "glass", [71, 74, 81, 83, 90]),
        (65, 38, 66, "meadow", [81, 76, 74]),
    ],
    "fourth-dimension": [
        (0, 28, 59, "abyss", [52, 58]),
        (8, 34, 64, "glass", [58, 59, 70, 71, 82, 83]),
        (17, 27, 63, "brass", [51, 57, 58]),
        (25, 30, 66, "abyss", [66, 60, 54]),
        (33, 35, 65, "count", [71, 70, 69, 68, 67, 66, 65, 64]),
        (43, 29, 60, "night", [65, 60, 53]),
        (53, 28, 66, "ebb", [64, 63, 60]),
        (61, 25, 62, "abyss", []),
        (64, 30, 61, "fall", [42]),
    ],
    "flatland": [
        (0, 33, 69, "night", [76, 72, 71]),
        (7, 29, 69, "ebb", [72, 69, 64]),
        (14, 36, 67, "strings", [67, 71, 72, 79]),
        (21, 31, 70, "strings", [74, 70, 67, 65]),
        (30, 26, 65, "glass", [69, 65, 64, 62, 57, 53]),
        (38, 29, 72, "brass", [72, 76, 81]),
        (49, 33, 76, "brass", [76, 72, 71, 69]),
        (55, 38, 65, "strings", [77, 76, 74, 69]),
        (63, 33, 72, "night", [76, 72, 71, 69]),
    ],
    "sophon": [
        (0, 36, 67, "count", [60, 67, 63, 67, 72, 74, 79, 72]),
        (8, 39, 70, "glass", [75, 79, 82, 86, 87, 94]),
        (15, 35, 66, "abyss", [71, 66, 59]),
        (23, 36, 68, "ebb", [72, 68, 63, 60]),
        (30, 29, 65, "strings", [65, 68, 72, 75, 77]),
        (41, 36, 67, "count", [72, 67, 75, 79, 72, 67, 75, 79, 72, 67, 75, 79]),
        (50, 32, 72, "brass", [68, 75, 79, 80]),
        (60, 27, 70, "glass", [86, 82, 79, 75, 70, 67, 63, 58]),
        (67, 36, 67, "night", [72]),
    ],
    "bunker": [
        (0, 38, 69, "drive", [62, 66, 69, 73]),
        (9, 43, 71, "brass", [67, 71, 74]),
        (17, 40, 67, "ebb", [71, 69, 67, 64]),
        (25, 33, 64, "drive", [64, 69, 71, 76, 73]),
        (35, 38, 69, "brass", [74, 69, 66, 64]),
        (43, 35, 66, "drive", [59, 62, 66, 71, 74, 78]),
        (50, 31, 62, "fall", [67, 66]),
        (55, 33, 64, "strings", [69, 71, 73, 76]),
        (63, 38, 69, "brass", [74, 73, 69, 62]),
    ],
    "canal": [
        (0, 38, 57, "river", [50, 57, 62]),
        (8, 36, 55, "river", [48, 55, 62, 63]),
        (16, 33, 64, "river", [57, 64, 69, 67, 64]),
        (24, 32, 63, "pulse", [63, 62, 56, 55, 51]),
        (33, 31, 61, "cut", [43]),
        (41, 27, 58, "abyss", [51, 50, 46]),
        (51, 26, 57, "fall", [38, 45]),
        (61, 38, 57, "river", [50, 57, 62, 64]),
    ],
    "blue": [
        (0, 36, 67, "night", [72, 79, 83, 86]),
        (9, 33, 72, "strings", [81, 79, 76, 72]),
        (17, 29, 69, "drive", [65, 67, 69, 72, 74, 76, 79, 81]),
        (29, 31, 71, "brass", [71, 74, 76, 79]),
        (38, 36, 67, "glass", [72, 79, 83, 86, 88]),
        (46, 33, 72, "night", [69, 64, 60, 57]),
        (57, 29, 69, "strings", [65, 72, 76, 79, 81]),
        (65, 38, 69, "meadow", [62, 69, 71, 76, 74]),
    ],
}


def write(name, x):
    OUTPUT.mkdir(exist_ok=True, parents=True)
    print(name, round(20 * np.log10(rms(x)), 2), "dB RMS", flush=True)
    subprocess.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            "2",
            "-i",
            "-",
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "208k",
            str(OUTPUT / (name + ".mp3")),
        ],
        input=x.astype("<f4").tobytes(),
        check=True,
    )


def arrange(name, phrases):
    strings, keys, air = bed(72), bed(72), bed(72)

    def play(part, t, n, d, level, attack=0.62):
        source, pan = note(part, n)
        x = source[: frames(d)]
        add(strings, t, fade(x, attack, min(1.22, d * 0.34)), db(level) / rms(x), pan)

    def metal(kind, t, speed, d, level, pan=0):
        x = orchestra(kind)[: frames(d * speed)]
        add(air, t, peak(fade(tune(x, speed), 0.005, d * 0.44), level), 1, pan)

    def pluck(t, n, level, pan, silk):
        if silk:
            x, hz = (
                (field(847157, 7.397), 130)
                if n < 54
                else (field(847157, 0.021, 7.28), 218.5)
            )
            voice = band(tune(x, 440 * 2 ** ((n - 69) / 12) / hz), 70, 8200)
        else:
            voice = note("harp", n)[0][: frames(4.4)]
        add(keys, t, peak(fade(voice, 0.002, 0.74), level), 1, pan)

    for i, (t, key, top, style, melody) in enumerate(phrases):
        d = (phrases[i + 1][0] if i + 1 < len(phrases) else 71.4) - t
        quiet = style in ("night", "river", "meadow", "glass", "count")
        gain = -35 if quiet else -29
        if style != "cut":
            play("bass", t, key, d + 0.82, gain - 2, 1.24)
            play("cello", t + 0.15, key + 12, d + 0.48, gain - 2)
            play(
                "trem" if style in ("ebb", "pulse", "abyss") else "alto",
                t + 0.39,
                top,
                d,
                gain - 6,
                1.37,
            )
        if style in ("brass", "strings", "drive", "meadow"):
            play("violin", t + 0.22, top + 5, d * 0.63, gain - 7, 1.1)
            play("violin", t + d * 0.48, top + 7, d * 0.6, gain - 6, 1.31)
            play("cello", t + d * 0.37, key + 19, d * 0.74, gain - 4)
        if style in ("brass", "fall", "abyss"):
            metal("gongHit_mf", t, 0.58, min(10, d + 0.8), -17)
            play("tuba", t, key + 12, d, gain - 3, 0.35)
            play("tbn", t + 0.04, key + 7, d * 0.81, gain - 2)
            play("horn", t + 0.1, top - 12, d * 0.69, gain)
            if style == "brass":
                play("horn", t + 0.5 * d, top - 5, d * 0.59, gain + 2)
        if style in ("glass", "night", "abyss", "ebb"):
            metal(
                "susCymb1-bow-1",
                t,
                0.77 if quiet else 0.36,
                d,
                -26 if quiet else -19,
                0.31,
            )
        if style in ("pulse", "drive", "count"):
            beats = 16 if style == "drive" else 12
            for j in range(beats):
                start = t + d * (j / beats) ** (1 if style == "count" else 0.86)
                play(
                    "bow",
                    start,
                    key + [12, 19, 24, 19, 12, 19, 26, 24][j % 8],
                    0.65,
                    -33 - j % 3,
                    0.007,
                )
                if j % 4 == 0 and style != "count":
                    metal("BDrumNewhit_v7_rr2_Sum", start, 0.66, 3, -21)
        for j, n in enumerate(melody):
            fraction = j / max(1, len(melody))
            at = t + 0.16 + fraction * d * 0.87
            if style == "glass":
                at = t + 0.1 + fraction**0.74 * d * 0.85
                metal(
                    "TB_hit_C5_v4_rr1",
                    at,
                    2 ** ((n - 84) / 12),
                    3.8,
                    -25 + j % 2,
                    0.51 * np.cos(j),
                )
            if style == "count" and name == "fourth-dimension":
                at = t + j * 0.625
            pluck(
                at,
                n,
                (-12 if j == 0 else -17) - j % 3,
                0.45 * np.sin(j * 1.66 + i),
                name == "canal",
            )

    if name == "canal":
        for loc, rate in [(33, 0.63), (37, 0.54), (41, 0.39), (46, 0.31), (51, 0.23)]:
            metal("gongscrape_pp", loc, rate, 8, -17)
            metal("susCymb1-bow-1", loc + 0.14, rate, 7, -19, -0.28)
        for loc in [40, 46, 51]:
            x = band(tune(field(711657), 0.45), 32, 3200)
            add(air, loc, peak(fade(x, 0.01, 1.2), -11))
    hall = reflections(strings, 3.4, 0.48, 4600) + reflections(keys, 4.6, 0.68, 6300)
    mix = band(hall + reflections(air, 3.2, 0.37, 4100), 27, 14800)
    norm = fade(mix, 0.05, 2.3) * db(-19) / rms(mix)
    write(name, 0.72 * np.tanh(norm / 0.72))


if __name__ == "__main__":
    verify()
    verify(Path(__file__).with_suffix(".tsv"))
    waves = field(524688, 2, 53)
    water = band(blend(waves[frames(3):], waves[:frames(3)], 3), 65, 15400)
    write("water", 0.68 * np.tanh(water * db(-19) / rms(water) / 0.68))
    for name, phrases in cues.items():
        if len(sys.argv) < 3 or name in sys.argv[2:] or "--fetch" in sys.argv:
            arrange(name, phrases)
