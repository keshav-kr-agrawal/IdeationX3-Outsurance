> **Final idea: Shukriya**, the life cover you give your parents as a thank-you with your first salary.
> See [Ishan_Improvement.md](Ishan_Improvement.md). The plan below is our earlier underwriting idea.

# Term life, underwritten from a lab report, with the reason shown

**IdeationX 3.0, Round 1. Team Codekrafters, Bangalore Institute of Technology.**
Submitted 27 December 2026.

The engine described here already exists and runs. It was built in May 2026, before this
event, for a different product line. What is new in this entry is the life product, its
underwriting rules and the term pricing. Nothing else is claimed as new work.

Live engine: https://outsurance.vercel.app
Original code: https://github.com/vigneshbs33/outsurance

---

## 0. The short version

India issued 2.70 crore new individual life policies in 2024-25, which was 7.4% fewer than
the year before, and life premium is 2.7% of GDP. The market is not short of customers. It
is short of a cheap, fast way to decide who gets covered and at what price.

That decision is the expensive part of a life policy. It runs on a form, a medical test and
a human reviewer, it takes days, and it produces a number with no reason attached to it. So
the policies that get written settle small, where underwriting is trivial, and the person
who actually needs cover is the one sent away for tests.

We built an engine that reads a lab report, extracts the health values, assigns a risk tier,
prices the cover, and explains the decision in plain English, including what would change
it. It runs today, on a public repo, on a live URL. This entry points it at a term life
policy instead of the catalogue it holds now, and makes the reasoning a first-class output
rather than a black box.

We are not asking for money. We are asking for one insurer, one term product, one channel
and eight weeks, measured on turnaround time and on how often the underwriter overrules us.

---

## 1. The problem

### 1.1 The cover is too small, and the cause is the process

The average Indian life cover is 3.1 times annual income against an industry benchmark of
10 times. Indians think they hold 6.4 times. 81% believe cover below 10 times income is
enough, and 82% are confident their current policy will secure their family's future.
*(Bajaj Allianz Life Underinsurance Survey 2025 with NielsenIQ, 2,000 respondents across
metro, Tier-1 and Tier-2 cities, reported by Business Standard, 26 March 2025.)*

At the national level, total sum assured in India is about 70% of GDP. The United States is
at 251%, Thailand at 143%, Malaysia at 153%. *(Same survey, quoting Bajaj Allianz Life's
MD and CEO.)*

So this is not an awareness problem in the usual sense. People are buying, and they are
buying the wrong size. Something in the buying process is pushing them to the small ticket.

### 1.2 Why the ticket stays small: the cost of asking

A term policy large enough to matter needs medical evidence. That is where the process
becomes expensive in three ways at once.

- **It costs the insurer money per case.** A paramedical visit, lab panel and a reviewer's
  time, before a rupee of premium is collected.
- **It costs days.** Our working figure, from what insurers and distributors describe rather
  than from a published statistic, is about a week to ten days from proposal to decision.
  Treat that as our observation, not a cited number.
- **It costs the sale.** 61% of SBI Life's APE comes through bancassurance
  *(SBI Life Integrated Annual Report 2024-25)*. A bank branch is the worst place in India to
  ask a customer to come back next week with a blood test. The relationship manager has one
  sitting to close, so the case that would need medicals is the case that quietly does not
  get written, or gets written small enough to avoid them.

That is the mechanism behind the 3.1 times. Underwriting friction is not a back-office
problem. It decides the size of the policy.

### 1.3 The second failure: nobody can see the reason

When a proposal is loaded, postponed or declined, the customer and the distributor get an
outcome and no explanation. The underwriter, working through a queue, has a PDF and a rule
book. Nobody can answer "why this price" in a sentence, so:

- the customer cannot fix what is fixable (a controlled HbA1c is not the same as an
  uncontrolled one, and both are often priced the same),
