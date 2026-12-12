"""Original cue for the second episode. Pitch numbers are concert MIDI notes."""

from functools import lru_cache

from studio import (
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
    write,
)

parts = {
    "bass": ("BKCtbss_SusNV_{}_v3_rr1", {43: "G0", 38: "D1", 36: "C1", 45: "A1"}, -0.10),
    "cello": ("susvib_{}_v3_1", {48: "C1", 43: "G1", 50: "D2", 57: "A2", 60: "C3"}, 0.26),
    "alto": ("ViolaEns_susvib_{}_v1_1", {55: "G2", 62: "D3", 69: "A3"}, -0.33),
    "horn": ("MOHorn_sus_{}_v2_1", {43: "G1", 50: "D2", 57: "A2", 60: "C3"}, -0.22),
    "bow": ("spic_{}_v1_RR1", {43: "G1", 50: "D2", 57: "A2"}, 0.12),
}
score = bed(72)
zither = bed(72)


@lru_cache(maxsize=40)
def note(part, midi):
    path, pitches, pan = parts[part]
    root = min(pitches, key=lambda k: abs(k - midi))
    sample = take("vsco/" + path.format(pitches[root]) + ".wav")
    x = tune(sample, 2 ** ((midi - root) / 12))
    return band(x, 32, 10500), pan


def string(part, start, duration, midi, level, attack=0.38, release=0.64):
    source, pan = note(part, midi)
    x = source[: frames(duration)]
    add(score, start, fade(x, attack, release), db(level) / rms(x), pan)


def pluck(t, midi, level):
    # Two separately recorded strings with different attacks and decay.
    if midi < 54:
        x, pitch = field(847157, 7.397), 130.0
    else:
        x, pitch = field(847157, 0.021, 7.28), 218.5
    y = tune(x, 440 * 2 ** ((midi - 69) / 12) / pitch)
    voice = band(fade(y, 0.004, 0.68), 78, 7400)
    add(zither, t, peak(voice, level), 1.0, -0.16 if midi < 54 else 0.22)


def arrange():
    # Negative space before the first drum strike. The zither answers the flags.
    for t, midi, gain in [
        (0.48, 50, -13),
        (3.18, 57, -18),
        (4.73, 60, -21),
        (11.82, 57, -16),
        (13.43, 55, -21),
        (15.38, 50, -14),
        (18.67, 53, -18),
        (19.39, 55, -22),
        (21.1, 57, -17),
        (25.64, 62, -18),
        (28.34, 60, -18),
        (30.12, 55, -15),
        (43.14, 50, -13),
        (45.62, 57, -20),
        (47.16, 60, -15),
        (48.33, 62, -19),
        (54.74, 65, -18),
        (55.54, 62, -15),
        (62.74, 57, -16),
        (66.29, 50, -13),
    ]:
        pluck(t, midi, gain)

    for row in [
        ("bass", 0.32, 7.85, 38, -26, 1.9, 1.64),
        ("cello", 1.65, 6.64, 45, -31, 2.1, 1.4),
        ("alto", 3.67, 4.53, 62, -36, 1.66, 1.63),
        ("horn", 4.32, 3.97, 50, -29, 1.27, 1.27),
        ("bass", 12, 6, 38, -34, 2, 1),
        ("cello", 15.65, 6.66, 45, -35, 2.3, 1.58),
        ("alto", 19.28, 5.26, 57, -34, 2.1, 1.42),
        ("bass", 20.84, 6.72, 34, -27, 2.17, 0.94),
        ("bass", 26.7, 4.68, 36, -26),
        ("cello", 21.1, 6.43, 53, -29, 1.72, 1.21),
        ("cello", 26.59, 4.7, 55, -30),
        ("horn", 22.05, 3.55, 50, -28, 1.05),
        ("horn", 25, 2.26, 53, -29),
        ("horn", 26.84, 3.81, 55, -29),
        ("alto", 23.12, 4.23, 62, -34),
        ("bass", 30.3, 5.4, 38, -28),
        ("bass", 35, 4.51, 34, -28),
        ("bass", 39, 4.07, 36, -28),
        ("horn", 31, 4.62, 45, -33),
        ("horn", 34.82, 4.8, 46, -31),
        ("horn", 38.91, 4.2, 48, -29),
        ("cello", 39.28, 3.82, 55, -33),
        ("alto", 43.54, 6.68, 57, -37, 2.5, 1.75),
        ("bass", 46.21, 7.62, 38, -25, 2, 0.84),
        ("bass", 53.03, 4.9, 34, -25),
        ("bass", 57.2, 4.79, 36, -24),
        ("bass", 61.2, 5.2, 38, -26),
        ("cello", 47.14, 6.57, 45, -27, 1.86),
        ("cello", 52.92, 5.2, 53, -28),
        ("cello", 56.95, 5, 55, -28),
        ("cello", 61.17, 5.49, 50, -27, 0.67, 1.3),
        ("alto", 48.32, 5.54, 65, -35, 1.8),
        ("alto", 53.13, 4.84, 62, -32),
        ("alto", 57.16, 4.74, 67, -33),
        ("alto", 61.15, 5.71, 69, -34, 0.72, 1.9),
        ("horn", 48.17, 3.41, 50, -27, 1.13),
        ("horn", 51.01, 2.44, 57, -27),
        ("horn", 52.97, 3.32, 58, -26),
        ("horn", 55.76, 1.9, 57, -28),
        ("horn", 57.13, 2.9, 55, -26),
        ("horn", 59.5, 2.13, 48, -27),
        ("horn", 61.17, 5.27, 50, -26, 0.47, 1.5),
        ("bass", 66, 5.74, 38, -36, 1.15, 2),
    ]:
        string(*row)

    # Bows accelerate into the riders. Release the pulse on the cut to the array.
    for bar, root in enumerate([38, 38, 38, 34, 34, 36, 36]):
        for off, semitones, level in [
            (0, 0, -30),
            (0.72, 7, -34),
            (0.99, 12, -33),
            (1.51, 7, -33),
        ]:
            string("bow", 28.98 + bar * 2 + off, 1.16, root + semitones, level, 0.006, 0.36)
    wet = reflections(score, 3.55, 0.36, 5000) + reflections(zither, 4.45, 0.46, 5900)
    # Preserve dynamics and reserve headroom for the foreground Foley.
    write("score", peak(fade(wet, 0.22, 2.17), -4), 224)


if __name__ == "__main__":
    arrange()
