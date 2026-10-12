import json
import logging
from backend.phenotype.normalizer import PhenotypeNormalizer

logging.basicConfig(level=logging.INFO)

test_narratives = [
    "I am 65 years old and have knee pain when walking.",
    "My hands shake when I try to hold a cup of coffee.",
    "24-year-old male with progressive weakness in legs, burning pain in hands and feet, reduced sweating, and dark red spots on abdomen since childhood.",
    "Patient reports muscle weakness and fatigue, but denies any tremors or seizures.",
    "I feel strange and fuzzy in the morning."
]

def main():
    normalizer = PhenotypeNormalizer(use_embeddings=True)
    print("\n" + "="*80)
    print("CLINEXA PHASE 2 VALIDATION BENCHMARK (5 NATURAL-LANGUAGE EXAMPLES)")
    print("="*80 + "\n")

    for idx, text in enumerate(test_narratives, 1):
        print(f"--- EXAMPLE {idx} ---")
        print(f"Input Text: \"{text}\"")
        resp = normalizer.normalize_text(text)
        
        print("Extracted Patient Context:", resp.patient_context.model_dump(exclude_none=True))
        print(f"Normalized Phenotypes ({len(resp.phenotypes)}):")
        for p in resp.phenotypes:
            print(f"  • Phrase: '{p.original_phrase}' -> HPO: {p.hpo_id} ({p.hpo_term}) | Conf: {p.confidence:.2f} | Method: {p.match_method.value} | Assertion: {p.assertion.value} | Specificity: {p.specificity_category.value} (IC: {p.information_content:.2f})")
        
        if resp.unresolved_phrases:
            print(f"Unresolved Phrases ({len(resp.unresolved_phrases)}):")
            for u in resp.unresolved_phrases:
                print(f"  ? '{u}' (Status: UNRESOLVED, HPO ID: None)")
        print()

if __name__ == "__main__":
    main()
