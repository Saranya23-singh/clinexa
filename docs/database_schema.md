# Database & Knowledge Base Schemas

Clinexa utilizes a hybrid relational and graph data storage architecture powered by SQLite (with NetworkX graph utilities) for high reproducibility, local execution, and straightforward deployment.

---

## 1. Entity-Relationship (ER) Diagram Overview

```
+------------------+         +----------------------------+         +------------------+
|    Diseases      | 1     * | DiseasePhenotypeAssoc      | *     1 |    Phenotypes    |
|------------------|---------|----------------------------|---------|------------------|
| id (PK)          |         | disease_id (FK)            |         | hpo_id (PK)      |
| name             |         | hpo_id (FK)                |         | label            |
| orphanet_id      |         | frequency_category         |         | definition       |
| description      |         | is_essential (boolean)     |         | info_content     |
| min_onset_age    |         +----------------------------+         +--------+---------+
| max_onset_age    |                                                         | 1
+------------------+                                                         |
                                                                             | *
                                                                    +--------+---------+
                                                                    | PhenotypeEdges   |
                                                                    |------------------|
                                                                    | parent_hpo_id    |
                                                                    | child_hpo_id     |
                                                                    +------------------+
```

---

## 2. Relational Schema Definitions (DDL)

### 2.1 `diseases` Table
Stores rare disease entities sourced from Orphanet, Monarch, and GARD.

```sql
CREATE TABLE diseases (
    id TEXT PRIMARY KEY,               -- e.g., 'ORPHA:586' or 'MONDO:0009234'
    name TEXT NOT NULL,                -- e.g., 'Fabry disease'
    orphanet_id TEXT UNIQUE,           -- e.g., 'ORPHA:586'
    gard_id TEXT,                      -- e.g., 'GARD:0006400'
    description TEXT,                  -- Human-readable summary
    min_onset_age INTEGER DEFAULT 0,   -- Minimum typical onset age in years
    max_onset_age INTEGER DEFAULT 120, -- Maximum typical onset age in years
    prevalence TEXT,                   -- e.g., '1-5 / 10 000'
    source_url TEXT NOT NULL
);
```

### 2.2 `phenotypes` Table
Stores Human Phenotype Ontology (HPO) terms and calculated specificity metrics.

```sql
CREATE TABLE phenotypes (
    hpo_id TEXT PRIMARY KEY,          -- e.g., 'HP:0002353'
    label TEXT NOT NULL,              -- e.g., 'Tremor'
    definition TEXT,                  -- Official HPO definition text
    synonyms TEXT,                    -- Pipe-separated list of synonyms
    info_content REAL NOT NULL,       -- Information Content IC = -log2(p)
    ontology_depth INTEGER NOT NULL   -- Depth from root 'HP:0000118'
);
```

### 2.3 `phenotype_edges` Table
Captures the hierarchical directed acyclic graph (DAG) structure of HPO (`is_a` relationships).

```sql
CREATE TABLE phenotype_edges (
    parent_hpo_id TEXT NOT NULL,
    child_hpo_id TEXT NOT NULL,
    PRIMARY KEY (parent_hpo_id, child_hpo_id),
    FOREIGN KEY (parent_hpo_id) REFERENCES phenotypes(hpo_id),
    FOREIGN KEY (child_hpo_id) REFERENCES phenotypes(hpo_id)
);
```

### 2.4 `disease_phenotype_associations` Table
Maps diseases to their annotated phenotype profiles with frequency and diagnostic significance metadata.

```sql
CREATE TABLE disease_phenotype_associations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    disease_id TEXT NOT NULL,
    hpo_id TEXT NOT NULL,
    frequency_category TEXT,          -- e.g., 'VERY_FREQUENT', 'OCCASIONAL', 'OBLIGATE'
    frequency_percentage REAL,        -- e.g., 85.0
    is_essential BOOLEAN DEFAULT 0,   -- 1 if missing feature heavily penalizes score
    evidence_source TEXT NOT NULL,    -- e.g., 'Orphadata_2024'
    FOREIGN KEY (disease_id) REFERENCES diseases(id),
    FOREIGN KEY (hpo_id) REFERENCES phenotypes(hpo_id)
);
```

### 2.5 `synthetic_cases` Table
Stores pre-generated research benchmark patient cases.

```sql
CREATE TABLE synthetic_cases (
    case_id TEXT PRIMARY KEY,         -- e.g., 'SYN-CASE-001'
    category TEXT NOT NULL,           -- 'COMMON', 'RARE', 'AMBIGUOUS', 'INCOMPLETE'
    patient_age INTEGER,
    patient_sex TEXT,
    narrative TEXT NOT NULL,          -- Raw natural language narrative
    expected_outcome TEXT NOT NULL,   -- 'GREEN', 'YELLOW', 'RED'
    ground_truth_disease_id TEXT,     -- FK to diseases(id) if applicable
    present_hpo_ids TEXT NOT NULL,    -- JSON list of present HPO IDs
    absent_hpo_ids TEXT               -- JSON list of absent/negated HPO IDs
);
```

---

## 3. Vector Database Schema (FAISS / ChromaDB)

Document passages from Orphanet and GARD are chunked and indexed into vector collections for RAG retrieval.

```json
{
  "id": "doc_ORPHA_586_summary",
  "text": "Fabry disease is a rare genetic lysosomal storage disease characterized by severe burning pain in hands and feet (acroparesthesia), angiokeratomas, reduced sweating (hypohidrosis), and early corneal opacity...",
  "metadata": {
    "disease_id": "ORPHA:586",
    "disease_name": "Fabry disease",
    "source": "Orphanet",
    "url": "https://www.orpha.net/consor/cgi-bin/OC_Exp.php?Lng=GB&Expert=586",
    "chunk_id": 1
  }
}
```
