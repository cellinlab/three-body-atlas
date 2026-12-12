"""Render the instrumental cue and the plateau sound effects."""

import hashlib
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

if len(sys.argv) < 2:
    raise SystemExit("python scripts/audio/syzygy.py <sample-dir> [--fetch]")

from studio import (
    BASE,
    RATE,
    add,
    band,
    bed,
    db,
    fade,
    field,
    frames,
    peak,
    reflections,
    rms,
    take,
    tune,
)

OUTPUT = Path(__file__).resolve().parents[2] / "public/audio/syzygy"


def verify(manifest=None):
    if manifest is None:
        manifest = Path(__file__).with_suffix(".tsv")
    for line in manifest.read_text().splitlines():
        name, digest, url = line.split("\t")
        path = BASE / name
        if not path.exists() and "--fetch" in sys.argv:
            data = subprocess.check_output(
                ["curl", "-fsSL", "--max-time", "120", "--retry", "2", url]
            )
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError("Remote sample changed: " + name)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        if (
            not path.is_file()
            or hashlib.sha256(path.read_bytes()).hexdigest() != digest
        ):
            raise ValueError("Missing or altered sample: " + name)


def write(name, x, bitrate=192):
    OUTPUT.mkdir(exist_ok=True, parents=True)
    print(name, len(x) / RATE, "s", round(20 * np.log10(rms(x)), 1), "dB RMS")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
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
            f"{bitrate}k",
            "-metadata",
            "title=三日连珠 · " + name,
            str(OUTPUT / (name + ".mp3")),
        ],
        input=x.astype("<f4").tobytes(),
        check=True,
    )


def orchestra(filename):
    return take("vsco/" + filename + ".wav")


# Actual concert pitches. Octave markings in the sample names differ by section.
parts = {
    "bass": ("BKCtbss_SusNV_{}_v3_rr1", {28: "E0", 36: "C1", 38: "D1"}, -0.08),
    "cello": ("susvib_{}_v3_1", {43: "G1", 50: "D2", 57: "A2"}, 0.31),
    "alto": ("ViolaEns_susvib_{}_v1_1", {55: "G2", 62: "D3", 69: "A3"}, 0.15),
    "violin": ("VlnEns_susVib_{}_v1", {62: "D3", 69: "A3", 72: "C4"}, -0.52),
    "trem": ("VlnEns_Trem_{}_v1", {62: "D3", 69: "A3", 72: "C4"}, -0.32),
    "horn": ("MOHorn_sus_{}_v2_1", {43: "G1", 50: "D2", 57: "A2"}, -0.25),
    "tuba": ("Tuba3_sus_{}_v2_rr1_Mid", {39: "D#1", 50: "D2"}, 0.1),
    "tbn": ("tenortbn_sus_{}_v2_1", {39: "D#1", 50: "D2"}, 0.32),
    "bow": ("spic_{}_v1_RR1", {43: "G1", 50: "D2"}, 0.3),
    "harp": ("KSHarp_{}_mf", {45: "A2", 62: "D4", 69: "A4", 72: "C5"}, -0.44),
}


@lru_cache(maxsize=24)
def note(part, key):
    template, notes, pan = parts[part]
    root = min(notes, key=lambda k: abs(key - k))
    voice = tune(orchestra(template.format(notes[root])), 2 ** ((key - root) / 12))
    return band(voice, 27, 12400), pan


