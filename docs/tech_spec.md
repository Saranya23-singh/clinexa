# Technical Specification & Component Design

## 1. System Technology Stack

| Layer | Technology / Library | Justification |
|---|---|---|
| **Frontend UI** | React 18, TypeScript, Tailwind CSS, Recharts | Declarative UI, strong typing, clean healthcare styling, responsive charts. |
| **Backend Framework** | Python 3.11+, FastAPI, Uvicorn | Asynchronous execution, native Pydantic schema validation, automatic OpenAPI docs. |
| **NLP & Entity Extraction**| spaCy (`en_core_web_md`), `negspacy`, Transformer embeddings | High-speed POS tagging, entity recognition, and robust rule-based negation. |
| **Biomedical Embeddings** | `sentence-transformers` (`all-MiniLM-L6-v2` / `Bio_ClinicalBERT`) | High-dimensional semantic mapping between clinical phrases and HPO labels. |
| **Vector Search / RAG** | FAISS / ChromaDB, PyPDF / Markdown Parser | Sub-millisecond similarity search across knowledge base reference passages. |
| **Graph & Knowledge Base** | SQLite (with NetworkX for graph traversal) | Lightweight, zero-configuration local relational and graph data structure. |
| **LLM Orchestration** | LiteLLM / Direct SDK (OpenAI `gpt-4o-mini` / Gemini `gemini-1.5-flash`) | Structured JSON outputs, fast latency, cost-effective explainability synthesis. |
| **Testing & Evaluation** | `pytest`, `pytest-cov`, `scikit-learn` | Automated testing and standard machine learning evaluation metrics. |

---

## 2. Directory Structure & Module Responsibilities

```
backend/
├── api/                  # FastAPI router definitions & HTTP endpoints
│   ├── analyze.py        # Main screening endpoint
│   ├── phenotypes.py     # Extraction & mapping endpoints
│   ├── diseases.py       # Disease lookup endpoints
│   └── report.py         # PDF/Markdown report generation
├── models/               # Pydantic request/response schemas & DB ORM models
│   ├── patient.py        # Patient demographics & narrative inputs
│   ├── phenotype.py      # HPO term models & extraction outputs
│   ├── disease.py        # Disease candidates & scoring breakdown
│   └── report.py         # Generated report structure
├── services/             # Orchestration logic linking modules
│   └── pipeline.py       # End-to-end execution pipeline coordinator
├── nlp/                  # Text processing engine
│   ├── cleaner.py        # Text normalization & cleaning
│   ├── extractor.py      # Symptom & clinical entity extractor
│   └── negation.py       # Negation & temporal context identifier
├── phenotype/            # HPO resolution & ontology math
│   ├── hpo_db.py         # HPO SQLite loader & graph representation
│   ├── normalizer.py     # Semantic concept mapper (Embeddings + Cosine similarity)
│   └── ic_calculator.py  # Information Content calculation engine
├── ranking/              # Match & scoring logic
│   ├── safety_filter.py  # Common symptom filter module
│   ├── matcher.py        # Phenotype compatibility scorer
│   └── threshold.py      # 3-outcome classification engine
├── rag/                  # Retrieval Augmented Generation
│   ├── vector_store.py   # FAISS/Chroma store manager
│   └── retriever.py      # Context retriever for top candidate diseases
├── llm/                  # LLM provider wrappers
│   ├── base.py           # Abstract LLM provider interface
│   ├── openai_provider.py# OpenAI API client wrapper
│   ├── gemini_provider.py# Google Gemini API client wrapper
│   └── mock_provider.py  # Mock LLM for offline testing
├── reports/              # Document generation
│   └── generator.py      # Clinical screening report generator
└── utils/                # Helper utilities
    ├── logger.py         # Structured logging configuration
    └── config.py         # Environment variables & system thresholds settings
```

---

## 3. Detailed Technical Workflows

### 3.1 NLP & Negation Processing
```
Raw Clinical Text 
   └─> Tokenization & POS Tagging (spaCy)
   └─> Entity Chunk Extraction
   └─> Negation Processing (negspacy)
         ├─> Negated Entities -> Filtered to "Absent Phenotypes"
         └─> Affirmative Entities -> Retained for "Present Phenotypes"
   └─> Temporal Filtering (Current vs Past History)
```

### 3.2 HPO Phenotype Normalization
1. Candidate clinical phrase vector $v_{\text{phrase}}$ is generated via `sentence-transformers`.
2. Cosine similarity is computed against pre-indexed HPO term embeddings $\{v_{\text{hpo}}\}$.
3. Top HPO candidates ($S_{\text{sim}} > 0.65$) are resolved.
4. Exact synonym dictionary lookup is evaluated in parallel for high-precision override.

### 3.3 Scoring Formulae
Given:
- $P_{\text{patient}}$: Set of confirmed patient HPO terms.
- $D_{\text{phenotypes}}$: Set of HPO terms associated with disease $D$.
- $IC(h)$: Information Content of HPO term $h$, computed as $-\log_2(P(h))$.

$$\text{Match Score } S_{\text{match}}(D) = \sum_{h \in P_{\text{patient}} \cap D_{\text{phenotypes}}} IC(h)$$

$$\text{Missing Penalty } P_{\text{missing}}(D) = \sum_{h \in D_{\text{essential}} \setminus P_{\text{patient}}} \alpha \cdot IC(h)$$

$$\text{Final Score } S_{\text{final}}(D) = \frac{S_{\text{match}}(D) - P_{\text{missing}}(D)}{\sum_{h \in D_{\text{phenotypes}}} IC(h)} \cdot \text{AgeFactor}(D, \text{patient\_age})$$

---

## 4. Latency & Performance SLA Targets

- **NLP Entity Extraction & Negation**: $< 300\text{ ms}$
- **HPO Embedding Matching**: $< 150\text{ ms}$
- **Disease Scoring & Ranking**: $< 200\text{ ms}$
- **RAG Retrieval**: $< 250\text{ ms}$
- **LLM Explanation Generation**: $< 3.0\text{ s}$
- **Total End-to-End API Response**: $< 4.5\text{ s}$
