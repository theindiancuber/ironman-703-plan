"""Daily Garmin health and fitness metrics -> rows for garmin_daily, garmin_fitness and garmin_body.

A Garmin request that fails leaves its columns out of the row, so stored values are kept.
"""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path


def get(obj, *path):
    for p in path:
        obj = obj.get(p) if isinstance(obj, dict) else None
    return obj


def whole(v):
    return None if v is None else round(v)


def pos(v):  # Garmin uses -1 and -2 for "not measured"
    return None if v is None or v < 0 else round(v)


def tidy(v):  # 53.0 -> 53, so it fits integer columns
    if isinstance(v, float):
        return int(v) if v.is_integer() else round(v, 2)
    return v


def word(v):
    return None if v in (None, "", "NONE") else v


def utc(ms):
    return dt.datetime.fromtimestamp(ms / 1000, dt.timezone.utc).isoformat() if ms else None


def hrv_cols(d, date):
    h = get(d, "hrvSummary") or {}
    return {
        "hrv_overnight_ms": h.get("lastNightAvg"), "hrv_weekly_avg_ms": h.get("weeklyAvg"),
        "hrv_5min_high_ms": h.get("lastNight5MinHigh"), "hrv_status": word(h.get("status")),
        "hrv_baseline_low_ms": get(h, "baseline", "balancedLow"), "hrv_baseline_high_ms": get(h, "baseline", "balancedUpper"),
    }


def sleep_cols(d, date):
    s = get(d, "dailySleepDTO") or {}
    return {
        "sleep_s": s.get("sleepTimeSeconds"), "sleep_score": get(s, "sleepScores", "overall", "value"),
        "sleep_deep_s": s.get("deepSleepSeconds"), "sleep_light_s": s.get("lightSleepSeconds"),
        "sleep_rem_s": s.get("remSleepSeconds"), "sleep_awake_s": s.get("awakeSleepSeconds"), "nap_s": s.get("napTimeSeconds"),
        "sleep_need_min": get(s, "sleepNeed", "actual"),
        "sleep_start": utc(s.get("sleepStartTimestampGMT")), "sleep_end": utc(s.get("sleepEndTimestampGMT")),
        "respiration_sleep_avg": s.get("averageRespirationValue"), "spo2_sleep_avg": s.get("averageSpO2Value"),
    }


def readiness_cols(d, date):
    rs = sorted((r for r in d or [] if r.get("calendarDate") == date), key=lambda r: r.get("timestamp") or "")
    last = rs[-1] if rs else {}
    woke = next((r for r in rs if r.get("inputContext") == "AFTER_WAKEUP_RESET"), {})
    return {
        "readiness_morning": woke.get("score"), "readiness_latest": last.get("score"),
        "readiness_level": word(last.get("level")), "readiness_feedback": word(last.get("feedbackShort")),
        "recovery_time_min": last.get("recoveryTime"),
    }


def status_cols(d, date):
    devices = (get(d, "mostRecentTrainingStatus", "latestTrainingStatusData") or {}).values()
    # Garmin answers with its latest status, which can be from an earlier day.
    s = next((x for x in sorted(devices, key=lambda x: not x.get("primaryTrainingDevice")) if x.get("calendarDate") == date), {})
    a = s.get("acuteTrainingLoadDTO") or {}
    return {
        "training_status": word(s.get("trainingStatusFeedbackPhrase")),
        "acute_load": a.get("dailyTrainingLoadAcute"), "chronic_load": a.get("dailyTrainingLoadChronic"),
        "load_ratio": a.get("dailyAcuteChronicWorkloadRatio"), "load_ratio_status": word(a.get("acwrStatus")),
        "optimal_load_min": a.get("minTrainingLoadChronic"), "optimal_load_max": a.get("maxTrainingLoadChronic"),
    }


