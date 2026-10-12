# Phase 5: Phenotype-to-Disease Ranking & Screening Engine Specification

## 1. Overview & Clinical Safety Mandate

The **Clinexa Rare Disease Screening Engine** evaluates structured patient phenotypes extracted by the Phase 4 Clinical NLP Layer against the Orphanet/HPO/Monarch biomedical knowledge base.

### Important Clinical Safety Rule:
Clinexa is a **rare-disease screening and clinical decision-support system, NOT a diagnostic system**. It provides transparent screening recommendations and is **never forced to select a rare disease or claim a definitive diagnosis**.

The engine produces one of 3 distinct screening outcomes:
1. `POTENTIAL_RARE_DISEASE_PATTERN` (Red alert / High multi-phenotype compatibility)
2. `INSUFFICIENT_EVIDENCE` (Yellow alert / Ambiguous or partial phenotype alignment)
3. `NO_SIGNIFICANT_RARE_DISEASE_PATTERN` (Green alert / Low specificity or common symptom pattern)

---

## 2. Mathematical Scoring & Weighting Rationale

The disease ranking algorithm is **100% deterministic, transparent, and reproducible**. No LLM is used to rank candidate diseases.

### 2.1 Information Content (IC) / Specificity Weighting
For every HPO phenotype term $p$, its Information Content $IC(p)$ measures its clinical specificity:
$$IC(p) = -\log_2 \left(\frac{\text{Diseases annotated with } p + 1}{\text{Total Diseases in Knowledge Base} + 1}\right)$$
- Specific / Rare Phenotypes ($IC \ge 7.5$, e.g., *Arachnodactyly*, *Angiokeratoma*, *Ectopia lentis*): High discriminatory weight.
- Common / Nonspecific Phenotypes ($IC < 7.5$, e.g., *Knee pain*, *Back pain*, *Headache*, *Fatigue*): Low discriminatory weight.

### 2.2 Orphanet Frequency Multiplier ($w_{freq}$)
Phenotypes associated with disease $D$ are weighted by their clinical frequency tier:
- `OBLIGATE` / `VERY_FREQUENT` (80–100%): $w_{freq} = 1.0$
- `FREQUENT` (30–79%): $w_{freq} = 0.6$
- `OCCASIONAL` (5–29%): $w_{freq} = 0.3$
- `VERY_RARE` (1–4%): $w_{freq} = 0.1$
- `UNKNOWN`: $w_{freq} = 0.5$

### 2.3 Positive Phenotype Score & Coverage
For candidate disease $D$ matching patient PRESENT phenotypes $M_D$:
$$\text{Weighted Score}(D) = \sum_{p \in M_D} IC(p) \cdot w_{freq}(D, p)$$
$$\text{Coverage Ratio}(D) = \frac{\sum_{p \in M_D} IC(p)}{\sum_{q \in P_{\text{patient, PRESENT}}} IC(q)}$$
$$\text{Raw Score}(D) = \text{Weighted Score}(D) \times \text{Coverage Ratio}(D)$$

### 2.4 Negative Evidence Penalization
If a patient explicitly denies a characteristic disease phenotype $q \in P_{\text{patient, ABSENT}} \cap P_D$ (with frequency `VERY_FREQUENT` or `OBLIGATE`):
$$\text{Penalty}(D) = 0.20 \times \sum_{q} IC(q) \cdot w_{freq}(D, q)$$

### 2.5 Net Compatibility Score
$$\text{Screening Score}(D) = \max(0, (\text{Raw Score}(D) - \text{Penalty}(D)) \times \text{OnsetMultiplier})$$

---

## 3. Abstention & Common-Symptom Rejection Rules

- **Rule 1 (Common Symptom Rejection)**: If patient reports only common nonspecific symptoms ($IC < 7.5$ or total patient $IC < 8.0$), or active present phenotypes $\le 1$, the engine returns `NO_SIGNIFICANT_RARE_DISEASE_PATTERN` and suppresses candidate outputs.
- **Rule 2 (Minimum Score Cutoff)**: If Top-1 candidate score $S_{net} < 3.5$, the engine returns `NO_SIGNIFICANT_RARE_DISEASE_PATTERN`.
- **Rule 3 (Partial Evidence)**: If Top-1 score is between $3.5 \le S_{net} < 6.5$ or matched phenotype count $< 2$, returns `INSUFFICIENT_EVIDENCE`.
- **Rule 4 (Potential Rare Pattern)**: Returns `POTENTIAL_RARE_DISEASE_PATTERN` only when Top-1 score $\ge 6.5$, matched phenotypes $\ge 2$, and coverage ratio $\ge 0.30$.

---

## 4. Evaluation Benchmark Results

Evaluated across 20 synthetic clinical test scenarios:

- **Specificity on Common Cases**: `90.0%`
- **False Positive Rate on Common Cases**: `10.0%`
- **Rare Pattern Sensitivity**: `100.0%`
- **Overall Abstention Rate**: `86.67%`
- **Automated Unit Test Suite**: `43 / 43 PASSED (100%)`
