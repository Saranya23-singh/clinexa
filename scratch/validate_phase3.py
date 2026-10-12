import json
import logging
from backend.ranking.knowledge_base import DiseaseKnowledgeBase

logging.basicConfig(level=logging.INFO)

def main():
    kb = DiseaseKnowledgeBase.get_instance()
    print("\n" + "="*80)
    print("CLINEXA PHASE 3 VALIDATION BENCHMARK & KNOWLEDGE BASE QUERY EXAMPLES")
    print("="*80 + "\n")

    # 1. Validation Report
    report = kb.generate_validation_report()
    print("--- 1. DATA KNOWLEDGE BASE VALIDATION REPORT ---")
    print(json.dumps(report, indent=2))
    print()

    # 2. Disease Lookup by ID
    print("--- 2. DISEASE LOOKUP BY ID (ORPHA:585 - Multiple sulfatase deficiency) ---")
    disease = kb.get_disease_by_id("ORPHA:585")
    if disease:
        print(f"Disease ID  : {disease.disease_id}")
        print(f"Name        : {disease.name}")
        print(f"OMIM ID     : {disease.omim_id}")
        print(f"MONDO ID    : {disease.mondo_id}")
        print(f"Onset       : {disease.age_of_onset}")
        print(f"Prevalence  : {disease.prevalence}")
        print(f"Genes ({len(disease.genes)}): {[g.gene_symbol for g in disease.genes]}")
        print(f"Phenotypes ({len(disease.phenotypes)} total, top 5):")
        for p in disease.phenotypes[:5]:
            print(f"  • {p.hpo_id} ({p.hpo_name}) | Assertion: {p.assertion} | Freq: {p.frequency_category.value} ({p.frequency_percentage}%)")
    print()

    # 3. Disease Search by Name
    print("--- 3. DISEASE SEARCH BY NAME ('Fabry') ---")
    results = kb.search_diseases_by_name("Fabry", limit=5)
    for d in results:
        print(f"  • {d.disease_id} - {d.name} (Phenotypes: {len(d.phenotypes)})")
    print()

    # 4. Disease Lookup for HPO ID
    print("--- 4. DISEASES ASSOCIATED WITH HPO ID HP:0001337 (Tremor) ---")
    tremor_diseases = kb.get_diseases_for_hpo_id("HP:0001337")
    print(f"Total diseases associated with HP:0001337 (Tremor): {len(tremor_diseases)}")
    print("Sample top 5 diseases:")
    for d in tremor_diseases[:5]:
        print(f"  • {d.disease_id} - {d.name}")
    print()

if __name__ == "__main__":
    main()