def arrange():
    ensemble, metal = bed(72), bed(72)

    def sound(part, t, d, key, level, attack=0.4, release=0.63):
        voice, pan = note(part, key)
        x = voice[: frames(d)]
        add(ensemble, t, fade(x, attack, release), db(level) / rms(x), pan)

    def harp(t, key, level, pan):
        x = note("harp", key)[0][: frames(4.6)]
        add(metal, t, peak(fade(x, 0.002, 1.1), level), 1, pan)

    def strike(name, t, d, pitch, level, pan=0, release=1):
        x = tune(orchestra(name)[: frames(d * pitch)], pitch)
        add(metal, t, peak(fade(x, 0.004, release), level), 1, pan)

    # D and A return from the preceding movement. A flat second displaces
    # the tonic as the witness's feet separate from the ground.
    strike("gongHit_p", 0.19, 11, 0.515, -16, 0.1, 2.6)
    strike("susCymb1-bow-1", 1.6, 9, 0.71, -28, -0.33, 2)
    for row in [
        ("bass", 0.03, 10.4, 38, -28, 1.8, 2.75),
        ("cello", 0.84, 8.9, 45, -32, 1.7, 2.45),
        ("horn", 2.7, 5.75, 50, -32, 1.41, 1.5),
        ("alto", 3.5, 6, 64, -39, 1.8, 2.1),
        ("violin", 4.75, 5.66, 69, -40, 1.85, 1.92),
        ("trem", 7, 5.66, 70, -40, 2.6, 1.32),
        ("tuba", 8.38, 4.46, 38, -30, 1.31, 0.99),
        ("bass", 9.13, 9.4, 27, -27, 2.85, 1.1),
        ("violin", 11.3, 7.4, 67, -35, 2.67, 0.92),
        ("cello", 11.82, 6.87, 46, -30, 1.55, 0.92),
        ("horn", 12.06, 3.1, 55, -27, 0.7, 0.87),
        ("horn", 14.41, 2.35, 53, -30),
        ("horn", 16.01, 2.86, 51, -28, 0.7, 0.87),
        ("trem", 14.32, 4.31, 69, -35, 2.23, 0.66),
        ("bass", 17.57, 5.03, 38, -33, 0.81, 1.98),
        ("alto", 18.54, 4.37, 62, -39, 1.35, 1.8),
    ]:
        sound(*row)
    for t, key, gain, pan in [
        (0.94, 62, -17, 0.22),
        (3.21, 69, -22, -0.33),
        (5.61, 67, -23, 0.11),
        (8.72, 63, -21, -0.5),
        (12.34, 46, -17, -0.21),
        (13.02, 70, -23, 0.44),
    ]:
        harp(t, key, gain, pan)

    # The middle section is punctuated by the breaking building. The bows
    # accelerate until the first overhead shot, then disappear completely.
    strike("gongscrape_pp", 15.75, 6, 0.53, -28, 0.4, 2.25)
    strike("susCymb1-cresc-Short_v1", 21.02, 7.4, 0.58, -19, -0.26, 3)
    strike("gongHit_mf", 24.14, 12.2, 0.49, -17, 0.29, 3.84)
    for i, (t, d, low, fifth, top) in enumerate(
        [
            (22.92, 5.77, 38, 45, 65),
            (27.87, 4.95, 34, 41, 62),
            (32.15, 4.14, 36, 43, 63),
            (35.73, 3.63, 33, 40, 64),
            (38.89, 6.42, 31, 38, 62),
        ]
    ):
        attack = 1.42 if i == 0 else 0.55
        sound("bass", t, d, low, -27, attack, 0.93)
        sound("cello", t + 0.07, d - 0.07, fifth, -31, attack, 0.94)
        sound("horn", t + 0.18, d - 0.22, top - 12, -30 if i < 3 else -26, attack, 0.81)
        sound("trem" if i < 4 else "violin", t - 0.18, d + 0.45, top, -36, 1.01, 1.36)
        if i == 4:
            break
        sound("tbn", t + 0.47, d - 0.64, low, -29, 0.42, 0.62)
        for j, step in enumerate([0, 7, 12, 7, 0, 7, 12, 19]):
            beat = (d - 0.65) / 8
            sound(
                "bow",
                t + 0.54 + j * beat,
                0.77,
                low + step,
                -32 - (j % 3) * 2,
                0.009,
                0.35,
            )

    strike("gongHit_f", 38.95, 8.18, 0.64, -16, 0, 3.8)
    sound("tuba", 38.83, 5.63, 38, -28, 0.87, 1.81)
    sound("alto", 38.82, 6.9, 58, -31, 1, 0.88)
    sound("trem", 40.17, 5.4, 69, -37, 1.87, 1.5)
    sound("violin", 42.70, 4.27, 81, -39, 1.5, 1.67)

    # After air loss, leave only the resonance of the hall. Harp notes
    # move across the stereo field, returning in augmentation in the horns.
    for j, step in enumerate([62, 69, 74, 76, 77, 76, 69, 72, 74]):
        harp(49.72 + j * 0.67, step, -23 + (j % 3), 0.69 * np.cos(0.74 * j))
    strike("susCymb1-bow-1", 49.21, 10, 0.53, -26, -0.19, 2)
    strike("susCymb1-cresc-Median_v1", 55.2, 12.75, 0.682, -19, 0.27, 4.2)
    for row in [
        ("violin", 49.15, 8.13, 74, -38, 3.6, 2.32),
        ("alto", 50.51, 7.4, 57, -34, 3.18, 1.53),
        ("bass", 51.17, 6.45, 38, -29, 2.76, 1.42),
        ("cello", 51.81, 6.35, 50, -33, 2.1, 1.2),
        ("horn", 52.71, 3.24, 50, -29, 1.08, 0.8),
        ("horn", 55.19, 2.5, 57, -28, 0.77, 0.63),
        ("bass", 56.6, 4.96, 34, -26, 0.93, 0.63),
        ("tbn", 56.85, 4.5, 41, -29, 1.31, 0.68),
        ("cello", 56.86, 4.72, 53, -29, 0.89, 0.79),
        ("violin", 56.67, 4.68, 77, -34, 1.8, 0.77),
        ("horn", 56.91, 2.69, 58, -26, 0.79, 0.74),
        ("horn", 58.98, 2.28, 57, -25, 0.59, 0.66),
        ("trem", 58.4, 3.33, 64, -32, 1.18, 0.86),
    ]:
        sound(*row)
    # The three edges of the eclipse open into an add-nine chord.
    for t, d, base, fifth, third, ninth in [
        (61.10, 4.83, 36, 43, 52, 62),
        (65.22, 6.29, 38, 45, 54, 64),
    ]:
        sound("bass", t, d, base, -24, 0.52, 1.92)
        sound("tuba", t + 0.1, d - 0.23, base, -27, 0.61, 1.84)
        sound("tbn", t + 0.06, d - 0.2, fifth, -26, 0.46, 1.86)
        sound("cello", t - 0.1, d, third, -28, 0.74, 2.15)
        sound("horn", t + 0.02, d - 0.05, fifth + 12, -24, 0.59, 1.76)
        sound("alto", t - 0.14, d + 0.1, base + 24, -29, 0.63, 2.19)
        sound("violin", t - 0.07, d - 0.06, ninth + 12, -30, 1, 2.45)
        sound("trem", t + 0.08, d - 0.67, fifth + 24, -34, 1.06, 2.1)
    strike("BDrumNewhit_v7_rr2_Sum", 61.14, 5, 0.57, -11)
    strike("gongHit_f", 61.16, 9.8, 0.53, -14, -0.2, 3.75)
    strike("TB_hit_C5_v4_rr1", 65.29, 6.62, 0.56, -22, 0.27, 2.5)
    harp(68.53, 62, -21, -0.11)
    music = reflections(ensemble, 4.75, 0.56, 5650) + reflections(
        metal, 6.9, 0.71, 6100
    )
    write("alignment", peak(fade(music, 0.28, 2.45), -1.1), 224)


