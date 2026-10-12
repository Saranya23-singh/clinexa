import os
import sys
from pathlib import Path

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import random
import json
import numpy as np
import pandas as pd
from typing import List, Dict, Tuple
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report
)
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns

from backend.ranking.knowledge_base import DiseaseKnowledgeBase
from backend.ranking.screening_engine import RareDiseaseScreeningEngine
from backend.models.screening import ScreeningStatus

def build_benchmark_dataset(kb: DiseaseKnowledgeBase, n_rare: int = 100, n_common: int = 100) -> List[Dict]:
    random.seed(42)
    
    # 1. Rare Disease Positive Cases
    eligible_diseases = [d for d in kb.diseases.values() if len(d.phenotypes) >= 3]
    sampled_diseases = random.sample(eligible_diseases, n_rare)
    
    benchmark_cases = []
    
    for idx, d in enumerate(sampled_diseases):
        # Choose 3 to 6 characteristic phenotypes
        char_phenos = [p for p in d.phenotypes if p.frequency_category.value in ('OBLIGATE', 'VERY_FREQUENT', 'FREQUENT')]
        if len(char_phenos) < 3:
            char_phenos = d.phenotypes
        
        sample_k = min(len(char_phenos), random.randint(3, 5))
        chosen = random.sample(char_phenos, sample_k)
        
        terms = [p.hpo_name or p.hpo_id for p in chosen]
        narrative = f"Patient presents with {', '.join(terms[:3])}. Also notes {', '.join(terms[3:])}." if len(terms) > 3 else f"Patient has been experiencing {', '.join(terms)}."
        
        benchmark_cases.append({
            "id": f"RARE-{idx+1:03d}",
            "type": "RARE",
            "ground_truth_label": 1, # 1 = Rare Pattern Present
            "target_disease_id": d.disease_id,
            "target_disease_name": d.name,
            "narrative": narrative,
            "phenotype_terms": terms
        })
        
    # 2. Common / Nonspecific Negative Cases
    common_scenarios = [
        "I am 62 years old and have mild knee pain when walking down stairs.",
        "Experiencing lower back pain and stiffness after lifting heavy boxes in the garden yesterday.",
        "Occasional mild tension headache behind forehead after working on a laptop all day.",
        "Feeling tired and fatigued over the past few days due to poor sleep and long work hours.",
        "Slight soreness in right shoulder after playing tennis over the weekend.",
        "Mild acid reflux and stomach fullness after eating spicy food for dinner.",
        "Dry skin and minor itching on elbows during the cold winter weather.",
        "Occasional tension in neck muscles from sleeping in an awkward position.",
        "I went for a 5km run this morning and my calves and feet feel tired and stiff.",
        "Mild joint ache in fingers after typing on keyboard for 8 hours without breaks."
    ]
    
    for idx in range(n_common):
        base_scenario = common_scenarios[idx % len(common_scenarios)]
        variation = f"{base_scenario} No fever, no numbness, and no vision problems." if idx % 2 == 0 else f"{base_scenario} Otherwise feeling fine."
        benchmark_cases.append({
            "id": f"COMMON-{idx+1:03d}",
            "type": "COMMON",
            "ground_truth_label": 0, # 0 = No Rare Pattern (Common/Nonspecific)
            "target_disease_id": None,
            "target_disease_name": None,
            "narrative": variation,
            "phenotype_terms": []
        })
        
    random.shuffle(benchmark_cases)
    return benchmark_cases

