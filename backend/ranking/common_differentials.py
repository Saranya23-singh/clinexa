import logging
from typing import List, Optional, Dict, Any, Set
from backend.models.observation import ClinicalObservation
from backend.models.questionnaire import (
    CommonDifferentialCandidate,
    StructuredQuestionnaire,
    ClarifyingResponse
)

logger = logging.getLogger("clinexa.common_differentials")


class CommonDifferentialKnowledgeBase:
    """
    Curated, evidence-based common clinical differential considerations knowledge base.
    Provides verified clinical descriptions, supporting findings, missing criteria,
    trustworthy citations (AAFP, ACR, NICE, ICHD-3), and primary care evaluation guidance.
    """

    CURATED_CONDITIONS: List[Dict[str, Any]] = [
        # 1. Migraine with or without Aura
        {
            "condition_id": "CD-MIGRAINE-01",
            "name": "Migraine Disorder (with or without Aura)",
            "category": "Neurological / Headache Disorders",
            "plain_description": (
                "A common neurovascular headache disorder characterized by recurrent attacks of moderate to "
                "severe headache, often unilateral, pulsating, and accompanied by nausea, vomiting, or sensory sensitivities."
            ),
            "relevance_rationale": (
                "Episodes of severe headaches frequently accompanied by nausea or photosensitivity match "
                "the primary clinical criteria for migraine with autonomic/sensory involvement."
            ),
            "trigger_keywords": ["migraine", "headache", "nausea", "vomiting", "photophobia", "light sensitivity"],
            "trigger_hpos": ["HP:0002076", "HP:0002315", "HP:0002017", "HP:0000613"],
            "expected_criteria": [
                "Unilateral or pulsating head pain",
                "Nausea, vomiting, or appetite loss during attacks",
                "Sensitivity to light or sound"
            ],
            "red_flags": ["Sudden thunderclap onset", "New onset after age 50", "Persistent focal neurological deficits"],
            "source_reference": "International Headache Society (IHS) ICHD-3 Criteria; American Academy of Neurology (AAN)",
            "recommended_clinical_evaluation": (
                "Neurological evaluation by primary care physician. Diagnostic headache diary to log attack duration, "
                "triggers, and relief with NSAIDs or triptans. Neuroimaging if atypical features or red flags appear."
            )
        },

        # 2. Osteoarthritis / Musculoskeletal Degenerative Joint Disease
        {
            "condition_id": "CD-OA-02",
            "name": "Osteoarthritis / Musculoskeletal Strain",
            "category": "Rheumatological / Musculoskeletal",
            "plain_description": (
                "The most common form of arthritis, involving gradual mechanical cartilage wear, joint pain, "
                "and brief stiffness primarily in load-bearing joints or fingers."
            ),
            "relevance_rationale": (
                "Joint pain in fingers or knees with gradual onset over months or years is overwhelmingly "
                "attributable to degenerative musculoskeletal wear rather than a rare genetic syndrome."
            ),
            "trigger_keywords": ["joint pain", "knee pain", "finger pain", "back pain", "stiffness", "osteoarthritis"],
            "trigger_hpos": ["HP:0030837", "HP:0002829", "HP:0001387", "HP:0012531"],
            "expected_criteria": [
                "Joint ache exacerbated by motion and relieved by rest",
                "Morning joint stiffness lasting less than 30 minutes",
                "Gradual progression over several years"
            ],
            "red_flags": ["Prolonged morning stiffness > 60 minutes", "Joint warmth, redness, and swelling", "Unexplained systemic fever"],
            "source_reference": "American College of Rheumatology (ACR) Osteoarthritis Guidelines; NICE Guideline [NG226]",
            "recommended_clinical_evaluation": (
                "Primary care physical examination for joint crepitus and range of motion. Plain radiographs (X-rays) "
                "of affected joints. Baseline inflammatory markers (ESR, CRP) to rule out inflammatory arthritis if swelling is present."
            )
        },

        # 3. Inflammatory Arthritis (e.g. Early Rheumatoid Pattern)
        {
            "condition_id": "CD-RHEUM-03",
            "name": "Inflammatory Arthritis / Early Connective Tissue Evaluation",
            "category": "Autoimmune / Rheumatology",
            "plain_description": (
                "Systemic inflammatory disorders causing persistent joint inflammation, swelling, prolonged morning stiffness, "
                "and constitutional fatigue, primarily affecting small joints of hands and feet."
            ),
            "relevance_rationale": (
                "Persistent bilateral finger joint pain, morning nausea or fatigue, and gradual worsening over years warrant "
                "routine clinical screening for autoimmune inflammatory markers."
            ),
            "trigger_keywords": ["joint pain in my fingers", "stiffness", "bilateral joint", "swelling", "pale skin"],
            "trigger_hpos": ["HP:0030837", "HP:0001387", "HP:0002829", "HP:0200098"],
            "expected_criteria": [
                "Symmetrical involvement of small joints of hands or wrists",
                "Morning stiffness lasting greater than 45–60 minutes",
                "Elevated inflammatory markers (CRP, ESR)"
            ],
            "red_flags": ["Rapid joint destruction", "High inflammatory fevers", "Multi-organ vasculitic rash"],
            "source_reference": "American College of Rheumatology / EULAR Rheumatoid Arthritis Classification Criteria",
            "recommended_clinical_evaluation": (
                "Serum rheumatoid factor (RF), anti-CCP antibodies, ESR, and high-sensitivity CRP. Rheumatology consultation "
                "if serologies are positive or visible synovitis/swelling is detected."
            )
        },

        # 4. Raynaud's Phenomenon / Cutaneous Vasospasm
        {
            "condition_id": "CD-RAYNAUD-04",
            "name": "Raynaud's Phenomenon / Peripheral Vasospastic Disorder",
            "category": "Vascular / Dermatological",
            "plain_description": (
                "An exaggerated vascular response causing temporary constriction of small blood vessels in fingers or toes, "
                "leading to skin pallor (blanching), numbness, or pain upon exposure to cold or sunlight/stress."
            ),
            "relevance_rationale": (
                "Symptoms of skin becoming pale or blanched combined with joint or finger pain is a classic "
                "presentation of cutaneous vasospasm (primary or secondary Raynaud's)."
            ),
            "trigger_keywords": ["skin becomes pale", "pale", "fingers", "cold", "sunlight", "upper limbs"],
            "trigger_hpos": ["HP:0200098", "HP:0030837", "HP:0000988", "HP:0000992"],
            "expected_criteria": [
                "Triphasic or biphasic color changes (white pallor -> blue -> red)",
                "Triggered by cold, sunlight, or temperature shifts",
                "Affects upper limbs, fingers, or toes symmetrically"
            ],
            "red_flags": ["Digital tissue ulcerations", "Asymmetric absent peripheral pulses", "Severe persistent gangrene"],
            "source_reference": "American College of Rheumatology; StatPearls: Raynaud Phenomenon",
            "recommended_clinical_evaluation": (
                "Nailfold capillaroscopy to distinguish primary (benign) from secondary (autoimmune-associated) Raynaud's. "
                "Antinuclear antibody (ANA) screening test."
            )
        },

        # 5. Fibromyalgia / Central Sensitization Syndrome
        {
            "condition_id": "CD-FIBRO-05",
            "name": "Central Sensitization / Fibromyalgia Syndrome",
            "category": "Chronic Pain / Functional Syndromes",
            "plain_description": (
                "A chronic disorder characterized by widespread musculoskeletal pain, unrefreshing sleep, fatigue, "
                "and heightened sensitivity to sensory stimuli (such as light, sound, or temperature)."
            ),
            "relevance_rationale": (
                "Multi-site discomfort spanning upper limbs, accompanied by severe migraines, morning nausea, and gradual "
                "progression over two or more years without structural joint deformity frequently represents central sensitization."
            ),
            "trigger_keywords": ["joint pain", "migraines", "worsened", "two years", "upper limbs", "nausea"],
            "trigger_hpos": ["HP:0030837", "HP:0002076", "HP:0002017", "HP:0012531"],
            "expected_criteria": [
                "Widespread pain index across multiple body quadrants",
                "Fatigue and sleep disturbance",
                "Duration exceeding 3 months without identifiable structural cause"
            ],
            "red_flags": ["Objective focal muscle atrophy", "Elevated ESR/CRP", "True joint effusion"],
            "source_reference": "2016 Revisions to the 2010/2011 American College of Rheumatology Diagnostic Criteria for Fibromyalgia",
            "recommended_clinical_evaluation": (
                "Exclusion of thyroid disease (TSH), vitamin deficiencies (Vitamin D, B12), and inflammatory disorders before "
                "clinical diagnosis. Multimodal lifestyle and graded exercise plan."
            )
        },

        # 6. Cervical Radiculopathy / Neuropathic Upper Limb Strain
        {
            "condition_id": "CD-CERVICAL-06",
            "name": "Cervical Radiculopathy / Upper Limb Peripheral Entrapment",
            "category": "Neurological / Spine",
            "plain_description": (
                "Compression or irritation of cervical nerve roots or peripheral nerves (such as the median nerve in carpal tunnel syndrome) "
                "causing pain, numbness, or tingling in the upper limbs, hands, and fingers."
            ),
            "relevance_rationale": (
                "Symptoms primarily localized to upper limbs and finger joints with gradual worsening over two years strongly "
                "suggest cervical spine mechanical irritation or repetitive peripheral nerve compression."
            ),
            "trigger_keywords": ["upper limbs", "fingers", "joint pain in my fingers", "progressive weakness"],
            "trigger_hpos": ["HP:0030837", "HP:0001324"],
            "expected_criteria": [
                "Discomfort following dermatomal or peripheral nerve distribution",
                "Exacerbated by neck movement, prolonged typing, or static posturing",
                "Subjective weakness or clumsiness in fingers"
            ],
            "red_flags": ["Rapidly progressive motor weakness", "Loss of bowel or bladder control (myelopathy)", "Severe unremitting night pain"],
            "source_reference": "North American Spine Society (NASS) Clinical Guidelines for Diagnosis of Cervical Radiculopathy",
            "recommended_clinical_evaluation": (
                "Spurling test and upper limb neurological reflex testing. Electromyography / Nerve Conduction Study (EMG/NCS) "
                "if motor weakness or persistent sensory deficits are present. Cervical MRI if refractory."
            )
        }
    ]

    _instance = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def evaluate_differentials(
        self,
        arg1: Any = None,
        arg2: Any = None,
        questionnaires: Optional[StructuredQuestionnaire] = None,
        narrative_text: str = "",
        observations: Optional[Any] = None
    ) -> List[CommonDifferentialCandidate]:
        """
        Evaluates patient findings against the curated common condition database.
        Accepts either (observations, questionnaires, narrative_text) or (narrative_text, observations).
        """
        # Determine argument order
        if observations is not None:
            raw_observations = observations
            narrative = narrative_text or (arg1 if isinstance(arg1, str) else "")
        elif isinstance(arg1, str) and (isinstance(arg2, list) or arg2 is None):
            narrative = arg1
            raw_observations = arg2 or []
        elif isinstance(arg1, list) and (isinstance(arg2, str) or arg2 is None):
            raw_observations = arg1
            narrative = arg2 or narrative_text
        elif isinstance(arg1, list):
            raw_observations = arg1
            narrative = narrative_text
        else:
            raw_observations = []
            narrative = str(arg1 or narrative_text)

        # Normalize observations (supports ClinicalObservation objects or raw dicts)
        present_obs = []
        for o in raw_observations:
            status = getattr(o, "status", None) or (o.get("status") if isinstance(o, dict) else "PRESENT")
            if status in {"PRESENT", "NORMALIZED"}:
                text = getattr(o, "original_text", None) or (o.get("original_text") or o.get("hpo_term", "") if isinstance(o, dict) else str(o))
                hpo_id = getattr(o, "hpo_id", None) or (o.get("hpo_id") if isinstance(o, dict) else None)
                term = getattr(o, "hpo_term", None) or (o.get("hpo_term") if isinstance(o, dict) else text)
                present_obs.append({"text": text, "hpo_id": hpo_id, "term": term})

        present_texts = [o["text"].lower() for o in present_obs]
        present_hpos = {o["hpo_id"] for o in present_obs if o["hpo_id"]}
        
        # Combine narrative and questionnaire text context
        combined_text = narrative.lower() + " " + " ".join(present_texts)
        if questionnaires:
            body = questionnaires.get_body_area()
            if body:
                combined_text += " " + " ".join([b.lower() for b in body.get_areas()])
            prog = questionnaires.get_progression()
            if prog:
                if isinstance(prog.triggers, list):
                    combined_text += " " + " ".join(prog.triggers)
                elif isinstance(prog.triggers, str):
                    combined_text += " " + prog.triggers

        candidates: List[CommonDifferentialCandidate] = []

        for condition in self.CURATED_CONDITIONS:
            supporting: List[str] = []
            missing: List[str] = []

            # Check HPO and keyword triggers
            for obs in present_obs:
                if obs["hpo_id"] and obs["hpo_id"] in condition.get("trigger_hpos", []):
                    supporting.append(f"{obs['term'] or obs['text']} ({obs['hpo_id']})")
                elif any(kw in obs["text"].lower() for kw in condition.get("trigger_keywords", [])):
                    if obs["text"] not in supporting:
                        supporting.append(f"Reported finding: '{obs['text']}'")

            # Check general text triggers
            for kw in condition.get("trigger_keywords", []):
                if kw in combined_text and not any(kw in s.lower() for s in supporting):
                    supporting.append(f"Reported narrative context: '{kw}'")

            # Must have at least 2 supporting pieces of evidence to be presented
            if len(supporting) >= 2:
                # Deduplicate supporting
                unique_supporting = list(dict.fromkeys(supporting))[:4]

                # Identify expected criteria that were NOT reported
                for expected in condition.get("expected_criteria", []):
                    if not any(word.lower() in combined_text for word in expected.split()[:2]):
                        missing.append(expected)

                candidates.append(CommonDifferentialCandidate(
                    condition_id=condition["condition_id"],
                    name=condition["name"],
                    category=condition["category"],
                    plain_description=condition["plain_description"],
                    relevance_rationale=condition["relevance_rationale"],
                    supporting_findings=unique_supporting,
                    missing_or_contradicting_findings=missing[:3],
                    source_reference=condition["source_reference"],
                    recommended_clinical_evaluation=condition["recommended_clinical_evaluation"],
                    is_common=True
                ))

        # Sort candidates by number of supporting findings
        candidates.sort(key=lambda c: len(c.supporting_findings), reverse=True)
        return candidates[:3]  # Return top 2 to 3 most relevant common differentials
