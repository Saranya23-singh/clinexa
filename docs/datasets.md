# Datasets & Knowledge Base Documentation (Phase 3 Complete)

## 1. Primary Knowledge Base Resources & Provenance

Clinexa Phase 3 integrates structured rare-disease knowledge from official biomedical datasets into a clean local SQLite relational schema (`data/processed/clinexa_kb.sqlite`) and fast index cache (`data/processed/kb_cache.pkl`).

### 1.1 Orphanet / Orphadata Dataset
- **Directory Location**: `datasets/Orphanet/archive-2/`
- **Files Used**:
  - `rare_diseases_info.csv` (11,458 rows): Primary disease list, `OrphaCode`, `Name`, `DisorderType`, `DisorderGroup`, `ICD-10`, `ICD-11`, `MONDO`, `OMIM`, `UMLS`, `MeSH`, `GARD`.
  - `rare_diseases_complete.csv` (11,458 rows): `AgeOfOnset`, `TypeOfInheritance`.
  - `rare_diseases_prevalence.csv` (16,659 rows): Epidemiological prevalence metrics (`PrevalenceClass`, `PrevalenceQualification`).
  - `rare_diseases_genes.csv` (8,376 rows): Disease-gene associations (`GeneSymbol`, `GeneName`, `AssociationType`).
- **Ingestion Summary**:
  - **11,456 unique rare disease entities** ingested.
  - **5,785 diseases** annotated with HPO phenotypes.

### 1.2 Human Phenotype Ontology (HPO) & Annotations
- **Directory Location**: `datasets/HPO/`
- **Files Used**:
  - `hp.obo`: 19,836 active HPO terms, definitions, synonyms, and DAG parent edges.
  - `phenotype.hpoa` (285,604 rows): Disease-phenotype annotations mapped to `ORPHA:XXXX` and `OMIM:XXXX`.
- **Phenotype Associations Ingested**:
  - **208,352 total valid disease-phenotype associations**.
  - All referenced HPO IDs cross-validated against `hp.obo`. Invalid references flagged.

### 1.3 Monarch Initiative Data Integration
- **MONDO Identifiers**: `MONDO:XXXXXXX` IDs integrated for cross-disease mapping.
- **Gene Associations**: 8,376 disease-gene relationships linked to prepare for future genomic reasoning phases.

---

## 2. SQLite Database Schema (`data/processed/clinexa_kb.sqlite`)

```sql
CREATE TABLE diseases (
    disease_id TEXT PRIMARY KEY,
    orpha_code INTEGER,
    omim_id TEXT,
    mondo_id TEXT,
    gard_id TEXT,
    name TEXT NOT NULL,
    disorder_type TEXT,
    disorder_group TEXT,
    icd10 TEXT,
    icd11 TEXT,
    age_of_onset TEXT,
    inheritance TEXT,
    prevalence TEXT
);

CREATE TABLE disease_phenotypes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    disease_id TEXT NOT NULL,
    hpo_id TEXT NOT NULL,
    hpo_name TEXT,
    assertion TEXT,
    frequency_text TEXT,
    frequency_percentage REAL,
    frequency_category TEXT,
    onset TEXT,
    evidence TEXT,
    FOREIGN KEY (disease_id) REFERENCES diseases(disease_id)
);

CREATE TABLE disease_genes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    disease_id TEXT NOT NULL,
    gene_symbol TEXT NOT NULL,
    gene_name TEXT,
    association_type TEXT,
    FOREIGN KEY (disease_id) REFERENCES diseases(disease_id)
);
```

---

## 3. Data Validation Report Summary

- **Total Rare Diseases Ingested**: `11,456`
- **Annotated Diseases (with HPO Phenotypes)**: `5,785` (`50.5%` coverage)
- **Total Valid Phenotype Associations**: `208,352`
- **Malformed / Rejected Records**: `0`
- **Duplicate Records Suppressed**: `0`
