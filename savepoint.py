#!/usr/bin/env python3
"""SavePoint: what must the right to raise cover later, at a saved health rating, cost?

A customer starts healthy with a small cover. At fixed ages they may add cover at the
saved standard rating, whatever their health is by then. The insurer loses money when
someone whose health has worsened uses that right. This module prices that loss.

Method: a yearly Markov model of health classes, exact (no random sampling).
Cost at each window = P(alive, in class) x take-up x PV(true premium - standard premium).
The charge is the level yearly amount, paid up to the last window, that covers it.

ILLUSTRATIVE: rates come from term_life.py (placeholders). Class multipliers, transition
rates and take-up are assumptions. An actuary must replace all of them.
"""
from __future__ import annotations

from dataclasses import dataclass, replace

from term_life import DISCOUNT_RATE, EXPENSE_LOADING, SELECTION_FACTOR, _gross, _net_premium, base_qx

END_AGE = 65
# Health class -> relative mortality. "raised" is close to the slide example (2.43x).
CLASSES = {"standard": 1.0, "slightly raised": 1.3, "raised": 2.4, "would be postponed": 6.0}
RR = list(CLASSES.values())


@dataclass(frozen=True)
class Design:
    start_age: int = 23
    starter_cover: float = 1_000_000
    windows: tuple = (33,)                 # ages at which cover may be raised
    step_cover: float = 9_000_000          # added at each window: Rs 10 lakh -> Rs 1 crore
    worsen: tuple = (0.03, 0.05, 0.03)     # yearly chance of moving one class down
    takeup: tuple = (0.40, 0.60, 0.80, 0.95)  # by class: worse health, more likely to use it

    def __post_init__(self):
        if not self.windows or min(self.windows) <= self.start_age or max(self.windows) >= END_AGE:
            raise ValueError("windows must fall between start_age and END_AGE")


def _q(age, rr):
    return min(base_qx(min(age, 65))[0] / 1000 * SELECTION_FACTOR * rr, 0.95)


def _annuity(age, term, rr):
    alive, total = 1.0, 0.0
    for t in range(term):
        total += alive / (1 + DISCOUNT_RATE) ** t
        alive *= 1 - _q(age + t, rr)
    return total


def shortfall(cover, age, rr):
    """PV of premium the insurer misses by charging the standard rating instead of rr."""
    term = END_AGE - age
    missing = _net_premium(cover, age, term, rr) - _net_premium(cover, age, term, 1.0)
    return missing * _annuity(age, term, rr)


def price(d: Design = Design()) -> dict:
    state, cost, annuity, used, added = [1.0, 0.0, 0.0, 0.0], 0.0, 0.0, 0.0, 0.0
    by_window = {}
    for age in range(d.start_age, max(d.windows) + 1):
        v = (1 + DISCOUNT_RATE) ** -(age - d.start_age)
        if age in d.windows:
            by_window[age] = [round(p / sum(state), 4) for p in state]
            for p, take, rr in zip(state, d.takeup, RR):
                cost += v * p * take * shortfall(d.step_cover, age, rr)
                used += p * take
                added += p * take * d.step_cover
        if age < max(d.windows):           # charge is paid yearly before the last window
            annuity += v * sum(state)
        alive = [p * (1 - _q(age, rr)) for p, rr in zip(state, RR)]
        moves = [p * w for p, w in zip(alive, d.worsen)] + [0.0]
        state = [alive[i] - moves[i] + (moves[i - 1] if i else 0.0) for i in range(4)]
    starter = _gross(_net_premium(d.starter_cover, d.start_age, END_AGE - d.start_age, 1.0))
    charge = cost / annuity * EXPENSE_LOADING
    return {"starter_premium": round(starter), "right_charge": round(charge),
            "total_yearly": round(starter + charge), "per_month": round((starter + charge) / 12),
            "health_mix_at_window": by_window, "avg_windows_used": round(used, 2),
            "avg_cover_added": round(added)}


STRESS_WORSEN = (0.064, 0.093, 0.06)       # first two from the CURES cohort, see ishan2.md
RUSH = (0.15, 0.80, 1.0, 1.0)
LADDER = Design(windows=(24, 27, 30, 33), step_cover=2_250_000)
SCENARIOS = {
    "Base": Design(),
    "Health worsens at CURES pace": Design(worsen=STRESS_WORSEN),
    "Sicker people rush, healthy stay away": Design(takeup=RUSH),
    "Both at once": Design(worsen=STRESS_WORSEN, takeup=RUSH),
    "Safer: four steps at 24, 27, 30, 33": LADDER,
    "Safer version, both stresses": replace(LADDER, worsen=STRESS_WORSEN, takeup=RUSH),
}

def example_at_33():
    """Slide 1: the same Rs 1 crore at 33, with and without a rating saved at 23."""
    from term_life import Applicant, quote
    d, r = Design(), price()
    without = quote(Applicant(age=33, annual_income_inr=1_000_000, bmi=27.5, hba1c=6.1, ldl_mg_dl=142,
                              systolic_bp=134, diastolic_bp=86, requested_sum_assured_inr=10_000_000))
    top_up = _gross(_net_premium(d.step_cover, 33, END_AGE - 33, 1.0))
    return {"without": round(without.annual_premium_inr), "with": round(r["starter_premium"] + top_up),
            "right_paid_23_to_32": r["right_charge"] * 10}


if __name__ == "__main__":
    for name, d in SCENARIOS.items():
        r = price(d)
        print(f"{name:40s} starter {r['starter_premium']:>6,}  right {r['right_charge']:>6,}  "
              f"total/yr {r['total_yearly']:>6,}  /month {r['per_month']:>5,}  "
              f"added {r['avg_cover_added']/1e5:>5.1f}L  mix {list(r['health_mix_at_window'].values())[-1]}")
    print("Slide example:", example_at_33())