def fractures():
    # The first seven seconds are stored as an offset in the runtime clock.
    bedrock, scree = bed(40), bed(35)

    def stone(
        dst, t, idx, a, b, speed, level, pan, lo=32, hi=11600, attack=0.005, tail=0.16
    ):
        x = field(idx, a, b)
        if speed < 0:
            x = x[::-1]
        y = fade(band(tune(x, abs(speed)), lo, hi), attack, tail)
        add(dst, t - 7, peak(y, level), 1, pan)

    # Three sizes of loose grit, then the first disturbance underfoot.
    stone(scree, 7.44, 162669, 1.05, 5.47, 0.92, -13, -0.33, 250, 14700, 1.4, 0.6)
    stone(scree, 9.31, 389303, 2, 4.72, -1.21, -12, 0.57, 250)
    stone(scree, 11.03, 162669, 3, 5, -1.36, -10, -0.11, 540, 14800, 0.1, 0.11)
    stone(bedrock, 7.25, 389303, 0.0, 2.13, 0.21, -13, 0, 23, 172, 1.62, 2.85)
    stone(scree, 13.24, 162669, 0.3, 6, -0.56, -16, 0.33, 420, 13200, 2.22, 1.88)
    # Wide bed of slow collapses. Mid and upper transients are separate,
    # allowing the camera to move past the edges of the fault.
    for j, (t, rate, level) in enumerate(
        [
            (19.14, 0.52, -10),
            (21.35, 0.44, -12),
            (23.87, 0.72, -4),
            (24.91, 0.41, -6),
            (26.3, 0.52, -6),
            (28.82, 0.68, -6),
            (29.61, 0.5, -8),
            (32.29, 0.53, -7),
            (34.86, 0.65, -8),
            (36.33, 0.71, -10),
            (38.77, 0.39, -8),
        ]
    ):
        pan = 0.66 * np.cos(2 * j)
        # Stagger shears, impacts and scrapes. Keep the same cliff recording
        # from repeating its distinctive three impacts at every seam.
        if j in (0, 2, 6, 9):
            stone(
                bedrock,
                t,
                711657,
                0,
                1.85,
                rate,
                level,
                pan * 0.35,
                26,
                1150,
                0.001,
                0.44,
            )
        else:
            onset = [1.28, 2.95, 5.88][j % 3]
            stone(
                bedrock,
                t,
                843339,
                onset,
                onset + 1.45,
                rate * 0.41,
                level - 1,
                pan * 0.27,
                29,
                1220,
                0.002,
                0.67,
            )
        seam = [4.55, 1.72, 0.04, 9.83, 3.18, 6.35, 2.08][j % 7]
        stone(
            bedrock,
            t - 0.08,
            389303,
            seam,
            seam + 1.95,
            0.36 + rate * 0.32,
            level - 3,
            -pan * 0.77,
            38,
            3660,
        )
        a = [3, 6, 1.27][j % 3]
        stone(
            scree, t + 0.07, 843339, a, a + 1.2, rate * 0.88, level - 2, pan, 116, 13600
        )
        stone(
            scree,
            t + 0.18,
            162669,
            1 + 0.38 * (j % 6),
            7.1 + 0.16 * (j % 6),
            rate * 1.13,
            level - 5,
            -pan * 0.71,
            180,
            13400,
            0.73,
            1.3,
        )
    for j, t in enumerate([17.78, 23.1, 27.4, 31.85]):
        stone(
            bedrock,
            t,
            389303,
            1.12 + j * 1.45,
            5.83 + j * 1.35,
            0.28 + j * 0.037,
            -8 + j * 0.71,
            0.36 * (-1) ** j,
            28,
            165,
            0.85,
            3.45,
        )
    write("fault", peak(fade(reflections(bedrock, 3, 0.45, 2400), 0.2, 3.1), -0.71))
    write(
        "scree", peak(fade(reflections(scree, 1.94, 0.32, 7100), 0.3, 2.9), -1.5), 160
    )


