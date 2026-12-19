"""Turns a plan session (from the site's plan.json) into structured watch steps.

The plan describes each session in short text items, e.g.
("Main set", "8 × 25 m, smooth and relaxed. Rest 20–30 s."). This module
reads those items and builds a small step tree that both the Garmin Connect
upload and the FIT file writer understand.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Literal

Kind = Literal["warmup", "interval", "recovery", "rest", "cooldown"]
End = Literal["time", "distance", "reps", "lap"]


@dataclass
class Step:
    kind: Kind
    end: End
    value: float = 0  # seconds, metres or reps
    note: str = ""
    hr_zone: int | None = None
    exercise: tuple[str, str] | None = None  # (category, exercise name) for strength


@dataclass
class Repeat:
    times: int
    steps: list[Step]


@dataclass
class Workout:
    date: str
    sid: str
    sport: Literal["swim", "bike", "run", "strength"]
    name: str
    minutes: int
    steps: list[Step | Repeat] = field(default_factory=list)


NUM = r"(\d[\d,]*)"
REPS_DIST = re.compile(NUM + r" × " + NUM + r" m")
REPS_TIME = re.compile(r"(\d+) × (\d+) (s|min)\b")
DIST = re.compile(NUM + r" m\b")
MINS = re.compile(r"(\d+) min\b")
REST = re.compile(r"Rest (\d+)(?:–\d+)? s")
RATIO = re.compile(r"(\d+) min (?:jog|run), (\d+) min walk")
EXTRA = re.compile(r"\+ " + NUM + r" m easy")


def n(s: str) -> int:
    return int(s.replace(",", ""))


def short(text: str, limit: int = 60) -> str:
    """Watch screens are small: keep the first sentence, trimmed."""
    first = text.split(". ")[0].rstrip(".")
    return first if len(first) <= limit else first[: limit - 1] + "…"


def name_for(date: str, title: str) -> str:
    # The date is in the name so re-runs can find and replace their own workouts.
    return f"70.3 {date[5:]} {title}"[:60]


# ---------------------------------------------------------------- swim
def swim(date: str, s: dict) -> Workout:
    w = Workout(date, s["sid"], "swim", name_for(date, s["t"]), s["min"])
    for label, text in s["items"]:
        low = label.lower()
        if "warm" in low or "cool" in low:
            m = DIST.search(text)
            if m:
                w.steps.append(Step("warmup" if "warm" in low else "cooldown", "distance", n(m[1]), short(text)))
            continue
        reps = REPS_DIST.search(text)
        if reps:
            rest = REST.search(text)
            body = [Step("interval", "distance", n(reps[2]), f"{label}: {short(text, 40)}")]
            if rest:
                body.append(Step("rest", "time", int(rest[1])))
            w.steps.append(Repeat(n(reps[1]), body))
            extra = EXTRA.search(text)
            if extra:
                w.steps.append(Step("recovery", "distance", n(extra[1]), "Easy"))
            continue
        m = DIST.search(text)
        if m:
            w.steps.append(Step("interval", "distance", n(m[1]), f"{label}: {short(text, 40)}"))
    return w


# ---------------------------------------------------------------- bike
def bike(date: str, s: dict) -> Workout:
    w = Workout(date, s["sid"], "bike", name_for(date, s["t"]), s["min"])
    items = dict(s["items"])
    total = s["min"] * 60

    if "Long ride" in items:  # Saturday: long Zone 2 ride, maybe a race-effort finish
        ride = n(MINS.search(items["Long ride"])[1]) * 60
        if "race rehearsal" in items["Long ride"]:
            w.steps += [
                Step("warmup", "time", 3600, "First hour easy", hr_zone=2),
                Step("interval", "time", 5400, "70.3 race effort, 7/10"),
                Step("cooldown", "time", max(ride - 9000, 300), "Easy", hr_zone=2),
            ]
        elif "Race-effort finish" in items:
            w.steps += [
                Step("interval", "time", ride - 1800, "Zone 2, conversational", hr_zone=2),
                Step("interval", "time", 1800, "70.3 race effort, 7/10"),
            ]
        else:
            w.steps.append(Step("interval", "time", ride, "Zone 2, conversational", hr_zone=2))
        w.minutes = ride // 60
        return w

    if "Easy spin" in items and "Pickups" not in items:  # race-week shakeout
        m = MINS.search(items["Easy spin"])
        w.steps.append(Step("interval", "time", n(m[1]) * 60, short(items["Easy spin"])))
        w.minutes = n(m[1])
        return w

    if "Pickups" in items:  # Restart weeks: easy spin with pickups in the second half
        p = REPS_TIME.search(items["Pickups"])
        reps, secs = int(p[1]), int(p[2]) * (60 if p[3] == "min" else 1)
        block = reps * (secs + 90)
        w.steps += [
            Step("warmup", "time", max(total - block - 300, 300), "Easy, conversational"),
            Repeat(reps, [Step("interval", "time", secs, "A bit harder"), Step("recovery", "time", 90, "Easy")]),
            Step("cooldown", "time", 300, "Easy"),
        ]
        return w

    # Tuesday interval block: warm-up, N × X, rest between, cool-down to the end.
    warm = 600
    set_label = next(k for k in items if REPS_TIME.match(k))
    m = REPS_TIME.match(set_label)
    reps, work = int(m[1]), int(m[2]) * 60
    rest = n(MINS.search(items.get("Between reps", "3 min"))[1]) * 60
    used = warm + reps * work + (reps - 1) * rest
    w.steps += [
        Step("warmup", "time", warm, "Easy, building"),
        Repeat(reps, [Step("interval", "time", work, short(items[set_label], 50)), Step("recovery", "time", rest, "Easy")]),
        Step("cooldown", "time", total - used, "Easy") if total - used >= 120 else Step("cooldown", "lap", 0, "Easy, press lap when done"),
    ]
    return w


# ---------------------------------------------------------------- run
def run(date: str, s: dict, minutes: int | None = None, title: str | None = None, sid: str | None = None) -> Workout:
    minutes = minutes or s["min"]
    w = Workout(date, sid or s["sid"], "run", name_for(date, title or s["t"]), minutes)
    text = " ".join(t for _, t in s["items"])
    r = RATIO.search(text)
    if not r:
        w.steps.append(Step("interval", "time", minutes * 60, "Easy, conversational"))
        return w
    on, off = int(r[1]), int(r[2])
    times = max(1, minutes // (on + off))
    w.steps.append(Repeat(times, [Step("interval", "time", on * 60, "Run, easy"), Step("recovery", "time", off * 60, "Walk")]))
    left = minutes - times * (on + off)
    if left:
        w.steps.append(Step("cooldown", "time", left * 60, "Easy"))
    if "Race-effort finish" in dict(s["items"]):
        w.steps[0].steps[0].note = "Run; last 15 min at 70.3 effort"
    return w


# ---------------------------------------------------------------- strength
# Plan exercise -> Garmin exercise (category, name). Names checked against
# garminconnect.exercises and the FIT profile.
EXERCISES = {
    "Goblet squat": ("SQUAT", "GOBLET_SQUAT"),
    "Romanian deadlift": ("DEADLIFT", "ROMANIAN_DEADLIFT"),
    "Dumbbell bench press": ("BENCH_PRESS", "DUMBBELL_BENCH_PRESS"),
    "Lat pulldown": ("PULL_UP", "LAT_PULLDOWN"),
    "Dumbbell shoulder press": ("SHOULDER_PRESS", "DUMBBELL_SHOULDER_PRESS"),
    "One-arm dumbbell row": ("ROW", "DUMBBELL_ROW"),
    "Split squat": ("SQUAT", "DUMBBELL_SPLIT_SQUAT"),
    "Calf raises": ("CALF_RAISE", "STANDING_CALF_RAISE"),
    "Plank": ("PLANK", "PLANK"),
}
SETS = re.compile(r"(\d+) × (\d+)(?:–(\d+))?(?: (s)\b)?")


def strength(date: str, s: dict) -> Workout:
    w = Workout(date, s["sid"], "strength", name_for(date, s["t"]), s["min"])
    for label, text in s["items"]:
        ex = next((v for k, v in EXERCISES.items() if label.startswith(k)), None)
        m = SETS.search(text)
        if not ex or not m:
            continue
        sets, lo, hi, timed = int(m[1]), int(m[2]), int(m[3] or m[2]), m[4]
        note = short(label, 40)
        if timed:  # plank: hold for the top of the range
            work = Step("interval", "time", hi, note, exercise=ex)
        else:  # reps: aim for the top of the range, the watch counts them
            work = Step("interval", "reps", hi, note, exercise=ex)
        w.steps.append(Repeat(sets, [work, Step("rest", "time", 60 if sets > 2 else 45)]))
    return w


def convert(date: str, s: dict) -> list[Workout]:
    """One plan session -> one or more watch workouts (a brick becomes ride + run)."""
    sport = s["sport"]
    if sport == "swim":
        return [swim(date, s)]
    if sport == "run":
        if date.endswith("05-02") and s["items"][0][0].startswith("If you're racing"):
            # Toronto half day: load the long-run option; racing uses the normal Run profile.
            return [run(date, {**s, "items": s["items"][1:]})]
        return [run(date, s)]
    if sport == "strength":
        return [strength(date, s)]
    if sport == "bike":
        out = [bike(date, s)]
        brick = dict(s["items"]).get("Brick run")
        if brick:
            mins = n(MINS.search(brick)[1])
            out.append(run(date, {**s, "items": [("Run/walk", brick)]}, mins, "Brick run", "brick"))
        return out
    return []  # race day, check-in: nothing to load


def total_seconds(steps: list[Step | Repeat]) -> int:
    t = 0
    for st in steps:
        if isinstance(st, Repeat):
            t += st.times * total_seconds(st.steps)
        elif st.end == "time":
            t += int(st.value)
    return t
