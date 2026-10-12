# Clinical NLP Pipeline & Context Understanding (Phase 4 Specification)

## 1. Overview

The **Clinexa Clinical NLP Layer** converts unstructured, natural-language patient descriptions into standardized, context-aware `ClinicalObservation` structures.

The pipeline ensures:
- **No Rare Disease Classification Ahead of Schedule**: Symptoms are parsed into clinical observations without forcing diagnosis or rare-disease conclusions.
- **Negative Evidence Preservation**: Explicitly negated symptoms are assigned `status = ABSENT` rather than being discarded.
- **Unmentioned Absence Prevention**: Symptoms not mentioned in narrative are NOT assumed absent; missing symptoms remain `UNKNOWN`.
- **Family History Isolation**: Symptoms of relatives are captured as `status = FAMILY_HISTORY` with specified `relative` entity (e.g. `mother`, `father`), preventing false attribution to the patient.
- **Historical Context Differentiation**: Past/childhood symptoms are categorized as `status = HISTORICAL` to differentiate active present symptoms.
- **Qualifier & Temporal Annotation**: Anatomical locations (`body_site`), progression patterns (`PROGRESSIVE`, `STABLE`, `INTERMITTENT`), severity levels, and durations (`duration_months`) are extracted.

---

## 2. Clinical Observation Data Schema (`ClinicalObservation`)

```json
{
  "original_text": "progressive weakness in my legs",
  "hpo_id": "HP:0001324",
  "hpo_term": "Muscle weakness",
  "status": "PRESENT",
  "confidence": 0.92,
  "body_site": "legs",
  "relative": null,
  "temporal_expression": "for two years",
  "duration_months": 24,
  "onset_age": null,
  "progression": "PROGRESSIVE",
  "severity": "UNKNOWN",
  "information_content": 6.505,
  "specificity_category": "HIGHLY_SPECIFIC",
  "source_sentence": "I have progressive weakness in my legs for two years."
}
```

---

## 3. Pipeline Processing Flow

```
Raw Patient Text
       │
       ▼
Sentence Segmentation (TextPreprocessor)
       │
       ▼
Clause Splitting & Conjunction Resolution
       │
       ▼
Family History Detection (FamilyHistoryDetector)
       │
       ▼
Historical Context Detection (HistoricalDetector)
       │
       ▼
Symptom Phrase Candidate Extraction (SymptomExtractor)
       │
       ▼
Explicit Negation Detection (NegationDetector)
       │
       ▼
Anatomical & Qualifier Extraction (BodySite, Temporal, Qualifiers)
       │
       ▼
Phase 2 HPO Normalization (PhenotypeNormalizer)
       │
       ▼
Structured Observation Output (ClinicalObservation)
```

---

## 4. Benchmark Performance & Evaluation Metrics

Evaluated on 15 synthetic clinical test scenarios:

- **Extraction Precision**: `89.47%`
- **Extraction Recall**: `100.0%`
- **Extraction F1 Score**: `94.4%`
- **Context Classification Accuracy**: `86.67%`
- **HPO Normalization Success Rate**: `68.42%`
- **Unresolved Rate**: `31.58%` (non-medical / unknown phrases mapped safely without fabrication)
- **Unit Test Pass Rate**: `32 / 32 tests (100%)`
