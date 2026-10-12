# CLINEXA — Full Product Expansion Plan & Architecture

## Overview & Objectives
Transform **Clinexa** into a complete, polished, personal rare-disease screening and clinical decision-support platform while preserving its current clinical reasoning pipeline, biomedical knowledge bases (HPO & Orphanet), three-tier outcome framework, and clinical visual identity.

---

## Baseline Verification
- **Automated Tests**: 43/43 unit and integration tests passing (`tests/test_api.py`, `tests/test_clinical_nlp.py`, `tests/test_hpo_loader.py`, `tests/test_knowledge_base.py`, `tests/test_nlp_pipeline.py`, `tests/test_orphanet_loader.py`, `tests/test_phenotype_normalizer.py`, `tests/test_screening_engine.py`).
- **Core Pipeline Intact**: SpaCy NLP extraction, Negation detection, HPO Information Content (IC) weighting, and Orphanet disease ranking verified operational.
- **Git State**: Clean working tree on branch `main` synced with remote `https://github.com/Saranya23-singh/clinexa`.

---

## Milestones & Execution Plan

### Milestone 1: Baseline Establishment & Architecture Design *(Completed)*
- Verified test suite and pipeline integrity.
- Formulated full-stack architecture for user persistence, screening sessions, symptom tracking, PDF reports, and AI Companion.

### Milestone 2: Secure Personal Records & Dashboard
- **Backend Data Layer**: SQLite user store (`data/processed/clinexa_user.sqlite`) with tables for `users`, `screening_sessions`, `symptoms_timeline`, and `reminders`.
- **Authentication API**:
  - Secure PBKDF2-HMAC-SHA256 password hashing.
  - Session tokens with bearer authentication.
  - Endpoints: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `PUT /api/v1/auth/profile`, `POST /api/v1/auth/logout`.
- **Frontend Auth & Personal Dashboard**:
  - `AuthContext.jsx`: User state, login/register modals, authenticated session management.
  - `DashboardView.jsx`: Personal greeting, real metrics calculated from database records, recent screening activity cards, symptom overview, recommended next steps, and empty state.
- **Git Commit & Push**: `feat: add user authentication and personal health dashboard`.

### Milestone 3: Guided Screening Workflow & Session Persistence
- **Enhanced Stepper Workflow**:
  - Step 1: Patient Context (Demographics, onset, duration, severity, progression, family history).
  - Step 2: Clinical Narrative (Rich narrative input with example templates).
  - Step 3: Extraction Review (Interactive chip review where user can review, edit, toggle Present/Absent/Unknown, remove, or add findings).
  - Step 4: Live Processing Indicator with biomedical pipeline stages.
  - Step 5: Detailed Screening Results with 3-outcome badge, candidate conditions, plain-language summary.
  - Step 6: Evidence Explorer (Deep dive into IC weights, supporting vs missing phenotypes).
- **Backend Session APIs**:
  - `POST /api/v1/sessions/save`: Persist in-progress or completed screenings.
  - `GET /api/v1/sessions`: List user's saved screenings.
  - `GET /api/v1/sessions/{id}`: Retrieve full session with original result payload.
  - `DELETE /api/v1/sessions/{id}`: Delete a saved session.
- **Git Commit & Push**: `feat: improve guided screening workflow and session persistence`.

### Milestone 4: Detailed Screening Results, Precautions & Evidence Explanations
- **Clinical Results Experience**:
  - Three-tier outcome status: `NO_SIGNIFICANT_RARE_DISEASE_PATTERN` (Green), `INSUFFICIENT_EVIDENCE` (Amber), `POTENTIAL_RARE_DISEASE_PATTERN` (Rose).
  - Plain-language explanation for non-specialist users.
  - Ranked candidate rare diseases with Orphanet codes, OMIM IDs, match coverage, and Information Content scores.
  - Supporting phenotype breakdown with frequency category.
  - Contradicting & Unreported essential phenotype penalty highlights.
  - Educational Precautions and Next Steps: Questions to ask doctors, relevant tests, when to seek urgent care.
- **Git Commit & Push**: `feat: add evidence-based screening results and clinical precautions`.

### Milestone 5: Screening History, Symptom Tracking & PDF Reports
- **Screening History View**:
  - List of historical screenings with outcome badges, dates, and full inspection modal.
  - Compare symptoms across screenings over time.
- **Symptom Tracker View**:
  - Chronological symptom timeline tracking (Resolved, Improved, Stable, Worsened).
  - Add new symptom check-in or update existing symptoms.
- **Downloadable PDF Health Report**:
  - Backend PDF generation engine using `reportlab`.
  - Endpoint `GET /api/v1/reports/pdf/{session_id}` returning professional clinical report document.
- **Git Commit & Push**: `feat: add screening history, symptom tracking, and downloadable PDF reports`.

### Milestone 6: AI Health Companion, UI Polish & Regression Testing
- **AI Health Companion**:
  - Clinical reasoning assistant grounded in the patient's actual findings and HPO/Orphanet knowledge base.
  - Explains medical terms, translates phenotype codes, helps prepare for doctor visits.
  - Endpoint: `POST /api/v1/companion/chat`.
- **UI & Accessibility Polish**:
  - Clean responsive navigation, modals, accessibility focus states, and print styling.
- **Full Test Suite & Push**:
  - Automated tests covering auth, sessions, PDF generation, and companion endpoints.
  - Final git push and deployment report.
