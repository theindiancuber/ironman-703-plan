"""Workout -> the JSON that Garmin Connect's workout service accepts."""

from __future__ import annotations

from .steps import Repeat, Step, Workout, total_seconds

SPORT = {
    "swim": {"sportTypeId": 4, "sportTypeKey": "swimming", "displayOrder": 3},
    "bike": {"sportTypeId": 2, "sportTypeKey": "cycling", "displayOrder": 2},
    "run": {"sportTypeId": 1, "sportTypeKey": "running", "displayOrder": 1},
    "strength": {"sportTypeId": 5, "sportTypeKey": "strength_training", "displayOrder": 5},
}
STEP_TYPE = {"warmup": 1, "cooldown": 2, "interval": 3, "recovery": 4, "rest": 5}
END = {
    "lap": {"conditionTypeId": 1, "conditionTypeKey": "lap.button", "displayOrder": 1, "displayable": True},
    "time": {"conditionTypeId": 2, "conditionTypeKey": "time", "displayOrder": 2, "displayable": True},
    "distance": {"conditionTypeId": 3, "conditionTypeKey": "distance", "displayOrder": 3, "displayable": True},
    "reps": {"conditionTypeId": 10, "conditionTypeKey": "reps", "displayOrder": 10, "displayable": True},
}
NO_TARGET = {"workoutTargetTypeId": 1, "workoutTargetTypeKey": "no.target", "displayOrder": 1}
HR_ZONE = {"workoutTargetTypeId": 4, "workoutTargetTypeKey": "heart.rate.zone", "displayOrder": 4}
METRE = {"unitId": 1, "unitKey": "meter", "factor": 100.0}


def _steps(steps: list[Step | Repeat], order: list[int]) -> list[dict]:
    out = []
    for st in steps:
        order[0] += 1
        if isinstance(st, Repeat):
            out.append({
                "type": "RepeatGroupDTO",
                "stepOrder": order[0],
                "stepType": {"stepTypeId": 6, "stepTypeKey": "repeat", "displayOrder": 6},
                "numberOfIterations": st.times,
                "endCondition": {"conditionTypeId": 7, "conditionTypeKey": "iterations", "displayOrder": 7, "displayable": False},
                "endConditionValue": float(st.times),
                "smartRepeat": False,
                "skipLastRestStep": True,
                "workoutSteps": _steps(st.steps, order),
            })
            continue
        d = {
            "type": "ExecutableStepDTO",
            "stepOrder": order[0],
            "stepType": {"stepTypeId": STEP_TYPE[st.kind], "stepTypeKey": st.kind, "displayOrder": STEP_TYPE[st.kind]},
            "endCondition": END[st.end],
            "endConditionValue": float(st.value) if st.end != "lap" else None,
            "targetType": HR_ZONE if st.hr_zone else NO_TARGET,
        }
        if st.hr_zone:
            d["zoneNumber"] = st.hr_zone
        if st.note:
            d["description"] = st.note
        if st.exercise:
            d["category"], d["exerciseName"] = st.exercise
        if st.end == "distance":
            d["preferredEndConditionUnit"] = METRE
        out.append({k: v for k, v in d.items() if v is not None})
    return out


def to_garmin(w: Workout, pool_m: int = 25) -> dict:
    body = {
        "workoutName": w.name,
        "description": f"From the shared 70.3 Calgary plan, {w.date}.",
        "sportType": SPORT[w.sport],
        "estimatedDurationInSecs": max(total_seconds(w.steps), w.minutes * 60),
        "workoutSegments": [{"segmentOrder": 1, "sportType": SPORT[w.sport], "workoutSteps": _steps(w.steps, [0])}],
    }
    if w.sport == "swim":
        body["poolLength"] = float(pool_m)
        body["poolLengthUnit"] = METRE
    return body
