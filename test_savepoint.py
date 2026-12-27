"""Tests for savepoint.py. Run: python3 -m unittest test_savepoint -v"""
import unittest
from dataclasses import replace

from savepoint import LADDER, RUSH, STRESS_WORSEN, Design, example_at_33, price, shortfall


class RightToIncrease(unittest.TestCase):
    def test_free_if_health_never_worsens(self):
        self.assertEqual(price(Design(worsen=(0, 0, 0)))["right_charge"], 0)

    def test_free_if_only_healthy_people_use_it(self):
        self.assertEqual(price(Design(takeup=(1, 0, 0, 0)))["right_charge"], 0)

    def test_no_shortfall_at_standard_and_rises_with_risk(self):
        self.assertAlmostEqual(shortfall(1e6, 33, 1.0), 0)
        self.assertLess(shortfall(1e6, 33, 1.3), shortfall(1e6, 33, 2.4))

    def test_stress_costs_more(self):
        base = price()["right_charge"]
        self.assertGreater(price(Design(worsen=STRESS_WORSEN))["right_charge"], base)
        self.assertGreater(price(Design(takeup=RUSH))["right_charge"], base)

    def test_steps_cost_less_than_one_jump_for_same_total_cover(self):
        self.assertEqual(LADDER.step_cover * len(LADDER.windows), Design().step_cover)
        self.assertLess(price(LADDER)["right_charge"], price()["right_charge"])

    def test_health_mix_sums_to_one(self):
        for mix in price(LADDER)["health_mix_at_window"].values():
            self.assertAlmostEqual(sum(mix), 1, places=3)

    def test_charge_scales_with_cover(self):
        d = Design()
        self.assertAlmostEqual(price(replace(d, step_cover=d.step_cover * 2))["right_charge"],
                               price()["right_charge"] * 2, delta=1)

    def test_bad_windows_rejected(self):
        for w in ((), (23,), (65,)):
            with self.assertRaises(ValueError):
                Design(windows=w)

    def test_slide_example_favours_saved_rating(self):
        e = example_at_33()
        self.assertLess(e["with"], e["without"])


if __name__ == "__main__":
    unittest.main()
