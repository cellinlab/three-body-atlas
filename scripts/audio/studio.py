"""Offline sample preparation. The website only reads the mixed stems."""

import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

RATE = 48000
BASE = Path(sys.argv[1])
OUTPUT = Path(__file__).resolve().parents[2] / "public/audio/qin"
OUTPUT.mkdir(exist_ok=True, parents=True)


def frames(seconds):
    return round(RATE * seconds)


def bed(seconds):
    return np.zeros((frames(seconds), 2), np.float32)


def db(level):
    return 10 ** (level / 20)


@lru_cache(maxsize=24)
def take(file):
    x, rate = sf.read(BASE / file, dtype="float32", always_2d=True)
    if rate != RATE:
        x = signal.resample_poly(x, RATE, rate, axis=0)
    return np.broadcast_to(x, (len(x), 2))


def field(index, start=0, end=None):
    return take(f"raw/{index}.mp3")[frames(start) : frames(end) if end else None]


def band(x, lo, hi):
    sos = signal.butter(2, [lo, hi], fs=RATE, btype="bandpass", output="sos")
    return signal.sosfilt(sos, x, axis=0).astype(np.float32)


def tune(x, speed):
    if speed == 1:
        return x
    # Preserve both channel phases while resampling.
    return signal.resample_poly(x, 1000, round(speed * 1000), axis=0)


def fade(x, attack, release):
    x = x.copy()
    for y, t in ((x, attack), (x[::-1], release)):
        n = min(len(y), frames(t))
        y[:n] *= np.sin(np.linspace(0, np.pi / 2, n))[:, None] ** 2
    return x


def peak(x, level=0):
    return x * (db(level) / np.max(np.abs(x)))


def rms(x):
    return np.sqrt(np.mean(x**2))


def add(dst, at, x, gain=1.0, pan=0.0, loop=False):
    start = frames(at)
    if loop:
        start %= len(dst)
        if start + len(x) > len(dst):
            add(dst, 0, x[len(dst) - start :], gain, pan)
    offset = max(-start, 0)
    n = min(len(dst) - start, len(x)) - offset
    if n <= 0:
        return
    left, right = gain * np.sqrt([1 - pan, 1 + pan])
    dst[start + offset : start + offset + n] += x[offset : offset + n] * [left, right]


def blend(a, b, length):
    n = frames(length)
    phase = np.linspace(0, np.pi / 2, n)[:, None]
    join = a[-n:] * np.cos(phase) + b[:n] * np.sin(phase)
    return np.concatenate([a[:-n], join, b[n:]]).astype(np.float32)


def reflections(x, tail, amount, cutoff):
    # Independent, decorrelated decays. The dry attack remains in front.
    seed = np.random.default_rng(615)
    wet = np.zeros_like(x)
    for side in range(2):
        t = np.arange(frames(tail)) / RATE
        ir = seed.normal(size=len(t)) * np.exp(-6.91 * t / tail)
        ir[: frames(0.034 + 0.006 * side)] = 0
        ir = band(ir, 46, cutoff)
        wet[:, side] = signal.oaconvolve(x[:, side], ir, mode="full")[: len(x)]
    return x + wet * (amount * rms(x) / rms(wet))


def write(name, x, bitrate=192):
    print(
        name,
        len(x) / RATE,
        f"seconds, peak {20 * np.log10(abs(x).max()):.2f} dB, rms {20 * np.log10(rms(x)):.2f} dB",
    )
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
            "title=人列计算机 · " + name,
            str(OUTPUT / (name + ".mp3")),
        ],
        input=x.astype("<f4").tobytes(),
        check=True,
    )