def summary_cols(d, date):
    s = d or {}
    return {
        "resting_hr": s.get("restingHeartRate"), "resting_hr_7d_avg": s.get("lastSevenDaysAvgRestingHeartRate"),
        "min_hr": s.get("minHeartRate"), "max_hr": s.get("maxHeartRate"),
        "body_battery_high": s.get("bodyBatteryHighestValue"), "body_battery_low": s.get("bodyBatteryLowestValue"),
        "body_battery_wake": s.get("bodyBatteryAtWakeTime"), "body_battery_latest": s.get("bodyBatteryMostRecentValue"),
        "body_battery_charged": s.get("bodyBatteryChargedValue"), "body_battery_drained": s.get("bodyBatteryDrainedValue"),
        "stress_avg": pos(s.get("averageStressLevel")), "stress_max": pos(s.get("maxStressLevel")),
        "stress_rest_s": s.get("restStressDuration"), "stress_low_s": s.get("lowStressDuration"),
        "stress_medium_s": s.get("mediumStressDuration"), "stress_high_s": s.get("highStressDuration"),
        "respiration_waking_avg": pos(s.get("avgWakingRespirationValue")),
        "respiration_low": pos(s.get("lowestRespirationValue")), "respiration_high": pos(s.get("highestRespirationValue")),
        "spo2_avg": s.get("averageSpo2"), "spo2_low": s.get("lowestSpo2"),
        "steps": s.get("totalSteps"), "step_goal": s.get("dailyStepGoal"), "distance_m": whole(s.get("totalDistanceMeters")),
        "floors_up": s.get("floorsAscended"), "active_kcal": whole(s.get("activeKilocalories")), "total_kcal": whole(s.get("totalKilocalories")),
        "intensity_moderate_min": s.get("moderateIntensityMinutes"), "intensity_vigorous_min": s.get("vigorousIntensityMinutes"),
    }


DAILY = [
    ("get_hrv_data", hrv_cols), ("get_sleep_data", sleep_cols), ("get_training_readiness", readiness_cols),
    ("get_training_status", status_cols), ("get_user_summary", summary_cols),
]
# Set by Garmin even on days the watch wasn't worn, so they don't count as data.
NOT_DATA = {"step_goal", "total_kcal"}


def vo2_rows(d):
    for x in d or []:
        run, bike = x.get("generic") or {}, x.get("cycling") or {}
        if run.get("calendarDate"):
            yield run["calendarDate"], {"vo2max_run": run.get("vo2MaxPreciseValue") or run.get("vo2MaxValue"), "vo2max_run_source": run.get("sport")}
        if bike.get("calendarDate"):
            yield bike["calendarDate"], {"vo2max_bike": bike.get("vo2MaxPreciseValue") or bike.get("vo2MaxValue")}


def endurance_rows(d):
    for date, g in (get(d, "groupMap") or {}).items():
        yield date, {"endurance_score": whole(g.get("groupAverage"))}
    now = get(d, "enduranceScoreDTO") or {}
    if now.get("calendarDate"):
        yield now["calendarDate"], {"endurance_score": now.get("overallScore")}


def hill_rows(d):
    for x in get(d, "hillScoreDTOList") or []:
        yield x["calendarDate"], {
            "hill_score": x.get("overallScore"), "hill_strength_score": x.get("strengthScore"), "hill_endurance_score": x.get("enduranceScore"),
        }


def threshold_rows(d):
    for x in get(d, "heart_rate") or []:
        # Before Garmin has a real estimate it can log a placeholder.
        if x.get("series") == "running" and 90 <= (x.get("value") or 0) <= 215:
            yield x["until"], {"lt_hr": round(x["value"])}
    for x in get(d, "speed") or []:
        v = x.get("value") or 0
        v = v * 10 if v < 1 else v  # Garmin gives this speed in tens of m/s
        if x.get("series") == "running" and 1.4 <= v <= 7:
            yield x["until"], {"lt_pace_s_per_km": round(1000 / v)}


