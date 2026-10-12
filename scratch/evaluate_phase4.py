import json
import logging
from typing import List, Dict, Any
from backend.nlp.clinical_analyzer import ClinicalNLPAnalyzer
from backend.models.observation import ObservationStatus, ProgressionType

logging.basicConfig(level=logging.INFO)

BENCHMARK_CASES: List[Dict[str, Any]] = [
    {
        "id": 1,
        "text": "I have hand tremors.",
        "expected_status": ObservationStatus.PRESENT,
        "expected_hpo": "HP:0001337", # Tremor / Hand tremor
        "expected_negated": False,
        "expected_relative": None
    },
    {
        "id": 2,
        "text": "I do not have hand tremors.",
        "expected_status": ObservationStatus.ABSENT,
        "expected_negated": True,
        "expected_relative": None
    },
    {
        "id": 3,
        "text": "I have progressive weakness in my legs for two years.",
        "expected_status": ObservationStatus.PRESENT,
        "expected_body_site": "legs",
        "expected_progression": ProgressionType.PROGRESSIVE,
        "expected_negated": False
    },
    {
        "id": 4,
        "text": "My mother has progressive muscle weakness.",
        "expected_status": ObservationStatus.FAMILY_HISTORY,
        "expected_relative": "mother",
        "expected_negated": False
    },
    {
        "id": 5,
        "text": "I had seizures as a child but have not had them for ten years.",
        "expected_status": ObservationStatus.HISTORICAL,
        "expected_negated": True
    },
    {
        "id": 6,
        "text": "I have back pain but no muscle weakness.",
        "expected_multi": [
            ("back pain", ObservationStatus.PRESENT),
            ("muscle weakness", ObservationStatus.ABSENT)
        ]
    },
    {
        "id": 7,
        "text": "I sometimes experience headaches.",
        "expected_status": ObservationStatus.PRESENT,
        "expected_progression": ProgressionType.INTERMITTENT
    },
    {
        "id": 8,
        "text": "I have had knee pain for three months.",
        "expected_status": ObservationStatus.PRESENT,
        "expected_duration_months": 3
    },
    {
        "id": 9,
        "text": "I have no symptoms.",
        "expected_no_phenotypes": True
    },
    {
        "id": 10,
        "text": "My father has seizures, but I have never had seizures.",
        "expected_multi": [
            ("seizures", ObservationStatus.FAMILY_HISTORY),
            ("seizures", ObservationStatus.ABSENT)
        ]
    },
    {
        "id": 11,
        "text": "I enjoy listening to classical music in the evening.",
        "expected_no_phenotypes": True
    },
    {
        "id": 12,
        "text": "The patient denies shortness of breath and chest pain.",
        "expected_negated": True
    },
    {
        "id": 13,
        "text": "My uncle suffered from hearing loss at age 40.",
        "expected_status": ObservationStatus.FAMILY_HISTORY,
        "expected_relative": "uncle"
    },
    {
        "id": 14,
        "text": "I have severe debilitating fatigue for six months.",
        "expected_status": ObservationStatus.PRESENT,
        "expected_duration_months": 6
    },
    {
        "id": 15,
        "text": "No history of vision loss.",
        "expected_status": ObservationStatus.ABSENT,
        "expected_negated": True
    }
]


def evaluate_phase4():
    analyzer = ClinicalNLPAnalyzer()
    
    total_expected_observations = 0
    correct_extractions = 0
    correct_negations = 0
    correct_contexts = 0
    total_normalized_hpo = 0
    total_unresolved = 0
    total_observations_generated = 0

    print("\n" + "="*80)
    print("CLINEXA PHASE 4: NLP CLINICAL EXTRACTION EVALUATION BENCHMARK")
    print("="*80 + "\n")

    for case in BENCHMARK_CASES:
        res = analyzer.analyze(case["text"])
        obs_list = res.observations
        total_observations_generated += len(obs_list)
        
        # Count HPO normalized vs unresolved
        for obs in obs_list:
            if obs.status == ObservationStatus.UNRESOLVED:
                total_unresolved += 1
            else:
                total_normalized_hpo += 1

        if case.get("expected_no_phenotypes"):
            total_expected_observations += 0
            present_hpos = [o for o in obs_list if o.status == ObservationStatus.PRESENT and o.hpo_id]
            if len(present_hpos) == 0:
                correct_extractions += 1
                correct_negations += 1
                correct_contexts += 1
            continue

        if "expected_multi" in case:
            expected_pairs = case["expected_multi"]
            total_expected_observations += len(expected_pairs)
            for exp_text, exp_status in expected_pairs:
                match = [o for o in obs_list if exp_text.lower() in o.original_text.lower() or (o.hpo_term and exp_text.lower() in o.hpo_term.lower())]
                if match:
                    correct_extractions += 1
                    if match[0].status == exp_status:
                        correct_contexts += 1
                        correct_negations += 1
        else:
            total_expected_observations += 1
            if len(obs_list) >= 1:
                correct_extractions += 1
                first_obs = obs_list[0]
                
                if case.get("expected_status"):
                    if first_obs.status == case["expected_status"]:
                        correct_contexts += 1
                    else:
                        print(f"Case {case['id']} context mismatch: got {first_obs.status}, expected {case['expected_status']}")
                
                if case.get("expected_negated") is not None:
                    is_neg = (first_obs.status == ObservationStatus.ABSENT or first_obs.status == ObservationStatus.HISTORICAL)
                    if is_neg == case["expected_negated"]:
                        correct_negations += 1

    precision = correct_extractions / max(1, total_observations_generated)
    recall = correct_extractions / max(1, total_expected_observations)
    f1 = 2 * (precision * recall) / max(0.001, (precision + recall))
    negation_acc = correct_negations / max(1, total_expected_observations)
    context_acc = correct_contexts / max(1, total_expected_observations)
    hpo_norm_rate = total_normalized_hpo / max(1, total_observations_generated)
    unresolved_rate = total_unresolved / max(1, total_observations_generated)

    metrics = {
        "total_benchmark_cases": len(BENCHMARK_CASES),
        "total_observations_generated": total_observations_generated,
        "extraction_precision": round(precision, 4),
        "extraction_recall": round(recall, 4),
        "extraction_f1": round(f1, 4),
        "negation_accuracy": round(negation_acc, 4),
        "context_classification_accuracy": round(context_acc, 4),
        "hpo_normalization_success_rate": round(hpo_norm_rate, 4),
        "unresolved_rate": round(unresolved_rate, 4)
    }

    print(json.dumps(metrics, indent=2))
    return metrics

if __name__ == "__main__":
    evaluate_phase4()
