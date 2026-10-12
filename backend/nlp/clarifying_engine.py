import logging
from typing import List, Optional, Dict, Any, Set
from backend.models.observation import ClinicalObservation
from backend.models.questionnaire import (
    ClarifyingQuestion,
    QuestionCategory,
    StructuredQuestionnaire,
    ClarifyingResponse
)

logger = logging.getLogger("clinexa.clarifying_engine")


class ClarifyingQuestionEngine:
    """
    Intelligent Adaptive Clarifying Question Engine.
    Examines extracted clinical observations, structured questionnaire responses,
    and missing context to select high-yield, non-repetitive clinical follow-up questions.
    """

    QUESTION_CATALOGUE: List[Dict[str, Any]] = [
        # PAIN QUESTIONS
        {
            "id": "cq_pain_quality",
            "category": QuestionCategory.PAIN,
            "trigger_keywords": ["pain", "ache", "sore", "arthralgia", "discomfort"],
            "trigger_hpo": ["HP:0012531", "HP:0030837", "HP:0002829", "HP:0025269"],
            "prompt": "How would you describe the character of the pain?",
            "explanation": "Different pain types (burning vs throbbing vs sharp) help clinicians distinguish between neuropathic nerve irritation, inflammatory joint disease, and muscle strain.",
            "question_type": "single_select",
            "options": [
                "Throbbing or pulsing",
                "Sharp, stabbing, or shooting",
                "Dull, deep, aching soreness",
                "Burning, stinging, or tingling (pins and needles)",
                "Cramping or tight stiffness",
                "I don't know / Not sure",
                "Prefer not to answer"
            ]
        },
        {
            "id": "cq_pain_radiation",
            "category": QuestionCategory.PAIN,
            "trigger_keywords": ["pain", "joint", "back", "limb", "finger"],
            "trigger_hpo": ["HP:0012531", "HP:0030837", "HP:0002829"],
            "prompt": "Does the discomfort stay in one spot or travel / radiate elsewhere?",
            "explanation": "Radiating symptoms often indicate nerve pathway involvement (such as radiculopathy or nerve entrapment) rather than purely localized joint or soft-tissue issues.",
            "question_type": "single_select",
            "options": [
                "Stays strictly in the same exact spot",
                "Spreads outward into surrounding tissue",
                "Radiates along limbs or down the arm / leg",
                "Shifts or migrates between different joints",
                "I don't know / Not sure",
                "Prefer not to answer"
            ]
        },

        # WEAKNESS & MOTOR QUESTIONS
        {
            "id": "cq_weakness_character",
            "category": QuestionCategory.WEAKNESS,
            "trigger_keywords": ["weakness", "spasticity", "climbing stairs", "heavy", "paralysis"],
            "trigger_hpo": ["HP:0001324", "HP:0003323", "HP:0001260", "HP:0003551"],
            "prompt": "What does the weakness feel like in daily life?",
            "explanation": "True motor weakness (difficulty lifting objects, foot drop) suggests neurological or myopathic involvement, whereas generalized fatigue or heaviness suggests systemic causes.",
            "question_type": "single_select",
            "options": [
                "Difficulty lifting arms or carrying everyday objects",
                "Legs feel heavy; difficulty climbing stairs or getting out of chairs",
                "Loss of fine hand dexterity (buttoning shirts, opening jars)",
                "General whole-body exhaustion without specific muscle failure",
                "Tripping, stumbling, or unusual clumsiness",
                "I don't know / Not sure",
                "Prefer not to answer"
            ]
        },
        {
            "id": "cq_weakness_symmetry",
            "category": QuestionCategory.WEAKNESS,
            "trigger_keywords": ["weakness", "spastic", "muscle", "limbs"],
            "trigger_hpo": ["HP:0001324", "HP:0003323"],
            "prompt": "Are both sides of your body affected equally?",
            "explanation": "Symmetric weakness often suggests generalized myopathies, polyneuropathies, or systemic metabolic conditions, while asymmetric weakness points toward focal or nerve-root etiologies.",
            "question_type": "single_select",
            "options": [
                "Symmetrical — both left and right sides are equally affected",
                "Primarily on the left side",
                "Primarily on the right side",
                "Alternates or varies irregularly",
                "I don't know / Not sure",
                "Prefer not to answer"
            ]
        },

        # HEADACHE & NEUROLOGICAL QUESTIONS
        {
            "id": "cq_headache_associated",
            "category": QuestionCategory.HEADACHE,
            "trigger_keywords": ["migraine", "headache", "head pain", "nausea"],
            "trigger_hpo": ["HP:0002076", "HP:0002315", "HP:0002017"],
            "prompt": "When you have headaches or migraines, do any of these associated symptoms occur?",
            "explanation": "Sensory sensitivities (light, sound) and visual auras are cardinal indicators of primary migraine pathways versus secondary headaches or increased intracranial pressure.",
            "question_type": "multi_select",
            "options": [
                "Nausea or stomach upset",
                "Sensitivity to bright light (photophobia)",
                "Sensitivity to loud sounds (phonophobia)",
                "Visual changes before headache (zigzag lines, blind spots, flashing lights)",
                "Dizziness, vertigo, or unsteadiness",
                "None of the above",
                "I don't know / Not sure"
            ]
        },

        # SKIN & PHOTOSENSITIVITY QUESTIONS
        {
            "id": "cq_skin_photosensitivity",
            "category": QuestionCategory.SKIN,
            "trigger_keywords": ["skin", "pale", "sunlight", "pigmentation", "rash", "photosensitiv"],
            "trigger_hpo": ["HP:0200098", "HP:0000992", "HP:0001007", "HP:0000988"],
            "prompt": "What happens when your skin is exposed to direct sunlight?",
            "explanation": "Photosensitivity patterns differentiate metabolic porphyrias, connective-tissue disorders (like lupus), and primary dermatologic pigmentation syndromes.",
            "question_type": "single_select",
            "options": [
                "Skin turns abnormally pale or mottled",
                "Rapid burning, redness, or stinging within minutes",
                "Development of itchy raised rash or hives",
                "Blistering or peeling in sun-exposed areas",
                "No visible change, but triggers migraines or fatigue",
                "I don't know / Not sure",
                "Prefer not to answer"
            ]
        },

        # SYSTEMIC & CONSTITUTIONAL QUESTIONS
        {
            "id": "cq_systemic_fever_weight",
            "category": QuestionCategory.SYSTEMIC,
            "trigger_keywords": ["fatigue", "fever", "weight", "sweat", "appetite"],
            "trigger_hpo": ["HP:0012378", "HP:0001945", "HP:0001824"],
            "prompt": "Have you noticed any general whole-body symptoms?",
            "explanation": "Unexplained fevers, drenching night sweats, or significant weight changes are crucial systemic markers that help clinicians evaluate inflammatory, autoimmune, or endocrine disorders.",
            "question_type": "multi_select",
            "options": [
                "Unexplained recurrent low-grade fever or chills",
                "Drenching night sweats requiring clothes change",
                "Unintentional weight loss without diet changes",
                "Extreme fatigue unrelieved by adequate sleep",
                "Swollen or tender lymph nodes (neck, armpits, groin)",
                "None of these whole-body symptoms",
                "I don't know / Not sure"
            ]
        },

        # MORNING STIFFNESS / INFLAMMATORY TIMING
        {
            "id": "cq_morning_stiffness",
            "category": QuestionCategory.PAIN,
            "trigger_keywords": ["morning", "joint", "stiffness", "fingers", "stiff"],
            "trigger_hpo": ["HP:0001387", "HP:0030837"],
            "prompt": "How long does joint stiffness or morning discomfort typically last after waking up?",
            "explanation": "Morning stiffness lasting more than 30 to 60 minutes strongly points toward inflammatory arthritis (e.g. rheumatoid pattern), whereas brief stiffness (< 15 mins) is typical of degenerative wear.",
            "question_type": "single_select",
            "options": [
                "Less than 15 minutes — improves quickly once moving",
                "Between 15 and 30 minutes",
                "Over 60 minutes — prolonged stiffness that takes hours to ease",
                "No stiffness upon waking; pain worsens only after activity",
                "I don't know / Not sure",
                "Prefer not to answer"
            ]
        }
    ]

    _instance = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def generate_clarifying_questions(
        self,
        narrative: str,
        questionnaires: Optional[StructuredQuestionnaire] = None,
        already_answered_ids: Optional[Any] = None,
        max_questions: int = 4
    ) -> List[ClarifyingQuestion]:
        """
        Convenience wrapper that converts narrative text and questionnaire context
        into observation candidates and deterministically selects clarifying questions.
        """
        answered_set = set(already_answered_ids or [])
        # Construct basic observation candidates from narrative text
        obs = [
            ClinicalObservation(
                original_text=word.strip(),
                status="PRESENT",
                confidence=1.0
            )
            for word in narrative.split() if len(word.strip()) > 3
        ]
        return self.select_questions(
            observations=obs,
            questionnaires=questionnaires,
            already_answered_ids=answered_set,
            max_questions=max_questions
        )

    def select_questions(
        self,
        observations: List[ClinicalObservation],
        questionnaires: Optional[StructuredQuestionnaire] = None,
        already_answered_ids: Optional[Set[str]] = None,
        max_questions: int = 4
    ) -> List[ClarifyingQuestion]:
        """
        Deterministically selects up to `max_questions` relevant, non-repetitive
        clarifying questions based on extracted observations and structured answers.
        """
        answered_ids = set(already_answered_ids or [])
        selected: List[ClarifyingQuestion] = []

        # Extract text snippets and HPO IDs from present observations
        obs_texts = [o.original_text.lower() for o in observations if o.status in {"PRESENT", "NORMALIZED"}]
        obs_hpos = {o.hpo_id for o in observations if o.hpo_id}

        # Check questionnaire context if provided
        q_notes = ""
        if questionnaires:
            dur = questionnaires.get_duration()
            if dur and dur.notes:
                q_notes += " " + dur.notes.lower()
            prog = questionnaires.get_progression()
            if prog and prog.notes:
                q_notes += " " + prog.notes.lower()
            body = questionnaires.get_body_area()
            if body and body.notes:
                q_notes += " " + body.notes.lower()

        full_text_context = " ".join(obs_texts) + " " + q_notes

        for q_def in self.QUESTION_CATALOGUE:
            q_id = q_def["id"]
            if q_id in answered_ids:
                continue

            # Check trigger matches: HPO match or keyword match
            has_hpo_match = any(hid in obs_hpos for hid in q_def.get("trigger_hpo", []))
            has_keyword_match = any(kw in full_text_context for kw in q_def.get("trigger_keywords", []))

            # Additional contextual filters
            if q_id == "cq_morning_stiffness":
                # Only ask if morning symptoms or joint/finger issues are mentioned
                if not ("morning" in full_text_context or "joint" in full_text_context or "finger" in full_text_context or "HP:0030837" in obs_hpos):
                    continue

            if q_id == "cq_skin_photosensitivity":
                # Only ask if skin, pale, or sunlight are mentioned
                if not ("skin" in full_text_context or "sun" in full_text_context or "pale" in full_text_context or "HP:0200098" in obs_hpos):
                    continue

            if has_hpo_match or has_keyword_match:
                selected.append(ClarifyingQuestion(
                    id=q_id,
                    category=q_def["category"],
                    prompt=q_def["prompt"],
                    explanation=q_def["explanation"],
                    question_type=q_def["question_type"],
                    options=q_def["options"],
                    target_phenotype=next(iter(q_def.get("trigger_hpo", [])), None),
                    is_optional=True
                ))

            if len(selected) >= max_questions:
                break

        # If zero matched from specific triggers, provide a high-yield general question
        if not selected and len(observations) > 0:
            for q_def in self.QUESTION_CATALOGUE:
                if q_def["id"] not in answered_ids and q_def["category"] in {QuestionCategory.PAIN, QuestionCategory.SYSTEMIC}:
                    selected.append(ClarifyingQuestion(
                        id=q_def["id"],
                        category=q_def["category"],
                        prompt=q_def["prompt"],
                        explanation=q_def["explanation"],
                        question_type=q_def["question_type"],
                        options=q_def["options"],
                        is_optional=True
                    ))
                    if len(selected) >= 2:
                        break

        return selected
