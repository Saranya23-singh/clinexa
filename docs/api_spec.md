# OpenAPI / REST API Specification

## Base URL
`/api/v1`

---

## 1. Endpoints Overview

| Method | Endpoint | Description |
|---|---|---|
| **POST** | `/api/analyze` | Full end-to-end patient assessment and screening pipeline. |
| **POST** | `/api/extract-phenotypes` | NLP text extraction & HPO normalization without disease ranking. |
| **POST** | `/api/rank-diseases` | Phenotype match scoring & candidate ranking. |
| **POST** | `/api/retrieve-evidence` | RAG reference passage retrieval for specified diseases. |
| **POST** | `/api/generate-report` | Structured Markdown / PDF clinical screening report generation. |
| **GET**  | `/api/diseases/{id}` | Detailed disease metadata lookup. |
| **GET**  | `/api/health` | Service health check and loaded model status. |

---

## 2. Detailed Schemas & Payload Examples

### 2.1 POST `/api/analyze`

#### Request Payload (`PatientAssessmentRequest`)
```json
{
  "narrative": "My 24-year-old brother has suffered from burning pain in his hands and feet since childhood. He notices reduced sweating during exercise and developed small dark red spots on his lower abdomen.",
  "demographics": {
    "age": 24,
    "sex": "MALE",
    "onset_age": 10,
    "duration_months": 168,
    "progression": "PROGRESSIVE",
    "family_history": "Maternal uncle had kidney failure at age 40"
  },
  "options": {
    "include_rag_explanation": true,
    "max_candidates": 5
  }
}
```

#### Response Payload (`PatientAssessmentResponse`)
```json
{
  "assessment_id": "CLIN-2026-88219",
  "timestamp": "2026-08-20T22:30:00Z",
  "outcome_tier": "RED",
  "outcome_title": "Potential rare-disease phenotype pattern identified",
  "outcome_recommendation": "Specialist evaluation recommended.",
  "extracted_phenotypes": [
    {
      "phrase": "burning pain in his hands and feet",
      "hpo_id": "HP:0003401",
      "hpo_label": "Paresthesia",
      "confidence": 0.92,
      "is_negated": false,
      "info_content": 6.84
    },
    {
      "phrase": "reduced sweating",
      "hpo_id": "HP:0000966",
      "hpo_label": "Hypohidrosis",
      "confidence": 0.95,
      "is_negated": false,
      "info_content": 8.12
    },
    {
      "phrase": "small dark red spots on lower abdomen",
      "hpo_id": "HP:0001014",
      "hpo_label": "Angiokeratoma",
      "confidence": 0.89,
      "is_negated": false,
      "info_content": 9.45
    }
  ],
  "common_symptom_assessment": {
    "is_purely_nonspecific": false,
    "max_information_content": 9.45,
    "safety_filter_passed": true,
    "explanation": "Specific clinical phenotypes detected (Angiokeratoma, Hypohidrosis) exceeding nonspecific safety threshold."
  },
  "ranked_candidates": [
    {
      "rank": 1,
      "disease_id": "ORPHA:586",
      "disease_name": "Fabry disease",
      "compatibility_score": 0.885,
      "supporting_phenotypes": [
        {"hpo_id": "HP:0003401", "label": "Paresthesia"},
        {"hpo_id": "HP:0000966", "label": "Hypohidrosis"},
        {"hpo_id": "HP:0001014", "label": "Angiokeratoma"}
      ],
      "missing_essential_phenotypes": [
        {"hpo_id": "HP:0000083", "label": "Renal insufficiency (Late onset feature)"}
      ],
      "age_compatibility": "COMPATIBLE",
      "evidence_sources": ["Orphanet", "GARD"]
    }
  ],
  "explanation": {
    "summary": "The patient profile demonstrates a highly specific triad of acroparesthesia, hypohidrosis, and angiokeratomas presenting in early adulthood...",
    "grounded_sources": [
      {
        "source_name": "Orphanet ORPHA:586",
        "url": "https://www.orpha.net/consor/cgi-bin/OC_Exp.php?Lng=GB&Expert=586",
        "snippet": "Fabry disease presents with classic symptoms of acroparesthesias, hypohidrosis, and characteristic cutaneous angiokeratomas..."
      }
    ]
  },
  "disclaimer": "Clinexa is an academic research prototype for screening assistance and clinical reasoning. It is NOT a medical diagnostic system."
}
```

---

## 3. Pydantic Python Schema Definitions

```python
from pydantic import BaseModel, Field
from typing import List, Optional

class DemographicsInput(BaseModel):
    age: Optional[int] = Field(None, ge=0, le=120)
    sex: Optional[str] = Field(None, regex="^(MALE|FEMALE|OTHER)$")
    onset_age: Optional[int] = Field(None, ge=0, le=120)
    duration_months: Optional[int] = Field(None, ge=0)
    progression: Optional[str] = Field(None)
    family_history: Optional[str] = Field(None)

class PatientAssessmentRequest(BaseModel):
    narrative: str = Field(..., min_length=10, description="Natural language patient symptom description")
    demographics: Optional[DemographicsInput] = None
```
