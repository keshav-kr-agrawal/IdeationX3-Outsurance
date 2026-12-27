# SavePoint, version 2

IdeationX 3.0, Round 1. Team Codekrafters. 27 December 2026.

**SavePoint is a small life cover that keeps your health rating from the day you buy it. You raise the cover later, at set
ages, without new medical tests. Save your health at 23. Use it at 33.**

## Score: 93 out of 100, up from 88

The weights are SBI Life's. The marks are our own strict judgement, not the jury's.

| Criterion | Weight | v1 | v2 | What changed | What is still missing |
| --- | --- | --- | --- | --- | --- |
| Originality of Thought | 30% | 4.5 | 4.6 | Set ages replace life events, and the customer keeps their best rating | SBI Life and insurers abroad already sell related rights |
| Adaptability and Scalability | 20% | 4.0 | 4.6 | The right now has a modelled price and stress tests | An actuary's review |
| Future Readiness | 30% | 4.5 | 4.7 | Built on how Indian health changes with age, from a published study | Data on people in their 20s |
| Impact and Clarity | 20% | 4.5 | 4.7 | Slide 1 shows the saving and what it cost to get it | Real customers' reactions |
| **Total** | | **88** | **93** | | |

**Why it does not say 95.** The last points need evidence we do not have yet. Two things would earn them:

1. **15 to 20 interviews with people aged 21 to 27**, comparing SavePoint with a normal term plan.
2. **A review of the pricing model by a working actuary.**

Both fit before the Round 2 deadline of 17 January.

## The insight

Life insurance is sold on a spouse, a child and a loan. Many 23-year-olds have none of these. In a 2025 Policybazaar survey,
19% of Gen Z had considered term insurance, against 35% of millennials.

They do have good health, which makes cover cheap, and it may not last. In a Chennai study that followed people for a median
of 9.1 years, 45.1% of those with normal blood sugar developed prediabetes or diabetes.

So the message changes from "protect your family when you die" to "keep the health you have now".

## The product

| Step | What happens |
| --- | --- |
| Save, at 23 | Upload a recent lab report. The engine reads it and an underwriter confirms the rating. |
| Hold | Rs 10 lakh of cover starts, with the right to reach Rs 1 crore. |
| Check, yearly | See what today's health would cost and which reading to fix. If your health earns a better rating, you keep the better one. |
| Use, at 24, 27, 30 and 33 | Add up to Rs 22.5 lakh each time at the saved rating. No new tests, no wedding or home loan needed. |

The saved rating fixes health, not age. Each increase is priced at the customer's age on that date.

## What is different

| | eShield Next, Future Proofing | SavePoint |
| --- | --- | --- |
| When cover can rise | First marriage, first and second child, one house purchase | Set ages, open to everyone |
| Size of each increase | 25% or 50% of the base cover, capped at Rs 25 lakh or Rs 50 lakh | Rs 22.5 lakh, on a base of Rs 10 lakh |
| Health rating | Increase needs no further underwriting | Same, and a better rating replaces the old one |
| Why someone buys | A full term plan, with growth as an option | The saved rating is the reason to buy |

Claim this as a new use of a proven right, not as an invention. In two searches we found no Indian insurer selling such a right
on its own, but that is not proof that none exists.

## What the right must cost

If healthy people buy elsewhere and unwell people use the right, the insurer loses money. `savepoint.py` prices that loss.

| Case | Starter cover, a year | The right, a year | Total a month |
| --- | --- | --- | --- |
| **Four steps (the product)** | Rs 1,646 | Rs 920 | **Rs 214** |
| **Four steps, both stresses** | Rs 1,646 | Rs 3,256 | **Rs 408** |
| One jump to Rs 1 crore at 33 | Rs 1,646 | Rs 1,866 | Rs 293 |
| One jump, both stresses | Rs 1,646 | Rs 6,795 | Rs 703 |

- **Four small steps halve the cost of the right** compared with one big jump. That is why the product uses them.
- **Stress 1:** health worsens at the pace of the Chennai study, about 6.4% a year from normal and 9.3% a year from
  prediabetes. The base case uses 3% and 5%, which are our assumptions.
- **Stress 2:** only 15% of healthy customers use each step, while 80% to 100% of the others do.
- The charge is paid each year until the last step at 33.

**How far to trust it.** The rates are placeholders, the health classes are simplified, and the study tracked blood sugar only.
The model also assumes nobody cancels. It shows that the right can be priced and which design is safer. It does not give a selling price.

## The example on slide 1

Riya is 33 and wants Rs 1 crore of cover to age 65.

| | Yearly premium from 33 |
| --- | --- |
| Priced on her health at 33 | Rs 43,836 |
| Priced on the health she saved at 23, in one jump | Rs 18,517 |

She also paid about Rs 1,866 a year from 23 to 32 for the right, or Rs 18,660 in all, plus Rs 1,646 a year for the starter cover.

**Say this openly:** she gains because her health got worse. In the base case about 74% of customers are still in the
healthiest class at 33. They paid for certainty they did not need, as with any insurance.

## What it could earn SBI Life

For every 1 lakh customers, on the same placeholder rates:

- **First year:** about Rs 26 crore in premium (1 lakh x Rs 2,565).
- **From 33:** about Rs 42 crore a year, if half the customers are still paying. The half is our assumption.

This is premium, not profit.

## Hard questions

**Is this just eShield Next?** It uses the same principle, which is why SBI Life could build it. The change is who can use it,
when, and why they would buy.

**Why not buy Rs 1 crore at 23?** For anyone who can afford it, that may be the better choice. In our model it costs about
Rs 11,300 a year, against about Rs 2,600 for SavePoint. SavePoint is for people who would otherwise buy nothing.

**What did you build for this?** The lab-report reader dates from May 2026, for another hackathon. The term pricing, written
reasons, decision log and this pricing model are new. The customer app for SavePoint does not exist yet.

## Run it

```bash
python3 savepoint.py
python3 -m unittest test_savepoint test_term_life
```

## Sources

- Brief, criteria and dates: https://ideationx3.com/
- Gen Z survey: https://www.tribuneindia.com/news/business/gen-z-shows-more-interest-in-sips-but-millennials-prefer-protection-tools-like-health-term-insurance-survey
- Chennai study (CURES), Diabetes Care, 2015: https://pubmed.ncbi.nlm.nih.gov/25906786/
- eShield Next brochure: https://lifeinsurance.policybazaar.com/eShiledNext/staticFiles/pdf/SBI-eShieldNext-brochure.pdf
