"""Workout -> a .fit workout file, for copying onto the watch over USB.

Copy the files into GARMIN/NewFiles on the watch (OpenMTP on a Mac). The watch
imports them on unplug and lists them under Training > Workouts.
"""

from __future__ import annotations

import datetime
from pathlib import Path

from fit_tool.fit_file_builder import FitFileBuilder
from fit_tool.profile import profile_type as pt
from fit_tool.profile.messages.file_id_message import FileIdMessage
from fit_tool.profile.messages.workout_message import WorkoutMessage
from fit_tool.profile.messages.workout_step_message import WorkoutStepMessage

from .steps import Repeat, Step, Workout

SPORT = {
    "swim": (pt.Sport.SWIMMING, pt.SubSport.LAP_SWIMMING),
    "bike": (pt.Sport.CYCLING, pt.SubSport.GENERIC),
    "run": (pt.Sport.RUNNING, pt.SubSport.GENERIC),
    "strength": (pt.Sport.TRAINING, pt.SubSport.STRENGTH_TRAINING),
}
INTENSITY = {
    "warmup": pt.Intensity.WARMUP,
    "interval": pt.Intensity.ACTIVE,
    "recovery": pt.Intensity.RECOVERY,
    "rest": pt.Intensity.REST,
    "cooldown": pt.Intensity.COOLDOWN,
}


def _exercise(cat: str, name: str) -> tuple[int, int]:
    category = pt.ExerciseCategory[cat]
    enum = getattr(pt, "".join(p.capitalize() for p in cat.split("_")) + "ExerciseName")
    return category.value, enum[name].value


def _step(st: Step) -> WorkoutStepMessage:
    m = WorkoutStepMessage()
    if st.note:
        m.workout_step_name = st.note[:50]
    m.intensity = INTENSITY[st.kind]
    if st.end == "time":
        m.duration_type = pt.WorkoutStepDuration.TIME
        m.duration_time = float(st.value)
    elif st.end == "distance":
        m.duration_type = pt.WorkoutStepDuration.DISTANCE
        m.duration_distance = float(st.value)
    elif st.end == "reps":
        m.duration_type = pt.WorkoutStepDuration.REPS
        m.duration_reps = int(st.value)
    else:
        m.duration_type = pt.WorkoutStepDuration.OPEN
    if st.hr_zone:
        m.target_type = pt.WorkoutStepTarget.HEART_RATE
        m.target_hr_zone = st.hr_zone
    else:
        m.target_type = pt.WorkoutStepTarget.OPEN
    if st.exercise:
        m.exercise_category, m.exercise_name = _exercise(*st.exercise)
    return m


def _flatten(steps: list[Step | Repeat], out: list[WorkoutStepMessage]) -> None:
    for st in steps:
        if isinstance(st, Repeat):
            first = len(out)
            _flatten(st.steps, out)
            r = WorkoutStepMessage()
            r.duration_type = pt.WorkoutStepDuration.REPEAT_UNTIL_STEPS_CMPLT
            r.duration_step = first
            r.target_repeat_steps = st.times
            out.append(r)
        else:
            out.append(_step(st))


def write_fit(w: Workout, folder: Path, pool_m: int = 25) -> Path:
    fid = FileIdMessage()
    fid.type = pt.FileType.WORKOUT
    fid.manufacturer = pt.Manufacturer.DEVELOPMENT.value
    fid.product = 0
    fid.time_created = round(datetime.datetime.now().timestamp() * 1000)
    fid.serial_number = abs(hash(w.name)) % 0xFFFFFFFF

    steps: list[WorkoutStepMessage] = []
    _flatten(w.steps, steps)
    for i, s in enumerate(steps):
        s.message_index = i

    wm = WorkoutMessage()
    wm.workout_name = w.name
    wm.sport, wm.sub_sport = SPORT[w.sport]
    wm.num_valid_steps = len(steps)
    if w.sport == "swim":
        wm.pool_length = float(pool_m)
        wm.pool_length_unit = pt.DisplayMeasure.METRIC

    b = FitFileBuilder(auto_define=True, min_string_size=50)
    b.add(fid)
    b.add(wm)
    b.add_all(steps)
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{w.date}_{w.sid}.fit"
    b.build().to_file(str(path))
    return path
