"""Tests for term_life.py — run: python3 -m unittest test_term_life -v"""
import json
import tempfile
import unittest
from pathlib import Path

from term_life import (Applicant, DecisionLog, assess_factors, base_qx,
                       quote, relative_risk)


def healthy(**kw):
    base = dict(age=30, annual_income_inr=1_000_000, bmi=22.0, hba1c=5.2,
                ldl_mg_dl=90, systolic_bp=115, diastolic_bp=75)
    return Applicant(**{**base, **kw})


class BandsAndPricing(unittest.TestCase):
    def test_healthy_is_standard_no_loading(self):
        q = quote(healthy())
        self.assertEqual(q.decision, "standard")
        self.assertEqual(q.risk_tier, "Low")
        self.assertEqual(q.relative_risk, 1.0)
        self.assertEqual(q.loading_pct, 0.0)
        self.assertEqual(q.annual_premium_inr, q.standard_annual_premium_inr)

    def test_recommended_cover_is_10x_income(self):
        q = quote(healthy())
        self.assertEqual(q.recommended_sum_assured_inr, 10_000_000)
        self.assertEqual(q.cover_multiple_of_income, 10.0)

    def test_term_defaults_to_age_65_and_maturity_capped(self):
        self.assertEqual(quote(healthy(age=30)).term_years, 35)
        q = quote(healthy(age=60, requested_term_years=40))
        self.assertLessEqual(q.maturity_age, 70)
        self.assertGreaterEqual(q.term_years, 5)

    def test_each_bad_factor_loads_premium(self):
        base = quote(healthy()).annual_premium_inr
        for kw in (dict(bmi=33), dict(hba1c=7.5), dict(ldl_mg_dl=180),
                   dict(systolic_bp=150, diastolic_bp=95), dict(smoking="current")):
            self.assertGreater(quote(healthy(**kw)).annual_premium_inr, base, kw)

    def test_smoker_roughly_doubles_relative_risk(self):
        rr = relative_risk(assess_factors(healthy(smoking="current")))
        self.assertEqual(rr, 2.0)

    def test_older_age_costs_more_and_qx_rises(self):
        self.assertGreater(base_qx(50)[0], base_qx(30)[0])
        self.assertGreater(quote(healthy(age=50)).annual_premium_inr,
                           quote(healthy(age=30)).annual_premium_inr)

    def test_severe_profile_postponed(self):
        q = quote(healthy(bmi=38, hba1c=10.5, systolic_bp=165,
                          diastolic_bp=100, smoking="current"))
        self.assertEqual(q.decision, "postpone")
        self.assertEqual(q.risk_tier, "Critical")

    def test_premium_scales_with_sum_assured(self):
        small = quote(healthy(requested_sum_assured_inr=5_000_000))
        big = quote(healthy(requested_sum_assured_inr=10_000_000))
        self.assertGreater(big.annual_premium_inr, small.annual_premium_inr)
        self.assertAlmostEqual(big.monthly_premium_inr * 12,
                               big.annual_premium_inr, delta=0.1)


class ReasonAndDisclosure(unittest.TestCase):
    def test_reason_names_the_drivers(self):
        q = quote(healthy(hba1c=7.2, smoking="current"))
        self.assertIn("HbA1c", q.reason)
        self.assertIn("Smoking", q.reason)
        self.assertTrue(any("HbA1c" in c for c in q.what_would_change_it))
        self.assertTrue(any("quit smoking" in c for c in q.what_would_change_it))

    def test_disclosure_says_illustrative(self):
        self.assertIn("not a filed insurer rate", quote(healthy()).disclosure)

    def test_validation_rejects_bad_inputs(self):
        for kw in (dict(age=12), dict(bmi=5), dict(hba1c=25),
                   dict(smoking="sometimes"), dict(annual_income_inr=0),
                   dict(systolic_bp=100, diastolic_bp=120)):
            with self.assertRaises(ValueError, msg=str(kw)):
                quote(healthy(**kw))


class AuditLog(unittest.TestCase):
    def test_hash_chain_appends_and_verifies(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "log.json"
            log = DecisionLog(path)
            a = healthy(hba1c=6.1)
            e1 = log.append(a, quote(a))
            e2 = log.append(healthy(), quote(healthy()))
            self.assertEqual(e2["prev_hash"], e1["hash"])
            self.assertTrue(DecisionLog(path).verify())
            # Tampering with a past decision breaks the chain.
            entries = json.loads(path.read_text())
            entries[0]["quote"]["annual_premium_inr"] = 1
            path.write_text(json.dumps(entries))
            self.assertFalse(DecisionLog(path).verify())


if __name__ == "__main__":
    unittest.main()