- the distributor cannot pre-qualify, so they send every case and hope,
- the insurer cannot defend a decision it cannot explain.

Explainability is not a nice-to-have here. It is the difference between a price a customer
accepts and a price they walk away from.

---

## 2. Who is affected

**The buyer.** First-time term buyers, 25 to 40, salaried, buying online or at a bank
counter. The average age of a first-time life buyer in India has fallen from 33 to 28
*(same 2025 survey)*, which means the people now entering the market are the least likely to
have a medical history on file and the most likely to be asked for tests.

**The underwriter.** Reviews proposals in a queue, each with a scanned report, under
turnaround pressure. The work is repetitive and the tooling is a viewer and a rule book.

**The insurer.** Pays for the medicals, carries the claims risk if the price is wrong, and
carries the conduct risk if the decision cannot be explained.

**The distributor.** The bank relationship manager or agent who loses the case at the
counter and never learns why.

---

## 3. Target audience for this entry

One insurer. One term product. One channel where a medical is triggered.

That is deliberate. We are not launching across the market. The pilot is a single term plan,
sold through one bancassurance or agency channel, where we can measure three things against
a control group: time from proposal to decision, the share of cases that clear without a
medical, and the underwriter's override rate.

If the override rate is high, the engine is wrong and we say so. If the turnaround does not
move, the product has no case.

---

## 4. The solution

A customer uploads a lab report. The engine reads the values, sets a risk tier, prices a
term cover, and returns the decision with a written reason and the two or three things that
would move it.

Five steps, in order:

1. **Upload.** The lab report the customer already has, as a PDF or a phone photo.
2. **Extract.** HbA1c, fasting glucose, lipids, blood pressure, BMI, kidney and liver
   markers, pulled out as structured values with a confidence flag per value.
3. **Risk tier.** Low, Moderate, High, Critical, with a confidence figure and the values
   that drove it.
4. **Price.** A term cover: sum assured, policy term, annual or monthly premium, plus any
   loading, mapped into the insurer's filed rate table.
5. **Reason.** Two sentences in plain English: why this price, and what would change it.

The fifth step is the product. Any engine can output a tier. The reason is what lets a
distributor explain the price at the counter, and what lets an underwriter sign a decision
in seconds instead of re-reading the file.

### 4.1 What already runs today

The engine we built in May 2026 does steps 1 to 5, on a catalogue of 154 plans, and it is
live. The pieces:

- **Extraction.** A locally hosted Gemma model reads the report text or image and returns
  structured health values. Nothing leaves the machine for this step.
- **Risk tier.** An XGBoost classifier produces the tier and a confidence figure.
- **Pricing and fit.** A weighted scorer handles the underwriting-relevant factors, and
  cosine similarity ranks the catalogue against the profile.
- **Explanation.** Per-factor contributions are turned into a sentence and into a list of
  what would move the price.
- **An agent with six tools** over the session: reassess, budget simulation, stress test
  across 7 scenarios, plan comparison, risk explanation, plan lookup. It can answer "what if
  I also had kidney disease" by re-running the assessment, not by guessing.
- **A working web app.** FastAPI service, Next.js front end, public repo, four collaborators.

### 4.2 What is new for this entry

The engine today is wired to a non-life catalogue. That catalogue is scaffold, not this
submission. To point the same engine at term life, four things have to be built, and none of
them is a research problem:

1. **Term product model.** Sum assured, policy term, premium and loading, in place of the
   current catalogue entries.
2. **Life underwriting rules.** Mortality bands from age, BMI, HbA1c, lipids, blood pressure
   and smoking, mapped to a rate table the insurer supplies.
3. **Disclosure and audit.** A per-decision log and wording an insurer's compliance team can
   sign: what was read, what was inferred, what was priced, who signed.
4. **One integration.** Proposal data in, decision out, into the insurer's issuance system.
   Everything else stays as it is.

---

## 5. How it works, technically