def race_rows(d):
    for x in d or []:
        yield x["calendarDate"], {
            "race_5k_s": x.get("time5K"), "race_10k_s": x.get("time10K"),
            "race_half_s": x.get("timeHalfMarathon"), "race_marathon_s": x.get("timeMarathon"),
        }


def body_rows(d):
    kg = lambda g: None if g is None else round(g / 1000, 2)
    # Oldest first, so the last weigh-in of a day wins.
    for x in sorted(get(d, "dateWeightList") or [], key=lambda x: x.get("timestampGMT") or 0):
        yield x["calendarDate"], {
            "weight_kg": kg(x.get("weight")), "bmi": None if x.get("bmi") is None else round(x["bmi"], 1),
            "body_fat_pct": x.get("bodyFat"), "body_water_pct": x.get("bodyWater"),
            "muscle_mass_kg": kg(x.get("muscleMass")), "bone_mass_kg": kg(x.get("boneMass")), "source": x.get("sourceType"),
        }


RANGES = [
    ("garmin_fitness", "get_max_metrics_range", (), {}, vo2_rows),
    ("garmin_fitness", "get_endurance_score", ("daily",), {}, endurance_rows),
    ("garmin_fitness", "get_hill_score", (), {}, hill_rows),
    ("garmin_fitness", "get_race_predictions", ("daily",), {}, race_rows),
    ("garmin_body", "get_body_composition", (), {}, body_rows),
]


def collect(g, start: dt.date, end: dt.date) -> tuple[dict[str, list[dict]], list[str]]:
    """Rows per table for start..end, and what failed."""
    from garminconnect import GarminConnectTooManyRequestsError

    rows: dict[str, dict[str, dict]] = {"garmin_daily": {}, "garmin_fitness": {}, "garmin_body": {}}
    errors: list[str] = []

    def attempt(label, fn):
        try:
            fn()
        except GarminConnectTooManyRequestsError:
            raise
        except Exception as e:  # one missing metric shouldn't stop the rest
            errors.append(f"{label}: {type(e).__name__} {str(e)[:100]}")

    def add(table, pairs):
        for date, cols in list(pairs):
            if start.isoformat() <= date <= end.isoformat():
                rows[table].setdefault(date, {}).update(cols)

    # Fitness numbers can be dated a few days back, so always look at a week or more.
    first = min(start, end - dt.timedelta(days=6))
    a, b = first.isoformat(), end.isoformat()
    try:
        for ago in range((end - start).days + 1):  # newest first, in case Garmin cuts us off
            date = (end - dt.timedelta(days=ago)).isoformat()
            for method, cols in DAILY:
                attempt(f"{date} {method}", lambda: add("garmin_daily", [(date, cols(getattr(g, method)(date), date))]))
        start = first
        for table, method, extra, kw, fn in RANGES:
            attempt(method, lambda: add(table, fn(getattr(g, method)(a, b, *extra, **kw))))
        attempt("get_lactate_threshold", lambda: add(
            "garmin_fitness", threshold_rows(g.get_lactate_threshold(latest=False, start_date=a, end_date=b))))
    except GarminConnectTooManyRequestsError:
        errors.append("Garmin is limiting requests; the rest will come on a later run")

    out = {}
    for table, by_date in rows.items():
        out[table] = [{"date": d, **{k: tidy(v) for k, v in c.items()}} for d, c in sorted(by_date.items())
                      if any(v is not None and k not in NOT_DATA for k, v in c.items())]
    return out, errors


def catch_up_start(state: Path, start: dt.date, end: dt.date) -> dt.date:
    """Go back to the last complete run if the Mac was off for a while (30 days at most)."""
    try:
        last = dt.date.fromisoformat(json.loads(state.read_text())["complete_through"])
    except Exception:
        return start
    return max(min(start, last - dt.timedelta(days=1)), end - dt.timedelta(days=29))
