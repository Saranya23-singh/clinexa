# CLINEXA
### *An Intelligent AI Framework for Rare Disease Screening and Clinical Reasoning*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-green.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5-purple.svg)](https://vitejs.dev/)

---

## ⚠️ Academic Disclaimer

> **CRITICAL NOTICE**: **Clinexa is an academic research prototype for clinical decision-support investigation.**
> It is **NOT** a diagnostic system and must **NEVER** be used to diagnose a patient, prescribe treatments, or replace qualified medical professionals.

---

## 1. Project Overview & Objectives

**Clinexa** investigates how Natural Language Processing (NLP), Computational Linguistics, Human Phenotype Ontology (HPO) concepts, and Information Content (IC) weighting can be combined to screen patient symptom descriptions for potential rare-disease patterns.

A major challenge in rare disease screening is that many symptoms are common and nonspecific (e.g., fatigue, headache, back pain). **Clinexa is explicitly engineered to avoid false-positive rare-disease predictions** by enforcing a strict common-symptom safety layer, penalizing missing characteristic phenotypes, and supporting a three-outcome decision framework.

---

## 2. Core Architectural Features

### 🛡️ Common Symptom Safety Layer
Prevents common complaints (e.g., isolated knee pain or muscle strain) from incorrectly matching rare diseases simply because those symptoms appear in disease phenotype databases.

### ⚖️ Three-Outcome Screening System
- **🟢 GREEN (`NO_SIGNIFICANT_RARE_DISEASE_PATTERN`)**: Symptoms are common/nonspecific or lack sufficient discriminatory specificity.
- **🟡 YELLOW (`INSUFFICIENT_EVIDENCE`)**: Partial phenotype overlap exists, but crucial pathognomonic features are missing or unconfirmed.
- **🔴 RED (`POTENTIAL_RARE_DISEASE_PATTERN`)**: High-specificity multi-phenotype alignment detected across rare-disease knowledge bases.

### 🔍 Negative Evidence & Missing Feature Penalization
Calculates compatibility scores by rewarding positive phenotype alignment while explicitly penalizing candidate diseases if key expected pathognomonic features are reported absent.

### 🧠 Semantic HPO Normalization
Maps patient natural language descriptions to standardized Human Phenotype Ontology (HPO) terms using exact matches, synonyms, and pre-computed SentenceTransformer embeddings (`all-MiniLM-L6-v2`).

---

## 3. Technology Stack

- **Backend**: Python 3.11, FastAPI, Uvicorn, Pydantic v2, PyTorch, Sentence-Transformers, NetworkX, SQLite
- **NLP & Phenotypes**: SpaCy, HPO (Human Phenotype Ontology), Orphanet/Orphadata knowledge base
- **Frontend**: React 18, Vite 5, Tailwind CSS / Vanilla CSS, Lucide Icons
- **Testing**: Pytest, FastAPI TestClient, Starlette

---

## 4. Repository Structure

```
CLINEXA/
├── frontend/             # React + Vite application
│   ├── src/
│   │   ├── api/          # Centralized API client (clinexaApi.js)
│   │   ├── components/   # Stepper, Review, and Results UI cards
│   │   ├── context/      # ScreeningContext state management
│   │   └── views/        # ScreeningWizardView, ReportView, Dashboard
│   ├── .env.example      # Frontend environment template
│   └── vite.config.js    # Vite configuration & LAN proxy
├── backend/              # FastAPI Python backend engine
│   ├── api/              # REST API endpoints (screening, phenotypes, diseases, nlp)
│   ├── models/           # Pydantic data schemas
│   ├── nlp/              # Symptom extraction, negation & context analyzer
│   ├── phenotype/        # HPO loader & semantic embedding normalizer
│   ├── ranking/          # Disease ranking & screening engine
│   └── main.py           # FastAPI entry point & CORS configuration
├── datasets/             # Raw biomedical ontologies & disease associations
│   ├── HPO/              # hp.obo (Ontology) & phenotype.hpoa (Annotations)
│   ├── Orphanet/         # Orphanet disease annotations & natural history
│   └── NLP_Symptoms/     # Clinical text training sets
├── data/
│   └── processed/        # SQLite KB, embeddings, and precomputed caches
├── docs/                 # System architecture, API specs & evaluation plans
├── tests/                # Automated pytest unit & integration test suite
├── RUN_CLINEXA.md        # Quick commands for local and LAN execution
├── pytest.ini            # Pytest path configuration
├── requirements.txt      # Python dependencies
└── README.md             # Project master overview
```

---

## 5. Prerequisites

- **Python**: 3.11+
- **Node.js**: v18+ (tested on v22.14)
- **npm**: v9+ (tested on v10.9)
- **OS**: macOS, Linux, or Windows (tested on macOS)

---

## 6. Installation & Setup

### Backend Setup