The value is not a single model. It is that the whole chain from document to sentence lives
in one service, so the reason can be assembled from the parts that actually made the
decision.

**Stage 1, extraction.** The report arrives as text (digital PDF) or as an image (a phone
photo of a printed lab slip). A local Gemma model returns a JSON object of named values with
units and a confidence per value. Values below a confidence threshold are surfaced to the
user as "we could not read this, please check", never silently guessed. That matters more
than accuracy in the aggregate: one misread HbA1c is a wrong price for one person.

**Stage 2, risk.** An XGBoost classifier maps the value set to a tier with a confidence. The
model is trained on synthetic data today. That is stated in the limitations, not buried.

**Stage 3, price and fit.** A weighted scorer applies the underwriting-relevant factors with
explicit weights, and cosine similarity ranks products against the profile. For life, the
scorer becomes the mortality band logic and the rate table becomes the insurer's.

**Stage 4, explanation.** Every stage emits its contribution. The explanation is generated
from those contributions, not written freehand by a language model, so the sentence cannot
disagree with the number. This is the design decision we would defend hardest.

**The agent layer.** Six tools over a session, so a change in the customer's situation
re-runs the pipeline instead of restarting the conversation.

**Privacy.** The model runs locally. The document does not go to a third-party API. That is
a deliberate choice given what a lab report contains, and it is also what makes the product
deployable inside an insurer's own environment.

**What we would add for a production pilot:** a versioned rate table, a decision log with
the inputs and the model version, an override capture loop, and a monitoring dashboard for
override rate by segment.

---

## 6. Why now

- **The market is shrinking while it should be growing.** 2.70 crore new individual policies
  in 2024-25, down 7.39%, and life penetration down to 2.7% of GDP from 2.8%.
  *(IRDAI Annual Report 2024-25, Table I.9 and para I.2.1.8.)* Growth has to come from
  cheaper, faster decisions rather than from more agents.
- **The distribution is concentrated where the friction is worst.** 61% of SBI Life's APE
  comes through bancassurance *(SBI Life Integrated Annual Report 2024-25)*. A counter sale
  cannot absorb a week-long medical.
- **Insurers are already pushing protection digitally.** SBI Life launched individual
  protection on digital distribution in FY25 *(same annual report)*. Digital issuance only
  works if the underwriting decision is instant and defensible.
- **Local models got good enough to be useful and cheap enough to run per case.** Reading a
  lab report on-device was not practical two years ago; it is now.
- **The data rules reward local processing.** The DPDP Act 2023 puts consent, purpose
  limitation and retention duties on the entity processing personal data, and health data has
  been treated as sensitive personal data in India under the earlier SPDI Rules. Processing
  in the insurer's own environment is the cheapest way to stay inside that.

---

## 7. Market size

We are not going to hand over a TAM figure we cannot defend. Here is the arithmetic, with
every assumption labelled.

| Step | Figure | Status |
| --- | --- | --- |
| New individual policies issued in India, 2024-25 | 2.70 crore | Sourced: IRDAI Annual Report 2024-25, Table I.9 |
| Share that is protection or term | 10% to 15% | Our estimate |
| Term proposals per year | 27 to 40 lakh | Arithmetic on the two rows above |
| Share of term proposals that trigger a medical | 20% to 30% | Our estimate |
| Cases a year needing medical underwriting | 5.4 to 12 lakh | Arithmetic |
| All-in cost per case to the insurer (paramedical, lab, reviewer time) | Rs 1,000 to Rs 1,500 | Our estimate |
| Annual spend on that slice | Rs 50 crore to Rs 180 crore | Arithmetic |

That is the budget line we sell against. It is not enormous, and we would rather say so.
What makes it a business is that the same slice is the one that decides whether a term
policy is Rs 50 lakh or Rs 10 lakh, which is where the premium is.