def bronze():
    # Two views of the armillary, encoded back-to-back. The second set
    # of sounds begins eight seconds into the file, at 29 s in the film.
    track = bed(16)
    for name, start, pitch, level, length, attack, pan in [
        ("gongscrape_pp", 0.03, 0.54, -9, 6.95, 0.62, -0.25),
        ("gongHit_p", 1.36, 1.02, -6, 6.31, 0.004, 0.1),
        ("TB_hit_C5_v4_rr1", 3.77, 0.52, -13, 3.54, 0.002, -0.17),
        ("susCymb1-bow-1", 8.01, 0.69, -7, 7.98, 0.13, 0.19),
        ("gongHit_mf", 8.42, 0.63, -3, 7.1, 0.01, -0.17),
        ("gongscrape_pp", 10.94, 0.78, -10, 4.59, 0.31, 0.28),
        ("TB_hit_C5_v4_rr1", 11.68, 0.72, -12, 3.79, 0.003, 0.21),
    ]:
        x = tune(orchestra(name)[: frames(length * pitch)], pitch)
        add(track, start, peak(fade(x, attack, 1.54), level), 1, pan)
    wet = reflections(band(track, 52, 9200), 2.65, 0.36, 4180)
    write("bronze", peak(fade(wet, 0.16, 0.74), -2), 144)


if __name__ == "__main__":
    verify()
    arrange()
    fractures()
    bronze()
