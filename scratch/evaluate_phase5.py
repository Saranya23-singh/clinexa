import json
import logging
from typing import List, Dict, Any
from backend.ranking.screening_engine import RareDiseaseScreeningEngine
from backend.models.screening import ScreeningStatus, DemographicsInput

logging.basicConfig(level=logging.INFO)

# Synthetic Benchmark Evaluation Cases
EVALUATION_CASES: List[Dict[str, Any]] = [
    # CATEGORY A: COMMON / NONSPECIFIC CASES (Expected: NO_SIGNIFICANT_RARE_DISEASE_PATTERN)
    {
        "id": "A1",
        "category": "COMMON",
        "text": "I have knee pain when walking and I am 65 years old.",
        "demographics": DemographicsInput(age=65, sex="male"),
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A2",
        "category": "COMMON",
        "text": "I have lower back pain after lifting heavy furniture.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A3",
        "category": "COMMON",
        "text": "I have had a mild headache for two days after working late.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A4",
        "category": "COMMON",
        "text": "I feel tired and fatigued lately due to lack of sleep.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A5",
        "category": "COMMON",
        "text": "I have a muscle strain in my right arm.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A6",
        "category": "COMMON",
        "text": "Slight ankle stiffness in the morning.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A7",
        "category": "COMMON",
        "text": "Occasional stomach ache after meals.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A8",
        "category": "COMMON",
        "text": "Dry skin on hands during winter.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A9",
        "category": "COMMON",
        "text": "Mild sore throat for one day.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "A10",
        "category": "COMMON",
        "text": "My legs feel tired after walking 5 miles.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },

    # CATEGORY B: RARE-DISEASE PATTERN CASES (Expected: POTENTIAL_RARE_DISEASE_PATTERN or INSUFFICIENT_EVIDENCE with target candidate)
    {
        "id": "B1",
        "category": "RARE",
        "text": "I have burning pain in hands and feet, corneal opacity, angiokeratoma, and decreased sweating.",
        "expected_target_orpha": 324, # Fabry disease
        "expected_status": ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN
    },
    {
        "id": "B2",
        "category": "RARE",
        "text": "Child with progressive spasticity, seizures, macrocephaly, and intellectual disability.",
        "demographics": DemographicsInput(age=4, sex="male"),
        "expected_target_orpha": 58, # Alexander disease
        "expected_status": ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN
    },
    {
        "id": "B3",
        "category": "RARE",
        "text": "Adolescent with progressive muscle weakness, difficulty climbing stairs, recurrent falls, and calf pseudohypertrophy.",
        "demographics": DemographicsInput(age=12, sex="male"),
        "expected_target_orpha": 98896, # Duchenne muscular dystrophy
        "expected_status": ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN
    },
    {
        "id": "B4",
        "category": "RARE",
        "text": "Tall stature, arachnodactyly, ectopia lentis, aortic root aneurysm, and hypermobility.",
        "expected_target_orpha": 558, # Marfan syndrome
        "expected_status": ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN
    },
    {
        "id": "B5",
        "category": "RARE",
        "text": "Coarse facial features, hepatosplenomegaly, dysostosis multiplex, and corneal clouding.",
        "expected_status": ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN
    },

    # CATEGORY C: AMBIGUOUS / PARTIAL CASES (Expected: INSUFFICIENT_EVIDENCE or NO_SIGNIFICANT_RARE_DISEASE_PATTERN)
    {
        "id": "C1",
        "category": "AMBIGUOUS",
        "text": "I have intermittent muscle weakness.",
        "expected_status": ScreeningStatus.INSUFFICIENT_EVIDENCE
    },
    {
        "id": "C2",
        "category": "AMBIGUOUS",
        "text": "I have tremors in my right hand.",
        "expected_status": ScreeningStatus.INSUFFICIENT_EVIDENCE
    },
    {
        "id": "C3",
        "category": "AMBIGUOUS",
        "text": "My father has seizures and I sometimes feel dizzy.",
        "expected_status": ScreeningStatus.INSUFFICIENT_EVIDENCE
    },
    {
        "id": "C4",
        "category": "AMBIGUOUS",
        "text": "I had seizures as a child, but now I only have occasional back pain.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    },
    {
        "id": "C5",
        "category": "AMBIGUOUS",
        "text": "I have mild joint pain and fatigue.",
        "expected_status": ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    }
]


def evaluate_phase5():
    engine = RareDiseaseScreeningEngine.get_instance()

    total_common = 0
    common_false_positives = 0
    common_true_negatives = 0

    total_rare = 0
    rare_true_positives = 0
    rare_recall_5_count = 0
    mrr_sum = 0.0

    total_ambiguous = 0
    ambiguous_abstained = 0

    print("\n" + "="*80)
    print("CLINEXA PHASE 5: RARE DISEASE SCREENING ENGINE EVALUATION BENCHMARK")
    print("="*80 + "\n")

    for case in EVALUATION_CASES:
        category = case["category"]
        demographics = case.get("demographics")
        res = engine.screen(case["text"], user_demographics=demographics)
        status = res.screening_status
        candidates = res.candidates

        if category == "COMMON":
            total_common += 1
            if status == ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN or len(candidates) > 0:
                common_false_positives += 1
                print(f"❌ False Positive on Common Case [{case['id']}]: '{case['text']}' -> Status: {status}, Candidates: {len(candidates)}")
            else:
                common_true_negatives += 1

        elif category == "RARE":
            total_rare += 1
            target_orpha = case.get("expected_target_orpha")

            if status in (ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN, ScreeningStatus.INSUFFICIENT_EVIDENCE) and len(candidates) > 0:
                rare_true_positives += 1

                if target_orpha:
                    found_rank = None
                    for idx, c in enumerate(candidates[:5]):
                        if c.orpha_code == target_orpha or f"ORPHA:{target_orpha}" in c.disease_id:
                            found_rank = idx + 1
                            break
                    if found_rank:
                        rare_recall_5_count += 1
                        mrr_sum += 1.0 / found_rank
                        print(f"✓ Case [{case['id']}] Target ORPHA:{target_orpha} ranked #{found_rank} (Score: {candidates[0].screening_score})")
                    else:
                        print(f"~ Case [{case['id']}] Target ORPHA:{target_orpha} not in Top 5 (Top-1: {candidates[0].name})")
            else:
                print(f"❌ False Negative on Rare Case [{case['id']}]: '{case['text']}' -> Status: {status}")

        elif category == "AMBIGUOUS":
            total_ambiguous += 1
            if status in (ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN, ScreeningStatus.INSUFFICIENT_EVIDENCE):
                ambiguous_abstained += 1

    fp_rate = common_false_positives / max(1, total_common)
    specificity = common_true_negatives / max(1, total_common)
    rare_recall = rare_true_positives / max(1, total_rare)
    recall_at_5 = rare_recall_5_count / max(1, len([c for c in EVALUATION_CASES if c.get("expected_target_orpha")]))
    mrr = mrr_sum / max(1, len([c for c in EVALUATION_CASES if c.get("expected_target_orpha")]))
    abstention_rate = (common_true_negatives + ambiguous_abstained) / (total_common + total_ambiguous)

    metrics = {
        "total_cases_evaluated": len(EVALUATION_CASES),
        "common_cases": total_common,
        "false_positive_rate_on_common_cases": round(fp_rate, 4),
        "specificity": round(specificity, 4),
        "rare_pattern_cases": total_rare,
        "rare_pattern_sensitivity": round(rare_recall, 4),
        "recall_at_5": round(recall_at_5, 4),
        "mrr": round(mrr, 4),
        "ambiguous_cases": total_ambiguous,
        "overall_abstention_rate": round(abstention_rate, 4)
    }

    print("\n--- QUANTITATIVE EVALUATION SUMMARY ---")
    print(json.dumps(metrics, indent=2))
    return metrics

if __name__ == "__main__":
    evaluate_phase5()