**Our revenue in the base case:** Rs 50 to Rs 100 per decision, at 40% of that slice, is
Rs 1 crore to Rs 5 crore a year. Small, and real. It is a focused underwriting product, not
a platform story.

**The upside we are not counting:** every proposal that never gets written because the
process is too slow. If the engine lets an insurer issue cover at the counter in minutes, the
volume that appears is not in any of the numbers above. We do not know its size, so it stays
out of the base case and out of this document's claims.

---

## 8. Business model

Three ways to charge, in the order we would sell them:

1. **Per decision.** A fee per underwriting decision the engine produces, paid by the
   insurer. This is the easiest to buy, because it maps to a cost line the insurer already
   has. Our estimate is Rs 50 to Rs 100 per decision, against a cost per case of
   Rs 1,000 to Rs 1,500.
2. **Platform licence.** An annual licence for an insurer that wants the engine inside its
   own environment, with their rate table and their audit requirements. Priced on volume
   bands. This is the version most insurers will eventually want, because the data stays
   with them.
3. **Distributor seats.** Later, for brokers and aggregators who want an instant quote and a
   reason they can show the customer.

**What we do not do.** We do not sell policies, we do not take commission, and we do not
advise the customer. That is a deliberate boundary: it keeps us out of the intermediary
rules and keeps the decision where it legally belongs, with the insurer.

**Cost side.** The marginal cost of a decision is inference on a locally hosted model plus
storage for the audit log. On the hardware we already run, that is small enough that the
gross margin is set by support and integration, not by compute. We have not costed it at
insurer scale, so we are not quoting a margin.

---

## 9. Go-to-market

**Phase 0, now to 3 months. One pilot.** One insurer, one term product, one channel, eight
weeks. Success is measured against a control group on three numbers: median time from
proposal to decision, share of cases that clear without a medical, and the underwriter's
override rate. We would publish all three, including the bad ones.

**Phase 1, 3 to 9 months. Prove the override rate.** Add a second product (a critical
illness rider on the same term base) and a second channel. Publish an override study: where
the engine and the underwriter disagreed, and who was right. That study is the sales asset
for every later insurer, because it is the only honest answer to "how do we know it works".

**Phase 2, 9 to 18 months. Two more insurers, and distributor tooling.**

**The wedge.** The buyer is the head of underwriting or operations, not the CTO. The pitch is
not "AI". It is one line: your cost per medical-underwritten case is Rs 1,000 to Rs 1,500 and
your turnaround is a week; this takes both down and writes down the reason.

**How we get the first meeting.** The engine is public and live. The demo is the argument: a
judge or an underwriter can upload a sample report and read the output themselves before
anyone signs anything.

---

## 10. Competition

| Who | What they do | Where they fall short for this |
| --- | --- | --- |
| Insurer-built rule engines | Automate a rule book the insurer already has | Rules without document reading; the reviewer still opens the PDF; no explanation a customer can read |
| Health risk scoring vendors | Sell a health score or a risk band | A score is not a decision, and it does not come with the reason or the price |
| Aggregators and quote portals | Compare products and recommend | They distribute; they do not underwrite, and they cannot price from a lab report |
| Global underwriting automation suites | Enterprise underwriting workflow | Expensive, long to install, not built around Indian lab formats or term products at Indian ticket sizes |

Our difference is narrow and specific: the chain from a photographed lab report to a priced
term cover to a sentence the customer can read, in one service, with the reason generated
from the factors that actually moved the number.

---

## 11. Regulatory position

- **The decision stays with the insurer.** The engine is decision support. The insurer's
  underwriter signs off and can overrule. We are not asking to be the decision-maker, and
  the audit log is built so the insurer can show who decided what.
- **Product terms stay filed.** The insurer files its product and its terms with IRDAI. Our
  rate table is configured inside that filed product; we do not create new terms.
