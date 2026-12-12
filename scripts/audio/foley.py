"""Bake repeatable acoustic sounds in local time, including overlap at loop seams."""

import numpy as np
from studio import (
    add,
    band,
    bed,
    blend,
    fade,
    field,
    frames,
    peak,
    reflections,
    take,
    tune,
    write,
)


def drums():
    hits = bed(8)
    # Strike, skin, and deeper shell. Vary the second hand independently.
    for i, (vel, rate, start, rr) in enumerate(
        [
            (1.0, 1.0, 0.0, "v7_rr1"),
            (0.72, 0.988, 1.138, "v6_rr1"),
            (0.87, 1.015, 0.548, "v7_rr2"),
            (0.62, 1.003, 1.138, "v6_rr2"),
        ]
    ):
        body = take(f"vsco/BDrumNewhit_{rr}_Sum.wav")
        skin = field(261468, start, start + 0.505)
        attack = field(491278, 7.991)
        hit = bed(3.65)
        add(hit, 0.003, peak(tune(attack, 0.905 * rate)), 0.91)
        add(hit, 0.004, peak(tune(fade(skin, 0.001, 0.14), 0.81 * rate)), 0.69)
        add(hit, 0.011, peak(tune(body, 0.642 * rate)), 0.88)
        hit = band(hit, 26, 15500)
        hit = peak(hit + 0.40 * band(hit, 780, 10200))
        # Short reflections from the drum platform and the hall behind it.
        echoes = bed(3.65)
        for dt, gain, pan in [
            (0.041, 0.15, -0.52),
            (0.078, 0.118, 0.45),
            (0.146, 0.088, -0.21),
            (0.37, 0.047, 0.61),
        ]:
            add(echoes, dt, band(hit, 80, 3600), gain, pan)
        hit = reflections(hit + echoes, 3.15, 0.30, 3400)
        add(hits, 2 * i, peak(fade(hit, 0.003, 0.42)), vel, loop=True)
    write("drum", peak(hits, -1.5), 256)


def air():
    wind = blend(field(688899, 8, 15.5), field(688899, 31.3, 45.8), 2.0)
    wind = blend(wind, field(688899, 6, 8), 2.0)
    write("wind", peak(band(wind, 62, 6400), -3), 160)
    cloth = blend(field(701647, 1.6, 13.6), field(701647, 0.2, 1.6), 1.4)
    cloth = band(cloth, 85, 11600)
    write("banner", peak(cloth, -2), 160)
    sleeves = [
        band(field(495390, t, t + 0.58), 95, 12500) for t in (0, 1.41, 2.81, 3.97, 5.10, 6.22)
    ]
    demo = bed(12)
    for i, (delta, pan) in enumerate(
        [(0, -0.45), (3, 0.45), (6, -0.45), (6.87, 0), (9, 0.45), (9.87, 0)]
    ):
        add(
            demo,
            delta + 0.02,
            peak(fade(tune(sleeves[i], 0.85), 0.016, 0.1)),
            0.74 if not pan else 1,
            pan,
        )
    write("sleeves", peak(demo, -2), 160)
    # A distributed rustle as nearby groups read and relay flags.
    rng = np.random.default_rng(138)
    ranks = bed(8 * 1.19)
    for stage in range(8):
        for j in range(17):
            t = 1.19 * stage + (0.65 if j % 3 == 0 else 0) + rng.normal(0, 0.125)
            move = tune(sleeves[rng.integers(6)], rng.uniform(0.72, 1.19))
            add(
                ranks,
                t,
                peak(fade(move, 0.01, 0.08)),
                rng.uniform(0.25, 0.85),
                rng.uniform(-0.92, 0.92),
                True,
            )
    add(ranks, 0, peak(cloth[: len(ranks)]), 0.95)
    write("relay", peak(fade(ranks, 0.007, 0.007), -2), 192)


def horses():
    horse = bed(0.504 * 16)
    main = band(field(577267), 66, 5600)
    hoof = band(field(175356), 105, 9000)
    rng = np.random.default_rng(608)
    # Contact phases and initial phase match courier-gait.ts. Each planted
    # foot has its own weight and its own sample of actual hoof and grit.
    for stride in range(16):
        for leg, phase in enumerate([0, 0.139, 0.34, 0.479]):
            hit = 0.504 * (stride + phase - 0.21)
            t = rng.choice([25.052, 25.691, 26.919, 27.830, 28.156, 28.827])
            tap = rng.choice([1.219, 1.643, 2.422, 3.032, 3.818])
            a = tune(main[frames(t - 0.032) : frames(t + 0.162)], rng.uniform(0.77, 0.95))
            b = tune(hoof[frames(tap - 0.017) : frames(tap + 0.115)], rng.uniform(0.69, 0.85))
            weight = [0.80, 0.68, 0.93, 1.0][leg] * rng.uniform(0.80, 1.0)
            add(horse, hit - 0.024, peak(fade(a, 0.004, 0.056)), weight, (-1) ** leg * 0.12, True)
            add(
                horse,
                hit - 0.005,
                peak(fade(b, 0.003, 0.06)),
                weight * 0.21,
                (-1) ** leg * 0.09,
                True,
            )
    steps = band(field(527430, 3, 7.6), 92, 9000)
    rolling = blend(steps, field(527430, 2.1, 3), 0.9)
    # Interleave a second, quieter group to keep air between the transients.
    for i in range(2):
        add(horse, i * 4.032, peak(fade(rolling, 0.3, 0.36)), 0.44, (-1) ** i * 0.6, True)
    write("hooves", peak(horse, -2), 224)
    # The pack crosses the microphone around 8.2 s. Leave breathing space
    # on either side so the movement of the lead horse remains audible.
    pack = band(field(527430, 0, 16), 52, 12500)
    pack = np.tanh(peak(pack) * 1.6)
    write("pass", peak(fade(pack, 1.2, 1.7), -3), 224)
    breath = bed(13)
    for t, start, end in [(1.7, 0.056, 0.935), (8.61, 7.60, 8.41)]:
        add(
            breath,
            t,
            peak(band(fade(field(538697, start, end), 0.046, 0.1), 90, 11000)),
            0.79,
            0.10,
        )
    write("breath", peak(breath, -3), 128)


def prepare():
    drums()
    air()
    horses()


if __name__ == "__main__":
    prepare()