1. Create and activate a Python 3.11 virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```

### Frontend Setup

1. Install frontend packages:
   ```bash
   cd frontend
   npm install
   ```
2. Configure frontend environment variables:
   ```bash
   cp .env.example .env
   ```
   *(By default, `VITE_API_BASE_URL` points to your backend API)*

---

## 7. Running the Application

### Option A: Local Access Only

**Terminal 1 (Backend):**
```bash
source .venv/bin/activate
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

### Option B: Local Network Access (Friends on Same Wi-Fi)

To allow colleagues or friends on the same Wi-Fi network to test the application from their phones or laptops:

1. Determine your Mac's LAN IP address:
   ```bash
   ipconfig getifaddr en0
   # e.g., 192.168.0.236
   ```

2. Start the Backend listening on all interfaces (`0.0.0.0`):
   ```bash
   source .venv/bin/activate
   uvicorn backend.main:app --host 0.0.0.0 --port 8000
   ```

3. Start the Frontend listening on all interfaces (`0.0.0.0`):
   ```bash
   cd frontend
   npm run dev -- --host 0.0.0.0 --port 3000
   ```

4. Have friends visit:
   ```
   http://<YOUR_LAN_IP>:3000
   # e.g. http://192.168.0.236:3000
   ```

---

## 8. Stopping the Servers

Press `Ctrl + C` in both terminal windows.

To release ports if needed:
```bash
lsof -ti:8000 | xargs kill -9
lsof -ti:3000 | xargs kill -9
```

---

## 9. API Endpoints Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | System health check and component status |
| `POST` | `/api/v1/screen` | Primary rare-disease screening on patient narrative |
| `POST` | `/api/v1/nlp/analyze` | Clinical entity extraction, negation, and temporal parsing |
| `POST` | `/api/v1/phenotypes/normalize` | Normalize raw text to standardized HPO concepts |
| `GET` | `/api/v1/phenotypes/{hpo_id}` | Lookup HPO term details, hierarchy & Information Content |
| `GET` | `/api/v1/diseases/{disease_id}` | Lookup rare disease record, phenotypes & OMIM/ORPHA codes |
| `GET` | `/api/v1/diseases/search?q=...` | Search rare diseases by name |

Full interactive OpenAPI Swagger documentation is available at **`/docs`**.

---

## 10. Datasets, Knowledge Base & Licenses

Clinexa integrates public scientific datasets under open research licenses:

- **Human Phenotype Ontology (HPO)**: `datasets/HPO/hp.obo` and `phenotype.hpoa` ([HPO License / CC0 / Open Access](https://hpo.jax.org/)).
- **Orphanet / Orphadata**: Rare disease phenotypes, prevalence, and natural history ([Creative Commons Attribution 4.0](https://www.orpha.net/)).
- **Precomputed Indices**: `data/processed/` contains pre-built SQLite indexes, HPO term caches, and sentence embeddings for rapid startup.

*For detailed source attribution and licensing, see [`docs/data_sources_licenses.md`](docs/data_sources_licenses.md).*

---

## 11. Automated Testing

Run the full pytest suite:
```bash
.venv/bin/pytest tests/
```
All 43 unit and integration tests validate:
- Clinical NLP & negation extraction
- HPO ontology parsing and Information Content calculation
- Orphanet disease record ingestion
- Semantic phenotype normalization
- Multi-phenotype ranking & common-symptom abstention

---

## 12. Troubleshooting

- **Firewall blocking friends**: On macOS, check **System Settings > Network > Firewall** and permit incoming connections for `Python` and `node`.
- **Port already in use**: Kill existing processes using `lsof -ti:8000 | xargs kill -9` or `lsof -ti:3000 | xargs kill -9`.
- **Missing packages**: Ensure you ran `source .venv/bin/activate` before starting the backend.
- **Changed Wi-Fi IP**: Run `ipconfig getifaddr en0` to verify your Mac's current IP address on the Wi-Fi network.

---

## 13. Research Status & Roadmap

- [x] **Phase 1**: System Architecture, Specifications & Repository Setup
- [x] **Phase 2**: HPO Data Integration & Phenotype Normalization Pipeline
- [x] **Phase 3**: Orphanet/Orphadata Disease Knowledge Base Ingestion
- [x] **Phase 4**: NLP Symptom Extraction, Negation Detection & Context Understanding
- [x] **Phase 5**: Phenotype-to-Disease Ranking & Rare-Disease Screening Engine
- [ ] **Phase 6**: Common-Symptom Safety Filter Enhancements
- [ ] **Phase 7**: Negative Evidence & Age/Onset Penalization Engine
- [ ] **Phase 8**: RAG Vector Knowledge Base Build
- [ ] **Phase 9**: LLM Evidence-Grounded Explanation Integration
- [ ] **Phase 10**: Doctor Dashboard & Clinical Report Generation
- [ ] **Phase 11**: Synthetic Benchmark Case Generator (500+ Cases)
- [ ] **Phase 12**: Baseline Models & Quantitative Evaluation (RQ1–RQ6)
- [ ] **Phase 13**: Error Analysis & False-Positive Calibration
- [ ] **Phase 14**: UI/UX Polish, Security Audit & Final Documentation