def run_evaluation():
    print("Initializing Clinexa Knowledge Base and Screening Engine...")
    kb = DiseaseKnowledgeBase.get_instance()
    engine = RareDiseaseScreeningEngine.get_instance()
    
    print("Generating reproducible benchmark dataset (N=200: 100 Rare, 100 Common)...")
    dataset = build_benchmark_dataset(kb, n_rare=100, n_common=100)
    
    y_true_binary = []
    y_pred_binary = []
    
    y_true_multiclass = []
    y_pred_multiclass = []
    
    retrieval_ranks = []
    top1_count = 0
    top5_count = 0
    top10_count = 0
    
    print(f"Evaluating {len(dataset)} cases through full screening pipeline...")
    for idx, case in enumerate(dataset):
        res = engine.screen(text=case["narrative"])
        status = res.screening_status
        
        # Ground Truth
        is_rare = (case["ground_truth_label"] == 1)
        y_true_binary.append(1 if is_rare else 0)
        y_true_multiclass.append("RARE" if is_rare else "COMMON")
        
        # Binary Prediction: Positive if Red or Yellow; Negative if Green
        if status in (ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN, ScreeningStatus.INSUFFICIENT_EVIDENCE):
            y_pred_binary.append(1)
        else:
            y_pred_binary.append(0)
            
        # Multiclass Prediction
        if status == ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN:
            pred_class = "RED_POTENTIAL"
        elif status == ScreeningStatus.INSUFFICIENT_EVIDENCE:
            pred_class = "YELLOW_INSUFFICIENT"
        else:
            pred_class = "GREEN_COMMON"
        y_pred_multiclass.append(pred_class)
        
        # Candidate Retrieval Metrics (for Rare Cases)
        if is_rare:
            cand_ids = [c.disease_id for c in res.candidates]
            target_id = case["target_disease_id"]
            if target_id in cand_ids:
                rank = cand_ids.index(target_id) + 1
                retrieval_ranks.append(rank)
                if rank == 1:
                    top1_count += 1
                if rank <= 5:
                    top5_count += 1
                if rank <= 10:
                    top10_count += 1
            else:
                retrieval_ranks.append(None)
                
        if (idx + 1) % 50 == 0:
            print(f"  Processed {idx + 1}/{len(dataset)} cases...")

    # Calculate Binary Classification Metrics
    acc = accuracy_score(y_true_binary, y_pred_binary)
    prec = precision_score(y_true_binary, y_pred_binary, zero_division=0)
    rec = recall_score(y_true_binary, y_pred_binary, zero_division=0)
    f1 = f1_score(y_true_binary, y_pred_binary, zero_division=0)
    cm = confusion_matrix(y_true_binary, y_pred_binary)
    
    tn, fp, fn, tp = cm.ravel()
    spec = tn / (tn + fp) if (tn + fp) > 0 else 0.0
    
    # Calculate Candidate Retrieval Metrics
    n_rare = sum(y_true_binary)
    mrr = sum([1.0 / r for r in retrieval_ranks if r is not None]) / n_rare
    top1_rec = top1_count / n_rare
    top5_rec = top5_count / n_rare
    top10_rec = top10_count / n_rare

    print("\n" + "="*60)
    print("CLINEXA EMPIRICAL EVALUATION METRICS REPORT")
    print("="*60)
    print(f"Sample Size: N = {len(dataset)} (100 Rare Disease Cases, 100 Common/Nonspecific Cases)")
    print(f"True Positives (TP):  {tp}")
    print(f"False Positives (FP): {fp}")
    print(f"True Negatives (TN):  {tn}")
    print(f"False Negatives (FN): {fn}")
    print(f"\nAccuracy:    {acc:.4f} ({acc*100:.2f}%)")
    print(f"Precision:   {prec:.4f} ({prec*100:.2f}%)")
    print(f"Recall (Sensitivity): {rec:.4f} ({rec*100:.2f}%)")
    print(f"Specificity: {spec:.4f} ({spec*100:.2f}%)")
    print(f"F1-Score:    {f1:.4f} ({f1*100:.2f}%)")
    print(f"\nCandidate Retrieval Metrics across 11,456 Orphanet Diseases:")
    print(f"Top-1 Recall:  {top1_rec*100:.2f}% ({top1_count}/{n_rare})")
    print(f"Top-5 Recall:  {top5_rec*100:.2f}% ({top5_count}/{n_rare})")
    print(f"Top-10 Recall: {top10_rec*100:.2f}% ({top10_count}/{n_rare})")
    print(f"Mean Reciprocal Rank (MRR): {mrr:.4f}")
    print("="*60)
    
    # Generate Heatmaps
    os.makedirs("reports", exist_ok=True)
    os.makedirs("frontend/public", exist_ok=True)
    
    # Plot 1: Binary Confusion Matrix Heatmap
    plt.figure(figsize=(7, 6), dpi=300)
    sns.set_theme(style="white")
    
    annot_data = [
        [f"TN = {tn}\n({tn/(tn+fp)*100:.1f}%)", f"FP = {fp}\n({fp/(tn+fp)*100:.1f}%)"],
        [f"FN = {fn}\n({fn/(fn+tp)*100:.1f}%)", f"TP = {tp}\n({tp/(fn+tp)*100:.1f}%)"]
    ]
    
    ax = sns.heatmap(
        cm,
        annot=annot_data,
        fmt="",
        cmap="Blues",
        cbar=True,
        linewidths=1.5,
        linecolor="#1e3a8a",
        xticklabels=["Predicted Common\n(Green)", "Predicted Rare\n(Yellow/Red)"],
        yticklabels=["Actual Common\n(Control)", "Actual Rare\n(Disease)"],
        annot_kws={"size": 13, "weight": "bold", "color": "#0f172a"}
    )
    plt.title("CLINEXA Binary Screening Confusion Matrix Heatmap\n(N=200 Balanced Benchmark Cases)", fontsize=14, weight="bold", pad=15, color="#1e3a8a")
    plt.ylabel("True Clinical Presentation", fontsize=12, weight="bold")
    plt.xlabel("Clinexa Screening Decision", fontsize=12, weight="bold")
    plt.tight_layout()
    
    heatmap_path_1 = "reports/screening_confusion_matrix_heatmap.png"
    plt.savefig(heatmap_path_1)
    plt.savefig("frontend/public/screening_confusion_matrix_heatmap.png")
    plt.close()
    print(f"Saved Binary Heatmap to {heatmap_path_1} and frontend/public/")
    
    # Plot 2: 3-Tier Multi-class Distribution Heatmap
    multiclass_labels = ["COMMON", "RARE"]
    predicted_tiers = ["GREEN_COMMON", "YELLOW_INSUFFICIENT", "RED_POTENTIAL"]
    
    matrix_3tier = np.zeros((2, 3), dtype=int)
    for t, p in zip(y_true_multiclass, y_pred_multiclass):
        r_idx = multiclass_labels.index(t)
        c_idx = predicted_tiers.index(p)
        matrix_3tier[r_idx, c_idx] += 1
        
    plt.figure(figsize=(8.5, 5.5), dpi=300)
    annot_3tier = [
        [f"{matrix_3tier[0,0]}\n(True Negative)", f"{matrix_3tier[0,1]}\n(Borderline FP)", f"{matrix_3tier[0,2]}\n(Direct FP)"],
        [f"{matrix_3tier[1,0]}\n(False Negative)", f"{matrix_3tier[1,1]}\n(Partial Signal)", f"{matrix_3tier[1,2]}\n(Strong Signal)"]
    ]
    
    sns.heatmap(
        matrix_3tier,
        annot=annot_3tier,
        fmt="",
        cmap="YlGnBu",
        cbar=True,
        linewidths=1.5,
        linecolor="#0d9488",
        xticklabels=["GREEN Tier\n(No Rare Pattern)", "YELLOW Tier\n(Insufficient Evidence)", "RED Tier\n(Potential Rare Pattern)"],
        yticklabels=["Actual Common / Benign\n(N=100)", "Actual Rare Disease\n(N=100)"],
        annot_kws={"size": 12, "weight": "bold"}
    )
    plt.title("CLINEXA 3-Tier Decision Stratification Heatmap\n(Calibration Across Clinical Outcomes)", fontsize=13, weight="bold", pad=15, color="#0f172a")
    plt.ylabel("Actual Presentation Type", fontsize=11, weight="bold")
    plt.xlabel("Assigned Screening Outcome Tier", fontsize=11, weight="bold")
    plt.tight_layout()
    
    heatmap_path_2 = "reports/multiclass_decision_heatmap.png"
    plt.savefig(heatmap_path_2)
    plt.savefig("frontend/public/multiclass_decision_heatmap.png")
    plt.close()
    print(f"Saved 3-Tier Multi-class Heatmap to {heatmap_path_2} and frontend/public/")
    
    # Save structured results JSON
    results_json = {
        "sample_size": len(dataset),
        "n_rare": n_rare,
        "n_common": len(dataset) - n_rare,
        "metrics": {
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "specificity": round(spec, 4),
            "f1_score": round(f1, 4)
        },
        "confusion_matrix": {
            "true_positive": int(tp),
            "false_positive": int(fp),
            "true_negative": int(tn),
            "false_negative": int(fn)
        },
        "multiclass_matrix": matrix_3tier.tolist(),
        "candidate_retrieval": {
            "top1_recall": round(top1_rec, 4),
            "top5_recall": round(top5_rec, 4),
            "top10_recall": round(top10_rec, 4),
            "mean_reciprocal_rank": round(mrr, 4)
        }
    }
    
    with open("reports/evaluation_results.json", "w") as f:
        json.dump(results_json, f, indent=2)
    print("Saved evaluation metrics JSON to reports/evaluation_results.json")

if __name__ == "__main__":
    run_evaluation()
