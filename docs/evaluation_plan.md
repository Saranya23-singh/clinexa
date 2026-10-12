# Academic Research Evaluation & Experimental Plan

## 1. Overview & Research Questions (RQs)

As an academic B.Tech major project, Clinexa must be empirically evaluated using rigorous statistical metrics, synthetic test cases, and baseline model comparisons.

### Research Questions
- **RQ1**: Can the NLP pipeline reliably extract clinical symptoms and normalize them into HPO concepts from unstructured narratives?
- **RQ2**: Does HPO ontology-based phenotype matching improve rare-disease candidate ranking accuracy over traditional symptom keyword matching?
- **RQ3**: Does penalizing missing pathognomonic phenotypes effectively reduce false-positive rare-disease screening alerts?
- **RQ4**: Does incorporating demographic context (age, onset age) improve screening specificity?
- **RQ5**: Does RAG-based context retrieval eliminate hallucinations in GenAI clinical reasoning explanations?
- **RQ6**: Can the hybrid system reliably distinguish common nonspecific symptoms (Outcome GREEN) from true rare-disease phenotype patterns (Outcome RED)?

---

## 2. Quantitative Evaluation Metrics

### 2.1 Screening & Classification Metrics
- **False Positive Rate (FPR)**: $\frac{FP}{FP + TN}$ *(Must be minimized to avoid false rare-disease alarms)*
- **Specificity (True Negative Rate)**: $\frac{TN}{TN + FP}$
- **Sensitivity (Recall)**: $\frac{TP}{TP + FN}$
- **Precision**: $\frac{TP}{TP + FP}$
- **F1-Score**: $2 \cdot \frac{\text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}}$

### 2.2 Disease Ranking Metrics
- **Top-1 Accuracy**: Proportion of cases where the true ground-truth disease is ranked #1.
- **Top-3 Accuracy**: Proportion of cases where the true ground-truth disease is in the top 3 candidates.
- **Top-5 Accuracy**: Proportion of cases where the true ground-truth disease is in the top 5 candidates.

### 2.3 NLP & Extraction Metrics
- **Exact & Soft HPO Mapping Precision/Recall**: Evaluation of concept normalization against gold-standard synthetic narratives.
- **Negation Detection F1-Score**: Accuracy of `negspacy` on present vs. absent phenotype extraction.

### 2.4 RAG & LLM Faithfulness Metrics
- **Retrieval Precision@k**: Relevance of retrieved Orphanet/GARD passages.
- **Faithfulness / Hallucination Rate**: Percentage of LLM summary statements directly supported by retrieved context.

---

## 3. Baseline Models for Comparison

To prove the research value of Clinexa, we implement two baseline models for benchmarking:

1. **Baseline 1: Keyword/Symptom Matching**
   - Simple string/keyword matching against disease symptom lists.
   - Lacks HPO ontology hierarchy, negation awareness, information content weighting, and missing feature penalties.

2. **Baseline 2: Pure Semantic Embedding Matching**
   - Direct cosine similarity between patient narrative embedding and disease description embeddings.
   - Lacks structured phenotype extraction, common symptom filtering, and explicit negative evidence reasoning.

3. **Clinexa Hybrid System (Proposed Framework)**
   - End-to-end pipeline: NLP + Negation + HPO Normalization + Common Symptom Safety Filter + Phenotype IC Scoring + Negative Evidence Penalization + RAG + LLM Explanation.

---

## 4. Evaluation Benchmark Protocol

- **Dataset**: 500+ generated synthetic test cases across 4 categories:
  - **Category A (Common/Nonspecific)**: 150 cases (knee pain, fatigue, mechanical back pain, tension headache).
  - **Category B (Rare Disease Patterns)**: 150 cases (Fabry disease, Gaucher disease, Marfan syndrome, Alkaptonuria, etc.).
  - **Category C (Ambiguous / Overlapping)**: 100 cases (partial overlapping phenotypes).
  - **Category D (Incomplete Information)**: 100 cases (insufficient clinical data).
- **Execution**: Automated evaluation scripts logged in `experiments/` directory outputting confusion matrices and ROC curves.
