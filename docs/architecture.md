# Clinexa System Architecture

## 1. Executive Summary & Design Philosophy

**Clinexa** is an intelligent academic research framework designed for rare disease screening and clinical reasoning. It evaluates patient natural-language symptom descriptions, normalizes them into standardized Human Phenotype Ontology (HPO) concepts, measures semantic and ontological compatibility against rare-disease knowledge bases (Orphanet/Monarch), and provides grounded, explainable screening insights via Retrieval-Augmented Generation (RAG).

### Primary Architectural Guardrail
Clinexa is **NOT** a medical diagnostic system. Its core design philosophy mandates that **it must not force every input patient into a rare-disease prediction**. Nonspecific or common clinical presentations must be filtered out cleanly to prevent diagnostic inflation and panic.

```
                  +-----------------------------------+
                  |      Patient / Clinician UI       |
                  | (React / TypeScript / Tailwind)   |
                  +-----------------+-----------------+
                                    |
                                    v (JSON REST API)
                  +-----------------+-----------------+
                  |      FastAPI Backend Engine       |
                  +-----------------+-----------------+
                                    |
       +----------------------------+----------------------------+
       |                            |                            |
       v                            v                            v
+--------------+           +------------------+         +------------------+
|  NLP & Entity|           |  Common Symptom  |         | Phenotype Match  |
|  Extraction  |---------->|   Safety Layer   |-------->|   & Scoring      |
|  (spaCy/HPO) |           |  (Nonspecific?)  |         |  (Positive/Neg)  |
+--------------+           +------------------+         +--------+---------+
                                                                 |
                                                                 v
                                                        +------------------+
                                                        | 3-Outcome Decision|
                                                        | Threshold Engine |
                                                        +--------+---------+
                                                                 |
                                                                 v
                                                        +------------------+
                                                        |  RAG & LLM       |
                                                        |  Explainability  |
                                                        +------------------+
```

---

## 2. Core System Components

### 2.1 Natural Language Processing (NLP) & Entity Normalization Engine
- **Input**: Free-text patient narrative + optional demographic metadata (age, sex, onset age, duration, family history).
- **Processing**:
  - Sentence segmentation and tokenization.
  - Biomedical entity extraction (symptoms, signs, anatomical sites).
  - Negation detection (`negspacy` / context algorithm) to filter out explicitly negated findings (e.g., *"no headache"*).
  - Semantic embedding via BioBERT / `sentence-transformers` mapped against HPO concept embeddings.
  - Concept resolution to HPO IDs (e.g., `HP:0002353` for *Tremor*).

### 2.2 Common Symptom Safety Layer
- Identifies whether the input features consist solely of common, nonspecific clinical manifestations (e.g., isolated fatigue, knee pain, mild headache).
- Computes an **Information Content (IC)** score for extracted phenotypes based on HPO ontology depth.
- If all extracted phenotypes fall below the specificity threshold $\tau_{\text{spec}}$, execution routes directly to **Outcome GREEN** without scoring rare diseases.

### 2.3 Transparent Phenotype Matching & Negative Evidence Engine
- Calculates a multi-faceted **Phenotype Compatibility Score** $S(D, P)$ for candidate diseases $D$ given patient phenotypes $P$:
  $$S(D, P) = w_{\text{pos}} \cdot S_{\text{pos}} + w_{\text{IC}} \cdot S_{\text{IC}} + w_{\text{age}} \cdot S_{\text{age}} - w_{\text{neg}} \cdot P_{\text{missing}}$$
- **Positive Feature Alignment ($S_{\text{pos}}$)**: Overlap between patient phenotypes and disease-annotated phenotypes weighted by frequency.
- **Information Content Weighting ($S_{\text{IC}}$)**: Higher weight given to rare, highly specific phenotypes.
- **Age / Onset Compatibility ($S_{\text{age}}$)**: Penalizes diseases whose typical onset age conflicts with patient demographics.
- **Negative / Missing Feature Penalty ($P_{\text{missing}}$)**: Penalizes candidate diseases if pathognomonic or highly characteristic features of that disease are absent from patient findings.

### 2.4 Three-Outcome Decision Threshold Engine
Evaluates candidate scores against calibrated thresholds to categorize the case into one of three distinct clinical tiers:

| Tier | Category | Output Label | Description |
|---|---|---|---|
| **GREEN** | Low Specificity / Negative | *"No strong rare-disease pattern detected"* | Features are common, nonspecific, or lack sufficient phenotypic specificity. |
| **YELLOW**| Ambiguous / Incomplete | *"Insufficient evidence — further clinical evaluation required"* | Partial overlap exists, but crucial pathognomonic features are missing or ambiguous. |
| **RED**   | High Specificity Pattern | *"Potential rare-disease phenotype pattern identified — specialist evaluation recommended"* | Strong multi-phenotype alignment with high specificity and compatible onset profile. |

*Note: Numerical thresholds ($\tau_{\text{green}}, \tau_{\text{yellow}}, \tau_{\text{red}}$) are externalized in configuration and calibrated via validation datasets.*

### 2.5 RAG & GenAI Explainability Engine
- Retrieves factual reference documents from local Orphanet, HPO, and GARD vector indices for top candidate diseases.
- Constructs a constrained prompt containing only retrieved context and deterministic scoring outputs.
- Invokes LLM (OpenAI / Gemini) to synthesize an explainable, human-readable clinical reasoning summary.
- **Strict Guardrail**: The LLM is prohibited from inventing clinical findings or delivering direct diagnoses.

---

## 3. Data & Communication Flow

1. **User Submission**: React frontend sends POST payload to `/api/analyze`.
2. **NLP Extraction**: `spacy_extractor` parses text $\rightarrow$ outputs positive phenotypes + negated phenotypes.
3. **HPO Resolution**: `phenotype_normalizer` maps phrases to HPO terms with mapping confidence scores.
4. **Safety Check**: `common_symptom_filter` checks max IC score. If nonspecific $\rightarrow$ returns GREEN response immediately.
5. **Disease Scoring**: `ranking_engine` queries knowledge base $\rightarrow$ ranks candidates $\rightarrow$ calculates positive & missing evidence scores.
6. **Classification**: Threshold rules assign GREEN, YELLOW, or RED status.
7. **RAG Context Retrieval**: `rag_service` fetches text passages from GARD/Orphanet for top matches.
8. **Explanation Synthesis**: `llm_service` generates clinical summary grounded in retrieved text.
9. **Response Delivery**: Frontend renders 3-tier visual card, evidence tree, and downloadable clinical report.