- **We are not an intermediary.** No solicitation, no advice to the customer, no commission.
- **Data.** Under the DPDP Act 2023 the insurer is the data fiduciary for the customer's
  health data, with duties on consent, purpose limitation and retention. Health data has been
  treated as sensitive personal data in India under the SPDI Rules 2011. Our design keeps
  inference local to the insurer's environment and keeps a per-decision log, which is the
  cheapest way to be able to answer "why was this person priced this way" later.
- **Open questions we are not going to assert answers to.** Whether a model-driven price
  needs re-validation as part of the insurer's product filing, and whether explainability has
  to be documented per decision rather than per model. Those are for the insurer's compliance
  team and appointed actuary. We would rather raise them in the pilot than discover them in
  an inspection.

---

## 12. Risks

| Risk | Why it matters | What we do about it |
| --- | --- | --- |
| Trained on synthetic data | The risk tier is not actuarially valid until it has seen real cases | Ship as decision support with human sign-off; treat real data as the pilot's main output |
| Bias by region, income or gender | A model that prices women or lower-income applicants unfairly is a conduct problem, not a bug | Monitor override rates and price deltas by segment from week one; publish them |
| The insurer's sales cycle is 6 to 12 months | A startup dies in that gap | One product, one channel, a paid pilot rather than a procurement cycle |
| Bad pricing costs the insurer money | One bad cohort and the pilot ends | Start with recommendation, not auto-issue; cap the loading the engine can apply without review |
| Regulatory change | Rules on digital underwriting and data are moving | Keep the decision with the insurer, keep the log, keep inference local |
| Dependency on one model | A single LLM vendor is a single point of failure | The extraction layer is swappable; the interface is a JSON value set, not a vendor call |
| An insurer builds it in-house | Likely, eventually | The moat is the override data and the rate tables, not the code. That is why the override study matters |

---

## 13. Milestones

**Weeks 1 to 4.** Term product model, life rate table, disclosure wording drafted with the
insurer's compliance team.

**Weeks 5 to 8.** Decision log, audit view, and the integration into the insurer's proposal
flow. Shadow mode: engine runs alongside the human decision, nothing issued on it.

**Weeks 9 to 12.** Pilot live on one product and one channel. Weekly override review.

**Month 4 to 6.** Override study published. Decision on whether the engine can auto-issue
within a defined band.

**Month 12.** Second product, second channel, second insurer in discussion.

**Month 18.** Distributor tooling; three insurers.

Every date in this section is our estimate. None of it is a commitment made to anyone.

---

## 14. Team

Four engineering students at Bangalore Institute of Technology, Bengaluru.

- **Keshav Kumar Agrawal**
- **Vignesh B S**
- **Ishaan Gupta**
- **Srujan Hiremath**

We built the engine together for the Fidelity Hackathon in May 2026 and shipped it: backend,
model pipeline, agent and web app. The commit history in the original repository is public,
so who did what is checkable rather than claimed.

What we bring that a team starting today does not: a working pipeline, a live URL, and two
hundred hours of decisions already made about how the explanation should be generated. The
pilot is an integration job for us, not a build-from-zero job.

---

## 15. What we are asking for

Not funding. A pilot.

One insurer, one term product, one channel, eight weeks, run in shadow mode for the first
four so that nothing is issued on the engine until the override rate is known.

The three numbers we would be judged on: median time from proposal to decision, share of
cases that clear without a medical, and override rate. We will publish all three.

---

## 16. What would make us wrong

Worth stating, because it is the first thing a good underwriter will ask.

- **If most term proposals do not need a medical**, the wedge is small and the product is a
  nice-to-have. Our estimate is 20% to 30% of term cases; we have not verified it.
- **If the insurer's real cost per case is well below Rs 1,000**, the savings argument gets
  thin and we would be selling speed and explainability only.
- **If a model-driven price cannot be filed without a full actuarial validation**, the pilot
  becomes a research project and takes a year longer than this plan says.
