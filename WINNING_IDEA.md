# SavePoint: the winning idea for IdeationX 3.0

> **Superseded by [ishan2.md](ishan2.md)**, which prices the right to increase and updates the score, product and slide numbers.

Team Codekrafters. Analysis run with the `hackathon-winner` method, 27 December 2026.

**Pitch:** SavePoint is a small life cover that keeps your health rating from the day you buy it, so you can
raise the cover later without new medical tests. Save your health at 23. Use it at 33.

## Why the current entry should not go in as it is

1. **It answers a different question.** The brief is "Gen Z & Consumer Relevance: changing perceptions and
   relevance of life insurance". The current deck is about making underwriting faster for the insurer.
2. **SBI Life has already bought it.** In May 2026 it announced Datamatics' TruAI Underwriting, which reads
   medical reports, extracts health values, flags risks and leaves the decision to an underwriter.
3. **It breaks two rules if read strictly.** Round 1 asks for a "2 slide PPT" or a 2-minute video, and the current file
   is a PDF. Ideas "must not relate to general insurance", and the linked live site sells health plans.

## Scoring

Weights are SBI Life's. Scores out of 5 are our own judgement.

| Idea | Originality 30% | Adaptability and scalability 20% | Future readiness 30% | Impact and clarity 20% | Total |
| --- | --- | --- | --- | --- | --- |
| **SavePoint: keep your healthy rating** | 4.5 | 4 | 4.5 | 4.5 | **88** |
| Insurance age: your lab report as a score that lowers your price | 3 | 4 | 4 | 4.5 | 76 |
| Cover for the parents who funded your education | 3.5 | 3.5 | 3 | 4 | 69 |
| Flexible micro-cover for gig workers | 2 | 4.5 | 3.5 | 3.5 | 65 |
| Current entry: underwriting from a lab report | 1.5 | 3.5 | 2.5 | 3 | 50 |

SavePoint is below the method's own bar of 93. It loses points because SBI Life already has a related benefit, and because
the price of the right to increase is unproven. Closing those two gaps is the work for Round 2.

The gig-worker idea scores low on originality because the 2025 champions (SPJIMR) already pitched "Evolve", a flexible policy for
Gen Z and gig workers. Their entry was a growth strategy SBI Life could act on, not a piece of technology.

## What Outsurance contributes

| Already have | Job in SavePoint |
| --- | --- |
| Lab-report reader (May 2026) | Reads the health values being saved |
| Mortality bands and pricing (`term_life.py`) | Sets the rating and the price |
| Written reason | Explains the price in plain words |
| "What would change it" | Yearly check: which reading to fix, and what it is worth |
| Hash-chained decision log | Record of the saved rating that shows any later edit |

Not built yet: the save-and-use flow itself, and any pricing of the right to increase.

## The number on slide 1

Both prices come from `term_life.py`: age 33, Rs 1 crore, 32-year term.

| Health used | Yearly premium |
| --- | --- |
| At 33: BMI 27.5, HbA1c 6.1%, LDL 142, BP 134/86 | Rs 43,836 |
| Saved at 23: BMI 22, HbA1c 5.2%, LDL 90, BP 115/75 | Rs 18,689 |

The saved rating fixes health, not age, so she still pays the price for a 33-year-old. The rates are placeholders, and the
charge for holding the right is not included. Never present the gap as a promised saving.

## Questions the jury will ask

**Isn't this eShield Next's Future Proofing benefit?** It is the same principle, and that is why it is feasible. That benefit
unlocks only on a first marriage, a first or second child, or a house purchase. SavePoint adds a new job and set birthdays, starts
with a small cover, and makes the saved health rating the reason to buy.

**Won't sick people use it most?** Yes, that is the main risk. eShield Next caps each increase at 25% or 50% of the base cover.
Going from Rs 10 lakh to Rs 1 crore is far larger, so the actuary may cut the limit or spread it over several dates.

**Why would a 23-year-old care?** That is untested. Interview 15 to 20 people aged 21 to 27 before Round 2, and
show them SavePoint next to a normal term plan.

**What does it earn?** We have no figure yet. Round 2 needs one, built from buyers, starter premium and step-ups.

## Before the live site is shown to anyone

- It sells health plans. Do not link it in this entry.
- It shows customer quotes dated January to April 2025, but the repository was created in May 2026. Remove them unless
  they are real and can be proved.
- It says health data never leaves the phone. Check that this is true of the deployed version.

## If shortlisted: Round 2, 4 to 17 January

The format is 10 slides and a 2-minute video.

1. Interviews with Gen Z buyers, with quotes used by permission.
2. A working SavePoint demo: save at 23, change the readings, use at 33.
3. A simple model of who uses the increases, and what the right must cost.
4. The revenue case for SBI Life.

## Sources

- Brief, criteria, rules and dates: https://ideationx3.com/
- Datamatics announcement: https://www.theweek.in/wire-updates/business/2026/05/27/sbi-life-collaborates-with-datamatics-to-harness-agentic-ai-redefining-underwriting-for-smarter-future-ready-risk-assessment.html
- eShield Next brochure: https://lifeinsurance.policybazaar.com/eShiledNext/staticFiles/pdf/SBI-eShieldNext-brochure.pdf
- 19% of Gen Z against 35% of millennials: https://www.tribuneindia.com/news/business/gen-z-shows-more-interest-in-sips-but-millennials-prefer-protection-tools-like-health-term-insurance-survey
- 2025 champions: https://www.spjimr.org/announcement/spjimr-team-wins-sbi-lifes-national-case-competition/
