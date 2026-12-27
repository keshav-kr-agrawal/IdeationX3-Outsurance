#!/usr/bin/env python3
"""Term-life underwriting from lab-report values, with the reason shown.

New work for the IdeationX 3.0 entry (Team Codekrafters, BIT): the term
product model, mortality bands, loading, plain-English reason, and a
hash-chained disclosure/audit log. The extraction/risk engine it would sit
behind already exists (May 2026, https://outsurance.vercel.app,
https://github.com/vigneshbs33/outsurance); this module is the life-product
layer that entry adds. Standard library only.

IMPORTANT: bands and rates below are illustrative, transparent placeholders
for a pilot, NOT an insurer's filed rate table and not medical advice. In a
pilot they are replaced by the partner insurer's filed mortality table and
underwriting manual; the structure (band -> multiplier -> price -> reason ->
audit entry) is what carries over.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path

# ---------------------------------------------------------------- bands
# Base annual mortality qx per 1,000 lives, by age band (illustrative).
AGE_BANDS = [  # (max_age_inclusive, qx_per_1000, label)
    (24, 0.7, "18-24"), (29, 0.8, "25-29"), (34, 1.0, "30-34"),
    (39, 1.4, "35-39"), (44, 2.1, "40-44"), (49, 3.3, "45-49"),
    (54, 5.2, "50-54"), (59, 8.2, "55-59"), (65, 13.0, "60-65"),
]

# Each factor: list of (upper_bound_inclusive, multiplier, band_label).
# Multiplier 1.0 = standard. Bands are deliberately coarse and auditable:
# an underwriter can point at the exact row that priced the case.
BMI_BANDS = [(18.4, 1.25, "underweight (<18.5)"), (24.9, 1.00, "healthy (18.5-24.9)"),
             (29.9, 1.15, "overweight (25-29.9)"), (34.9, 1.45, "obese I (30-34.9)"),
             (39.9, 1.90, "obese II (35-39.9)"), (float("inf"), 2.60, "obese III (40+)")]
HBA1C_BANDS = [(5.6, 1.00, "normal (<5.7%)"), (6.4, 1.30, "prediabetes (5.7-6.4%)"),
               (7.9, 1.80, "diabetes, controlled (6.5-7.9%)"),
               (9.9, 2.60, "diabetes, poorly controlled (8-9.9%)"),
               (float("inf"), 3.80, "diabetes, uncontrolled (10%+)")]
LDL_BANDS = [(99, 1.00, "optimal (<100 mg/dL)"), (129, 1.10, "near-optimal (100-129)"),
             (159, 1.25, "borderline high (130-159)"), (189, 1.45, "high (160-189)"),
             (float("inf"), 1.75, "very high (190+)")]
SYSTOLIC_BANDS = [(119, 1.00, "normal (<120)"), (129, 1.10, "elevated (120-129)"),
                  (139, 1.30, "stage 1 hypertension (130-139)"),
                  (159, 1.65, "stage 2 hypertension (140-159)"),
                  (float("inf"), 2.20, "severe hypertension (160+)")]
SMOKING_MULTIPLIERS = {"never": 1.00, "quit_12m_plus": 1.15,
                       "quit_under_12m": 1.50, "current": 2.00}
SMOKING_LABELS = {"never": "never smoked", "quit_12m_plus": "quit 12+ months ago",
                  "quit_under_12m": "quit under 12 months ago", "current": "current smoker"}

SELECTION_FACTOR = 0.45  # underwritten select lives vs population qx
DISCOUNT_RATE = 0.06       # illustrative valuation interest
EXPENSE_LOADING = 1.25     # gross = net * this + policy fee
POLICY_FEE_INR = 500
COVER_MULTIPLE = 10        # benchmark: 10x annual income (vs 3.1x average held)
MAX_SUM_ASSURED = 50_000_000   # Rs 5 crore pilot cap
MAX_MATURITY_AGE = 70
REFER_RR, POSTPONE_RR = 3.0, 5.0   # relative-risk thresholds


def _band(value, bands):
    for upper, mult, label in bands:
        if value <= upper:
            return mult, label
    raise AssertionError("unreachable: last band is inf")


@dataclass
class Applicant:
    age: int
    annual_income_inr: float
    bmi: float
    hba1c: float                 # %
    ldl_mg_dl: float
    systolic_bp: float
    diastolic_bp: float = 80.0
    smoking: str = "never"       # never|quit_12m_plus|quit_under_12m|current
    requested_sum_assured_inr: float | None = None
    requested_term_years: int | None = None

    def validate(self):
        if not 18 <= self.age <= 65:
            raise ValueError("age must be 18-65 for this term product")
        if self.annual_income_inr <= 0:
            raise ValueError("annual_income_inr must be positive")
        if not 12 <= self.bmi <= 70:
            raise ValueError("bmi out of plausible range (12-70)")
        if not 3 <= self.hba1c <= 20:
            raise ValueError("hba1c out of plausible range (3-20%)")
        if not 30 <= self.ldl_mg_dl <= 400:
            raise ValueError("ldl_mg_dl out of plausible range (30-400)")
        if not 70 <= self.systolic_bp <= 260 or not 40 <= self.diastolic_bp <= 160:
            raise ValueError("blood pressure out of plausible range")
        if self.diastolic_bp >= self.systolic_bp:
            raise ValueError("diastolic_bp must be below systolic_bp")
        if self.smoking not in SMOKING_MULTIPLIERS:
            raise ValueError(f"smoking must be one of {sorted(SMOKING_MULTIPLIERS)}")
        if self.requested_sum_assured_inr is not None and self.requested_sum_assured_inr <= 0:
            raise ValueError("requested_sum_assured_inr must be positive")
        if self.requested_term_years is not None and self.requested_term_years <= 0:
            raise ValueError("requested_term_years must be positive")


@dataclass
class Factor:
    name: str
    value: str
    band: str
    multiplier: float


@dataclass
class Quote:
    decision: str                # standard | loaded | refer | postpone
    risk_tier: str               # Low | Moderate | High | Critical
    relative_risk: float
    base_qx_per_1000: float
    adjusted_qx_per_1000: float
    sum_assured_inr: float
    recommended_sum_assured_inr: float
    cover_multiple_of_income: float
    term_years: int
    maturity_age: int
    standard_annual_premium_inr: float
    annual_premium_inr: float
    monthly_premium_inr: float
    loading_pct: float
    factors: list = field(default_factory=list)
    reason: str = ""
    what_would_change_it: list = field(default_factory=list)
    disclosure: str = ""

    def to_dict(self):
        return asdict(self)


def base_qx(age: int) -> tuple[float, str]:
    for upper, qx, label in AGE_BANDS:
        if age <= upper:
            return qx, label
    raise ValueError("age above product maximum")


def assess_factors(a: Applicant) -> list[Factor]:
    specs = [
        ("BMI", f"{a.bmi:.1f}", a.bmi, BMI_BANDS),
        ("HbA1c", f"{a.hba1c:.1f}%", a.hba1c, HBA1C_BANDS),
        ("LDL cholesterol", f"{a.ldl_mg_dl:.0f} mg/dL", a.ldl_mg_dl, LDL_BANDS),
        ("Systolic BP", f"{a.systolic_bp:.0f}/{a.diastolic_bp:.0f} mmHg",
         a.systolic_bp, SYSTOLIC_BANDS),
    ]
    factors = []
    for name, shown, value, bands in specs:
        mult, label = _band(value, bands)
        factors.append(Factor(name, shown, label, mult))
    factors.append(Factor("Smoking", SMOKING_LABELS[a.smoking],
                          SMOKING_LABELS[a.smoking], SMOKING_MULTIPLIERS[a.smoking]))
    return factors


def relative_risk(factors: list[Factor]) -> float:
    rr = 1.0
    for f in factors:
        rr *= f.multiplier
    return rr


def _net_premium(sum_assured: float, age: int, term: int, rr: float) -> float:
    """Level annual net premium: PV(death benefits) / PV(annuity-due),
    mortality stepped by age band each policy year, scaled by rr."""
    survival, pv_benefits, pv_annuity = 1.0, 0.0, 0.0
    for t in range(term):
        q = min(base_qx(min(age + t, 65))[0] / 1000.0 * SELECTION_FACTOR * rr, 0.95)
        pv_annuity += survival / (1 + DISCOUNT_RATE) ** t
        pv_benefits += survival * q * sum_assured / (1 + DISCOUNT_RATE) ** (t + 1)
        survival *= (1 - q)
    return pv_benefits / pv_annuity if pv_annuity else 0.0


def _gross(net: float) -> float:
    return round(net * EXPENSE_LOADING + POLICY_FEE_INR, 2)


def recommend_cover(a: Applicant) -> tuple[float, int]:
    recommended = min(COVER_MULTIPLE * a.annual_income_inr, MAX_SUM_ASSURED)
    sum_assured = a.requested_sum_assured_inr or recommended
    sum_assured = min(sum_assured, MAX_SUM_ASSURED)
    # Term to age 65 by default; clamp 5-40 years and maturity <= 70.
    term = a.requested_term_years or max(5, 65 - a.age)
    term = max(5, min(term, 40, MAX_MATURITY_AGE - a.age))
    return float(sum_assured), int(term), float(recommended)


# Counterfactual targets: (field, healthy value, plain-English action)
_IMPROVEMENTS = [
    ("hba1c", 5.6, "bring HbA1c under 5.7%"),
    ("bmi", 24.0, "bring BMI into the healthy range (under 25)"),
    ("systolic_bp", 118.0, "bring systolic BP under 120"),
    ("ldl_mg_dl", 95.0, "bring LDL cholesterol under 100 mg/dL"),
]


def quote(a: Applicant) -> Quote:
    a.validate()
    factors = assess_factors(a)
    rr = relative_risk(factors)
    qx, age_label = base_qx(a.age)
    sum_assured, term, recommended = recommend_cover(a)
    standard = _gross(_net_premium(sum_assured, a.age, term, 1.0))
    premium = _gross(_net_premium(sum_assured, a.age, term, rr))
    loading = round((premium / standard - 1) * 100, 1) if standard else 0.0

    if rr >= POSTPONE_RR:
        decision, tier = "postpone", "Critical"
    elif rr >= REFER_RR:
        decision, tier = "refer", "High"
    elif rr > 1.05:
        decision, tier = "loaded", "Moderate" if rr < 2 else "High"
    else:
        decision, tier = "standard", "Low"

    drivers = sorted((f for f in factors if f.multiplier > 1.0),
                     key=lambda f: -f.multiplier)
    if decision == "standard":
        reason = (f"Standard price: your lab values sit in the healthy bands "
                  f"for age {age_label}, so no loading applies.")
    else:
        named = "; ".join(f"{f.name} {f.value} ({f.band}, x{f.multiplier:.2f})"
                          for f in drivers)
        verb = {"loaded": f"priced with a {loading:.0f}% loading",
                "refer": "referred to a human underwriter before a price is confirmed",
                "postpone": "postponed until the values below improve"}[decision]
        reason = (f"This cover is {verb} because of: {named}. "
                  f"Together they put estimated mortality at {rr:.2f}x the "
                  f"standard rate for age {age_label}.")

    changes = []
    for field_name, target, action in _IMPROVEMENTS:
        current = getattr(a, field_name)
        worse = current < target if field_name == "bmi" and current < 18.5 else current > target
        if not worse:
            continue
        alt = Applicant(**{**asdict(a), field_name: target,
                           "requested_sum_assured_inr": sum_assured,
                           "requested_term_years": term})
        alt_premium = _gross(_net_premium(
            sum_assured, a.age, term, relative_risk(assess_factors(alt))))
        if alt_premium < premium:
            changes.append(f"If you {action}, the annual premium would fall "
                           f"from Rs {premium:,.0f} to about Rs {alt_premium:,.0f}.")
    if a.smoking == "current":
        alt = Applicant(**{**asdict(a), "smoking": "quit_12m_plus",
                           "requested_sum_assured_inr": sum_assured,
                           "requested_term_years": term})
        alt_premium = _gross(_net_premium(
            sum_assured, a.age, term, relative_risk(assess_factors(alt))))
        changes.append(f"If you quit smoking and stay quit for 12 months, the "
                       f"annual premium would fall from Rs {premium:,.0f} to "
                       f"about Rs {alt_premium:,.0f}.")
    if not changes:
        changes.append("Nothing in this report is loading your price; keeping "
                       "these values in range keeps the standard rate.")

    return Quote(
        decision=decision, risk_tier=tier, relative_risk=round(rr, 3),
        base_qx_per_1000=qx, adjusted_qx_per_1000=round(qx * rr, 3),
        sum_assured_inr=sum_assured, recommended_sum_assured_inr=recommended,
        cover_multiple_of_income=round(sum_assured / a.annual_income_inr, 2),
        term_years=term, maturity_age=a.age + term,
        standard_annual_premium_inr=standard, annual_premium_inr=premium,
        monthly_premium_inr=round(premium / 12, 2), loading_pct=loading,
        factors=[asdict(f) for f in factors], reason=reason,
        what_would_change_it=changes,
        disclosure=("Illustrative pilot pricing from transparent mortality "
                    "bands, not a filed insurer rate or medical advice. "
                    "Every input, band and multiplier behind this decision "
                    "is recorded in the audit log and can be shown to you "
                    "and to the underwriter."),
    )


# ------------------------------------------------------- audit / disclosure
GENESIS = "0" * 64


def _entry_hash(entry: dict) -> str:
    payload = {k: v for k, v in entry.items() if k != "hash"}
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode()).hexdigest()


class DecisionLog:
    """Append-only, hash-chained JSON decision log.

    Each entry commits to the previous entry's hash, so editing or deleting
    a past decision breaks verification of every later entry. This is the
    disclosure record: what was submitted, which bands fired, what price and
    reason were shown, and when.
    """

    def __init__(self, path: str | Path):
        self.path = Path(path)
        self.entries = (json.loads(self.path.read_text())
                        if self.path.exists() and self.path.stat().st_size else [])

    def append(self, applicant: Applicant, q: Quote) -> dict:
        entry = {
            "seq": len(self.entries),
            "timestamp_utc": datetime.now(timezone.utc).isoformat(),
            "prev_hash": self.entries[-1]["hash"] if self.entries else GENESIS,
            "applicant": asdict(applicant),
            "quote": q.to_dict(),
        }
        entry["hash"] = _entry_hash(entry)
        self.entries.append(entry)
        self.path.write_text(json.dumps(self.entries, indent=2))
        return entry

    def verify(self) -> bool:
        prev = GENESIS
        for i, entry in enumerate(self.entries):
            if entry.get("seq") != i or entry.get("prev_hash") != prev:
                return False
            if entry.get("hash") != _entry_hash(entry):
                return False
            prev = entry["hash"]
        return True


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--age", type=int, default=32)
    p.add_argument("--income", type=float, default=1_200_000, help="annual income, Rs")
    p.add_argument("--bmi", type=float, default=27.5)
    p.add_argument("--hba1c", type=float, default=6.1)
    p.add_argument("--ldl", type=float, default=142)
    p.add_argument("--systolic", type=float, default=134)
    p.add_argument("--diastolic", type=float, default=86)
    p.add_argument("--smoking", default="never", choices=sorted(SMOKING_MULTIPLIERS))
    p.add_argument("--sum-assured", type=float, default=None)
    p.add_argument("--term", type=int, default=None)
    p.add_argument("--log", default=None, help="append decision to this audit-log JSON")
    p.add_argument("--json", action="store_true")
    args = p.parse_args(argv)

    applicant = Applicant(age=args.age, annual_income_inr=args.income, bmi=args.bmi,
                          hba1c=args.hba1c, ldl_mg_dl=args.ldl,
                          systolic_bp=args.systolic, diastolic_bp=args.diastolic,
                          smoking=args.smoking,
                          requested_sum_assured_inr=args.sum_assured,
                          requested_term_years=args.term)
    q = quote(applicant)
    entry = DecisionLog(args.log).append(applicant, q) if args.log else None

    if args.json:
        out = q.to_dict()
        if entry:
            out["audit_entry_hash"] = entry["hash"]
        print(json.dumps(out, indent=2))
        return 0
    print(f"Decision: {q.decision}  (risk tier {q.risk_tier}, "
          f"relative risk {q.relative_risk}x)")
    print(f"Cover: Rs {q.sum_assured_inr:,.0f} "
          f"({q.cover_multiple_of_income}x income; recommended "
          f"Rs {q.recommended_sum_assured_inr:,.0f}) for {q.term_years} years "
          f"to age {q.maturity_age}")
    print(f"Premium: Rs {q.annual_premium_inr:,.0f}/year "
          f"(Rs {q.monthly_premium_inr:,.0f}/month); standard "
          f"Rs {q.standard_annual_premium_inr:,.0f}, loading {q.loading_pct:.0f}%")
    print(f"Why: {q.reason}")
    print("What would change it:")
    for change in q.what_would_change_it:
        print(f"  - {change}")
    print(f"Disclosure: {q.disclosure}")
    if entry:
        print(f"Audit log: entry #{entry['seq']} hash {entry['hash'][:16]}...")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