- **If customers will not share a lab report** with an insurer's tool, the whole intake
  assumption fails. The 46% in the 2025 survey who prefer to research on their own suggests
  they will, but that is a preference for research, not proof of consent to upload.

---

## 17. Sources and estimates

**Sourced**

| Claim | Source |
| --- | --- |
| 2.70 crore new individual policies in 2024-25, down 7.39% | IRDAI Annual Report 2024-25, Table I.9 |
| Life insurance penetration 2.7% of GDP in 2024-25, down from 2.8% | IRDAI Annual Report 2024-25, para I.2.1.8, Table I.7 |
| Cover averages 3.1 times income against a 10 times benchmark; 81% believe under 10 times is enough; perceived 6.4 times; sum assured 70% of GDP against 251% US, 143% Thailand, 153% Malaysia | Bajaj Allianz Life Underinsurance Survey 2025 with NielsenIQ, 2,000 respondents, reported by Business Standard, 26 March 2025 |
| Average age of first-time buyer fell from 33 to 28 | Same survey |
| 61% of SBI Life's APE from bancassurance; agency at 30% of individual APE | SBI Life Integrated Annual Report 2024-25 |
| Engine capabilities, 154-plan catalogue, six agent tools, 7 stress scenarios, live URL | https://github.com/vigneshbs33/outsurance |

**Our estimates, labelled as such throughout**

- Term share of new individual policies: 10% to 15%.
- Share of term proposals triggering a medical: 20% to 30%.
- All-in insurer cost per medical-underwritten case: Rs 1,000 to Rs 1,500.
- Price per decision: Rs 50 to Rs 100.
- Time from proposal to decision today: about a week to ten days.
- Every date in section 13.
- The 10 to 12 week build to pilot.

Where a number in this document is not in one of these two lists, it is arithmetic on the
rows above and is shown as such.

---

## Term-life module (new for this entry)

[`term_life.py`](term_life.py) is the new term-product layer described above,
written for this entry as a working, standard-library-only Python module. It
does not replace the existing May 2026 engine; it is the life-product model
that engine would feed: extracted lab values in, priced term decision with
the reason shown out.

What it contains:

- **Mortality bands** by age, with auditable multiplier bands for BMI, HbA1c,
  LDL cholesterol, systolic blood pressure and smoking status. Every band
  that fires is named in the output, so an underwriter can point at the exact
  row that priced the case.
- **Term product model**: recommended sum assured at the 10x-income benchmark
  (against the 3.1x average actually held), term to age 65 by default with
  maturity capped at 70, level annual/monthly premium from discounted
  mortality over the term, and the loading shown separately from the
  standard premium.
- **Decision**: standard, loaded, refer to a human underwriter, or postpone,
  with a Low/Moderate/High/Critical risk tier.
- **Reason**: one plain-English paragraph naming the values that drove the
  price, plus counterfactuals — what would change it, and by how much
  (for example, bringing HbA1c under 5.7%, or quitting smoking for 12 months).
- **Disclosure/audit log**: every decision can be appended to a hash-chained
  JSON log (`DecisionLog`), committing each entry to the previous entry's
  hash, so a past decision cannot be edited or deleted without breaking
  verification. That log is the record shown to the customer and underwriter.

Bands and rates in the module are illustrative pilot placeholders, labelled
as such in every output; in the pilot they are replaced by the partner
insurer's filed mortality table and underwriting manual. The structure —
band, multiplier, price, reason, audit entry — is what carries over.

Usage:

```bash
python3 term_life.py                     # demo applicant, loaded case
python3 term_life.py --age 28 --bmi 22 --hba1c 5.2 --ldl 90 \
    --systolic 112 --diastolic 72        # standard case
python3 term_life.py --income 1200000 --hba1c 6.1 --smoking current \
    --log decisions.json --json          # priced, logged, machine-readable
python3 -m unittest test_term_life -v    # 12 tests
```
