import logging
from typing import List, Optional, Dict, Any
from backend.models.observation import ClinicalObservation
from backend.models.questionnaire import (
    StructuredQuestionnaire,
    ClarifyingResponse,
    DoctorPreparationSummary
)

logger = logging.getLogger("clinexa.doctor_prep")


class DoctorPreparationService:
    """
    Generates structured, professional clinical communication summaries,
    patient consultation checklists, and targeted physician discussion questions.
    """

    RED_FLAG_PATTERNS = [
        ("sudden severe headache", "Acute sudden 'thunderclap' headache requires immediate emergency evaluation to rule out subarachnoid hemorrhage or vascular events."),
        ("difficulty breathing", "Progressive shortness of breath or respiratory distress warrants urgent medical attention."),
        ("chest pain", "Acute chest pain or unexplained pressure requires emergency cardiac and pulmonary exclusion."),
        ("loss of vision", "Sudden or progressive vision loss requires emergency ophthalmologic or neurological evaluation."),
        ("difficulty swallowing", "Progressive dysphagia or choking risk requires prompt gastroenterology or ENT assessment."),
        ("incontinence", "New onset bowel or bladder incontinence with limb weakness may indicate spinal cord compression (cauda equina syndrome) requiring urgent imaging.")
    ]

    _instance = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def generate_preparation(self, *args, **kwargs) -> DoctorPreparationSummary:
        return self.generate_doctor_preparation(*args, **kwargs)

    def generate_doctor_preparation(
        self,
        narrative: str,
        observations: List[Any],
        questionnaires: Optional[StructuredQuestionnaire] = None,
        clarifying_responses: Optional[List[Any]] = None,
        demographics: Optional[Dict[str, Any]] = None,
        screening_outcome: Optional[str] = None
    ) -> DoctorPreparationSummary:
        """
        Synthesizes patient narrative and structured questionnaire data into an objective,
        doctor-ready consultation document.
        """
        def get_stat(o):
            return getattr(o, "status", None) or (o.get("status") if isinstance(o, dict) else "PRESENT")

        def get_text(o):
            return getattr(o, "original_text", None) or (o.get("original_text") or o.get("hpo_term", "") if isinstance(o, dict) else str(o))

        def get_term(o):
            return getattr(o, "hpo_term", None) or (o.get("hpo_term") if isinstance(o, dict) else get_text(o))

        present_obs = [o for o in observations if get_stat(o) in {"PRESENT", "NORMALIZED"}]
        absent_obs = [o for o in observations if get_stat(o) == "ABSENT"]
        family_obs = [o for o in observations if get_stat(o) == "FAMILY_HISTORY"]

        # 1. Primary symptoms list
        primary_symptoms: List[str] = []
        for o in present_obs:
            label = get_term(o) or get_text(o)
            if label and label not in primary_symptoms:
                primary_symptoms.append(label)

        # 2. Timeline & Course
        timeline_parts = []
        if questionnaires:
            dur = questionnaires.get_duration()
            if dur:
                if dur.approximate_onset:
                    timeline_parts.append(f"Symptoms first noted around {dur.approximate_onset}")
                elif dur.duration_value and dur.duration_unit:
                    timeline_parts.append(f"Active for approximately {dur.duration_value} {dur.duration_unit}")
                if dur.onset_timing:
                    val = dur.onset_timing.value if hasattr(dur.onset_timing, "value") else str(dur.onset_timing)
                    if val != "UNKNOWN":
                        timeline_parts.append(f"onset was {val.lower()}")
                pattern_val = dur.temporal_pattern or dur.pattern
                if pattern_val:
                    val = pattern_val.value if hasattr(pattern_val, "value") else str(pattern_val)
                    if val != "UNKNOWN":
                        timeline_parts.append(f"pattern is {val.lower()}")

        if questionnaires:
            prog = questionnaires.get_progression()
            if prog:
                if prog.trajectory:
                    val = prog.trajectory.value if hasattr(prog.trajectory, "value") else str(prog.trajectory)
                    if val != "UNKNOWN":
                        timeline_parts.append(f"overall trajectory is {val.lower()}")
                if prog.worsening_pace:
                    timeline_parts.append(f"pace of change is {prog.worsening_pace}")

        timeline_narrative = (
            "; ".join(timeline_parts) + "."
            if timeline_parts
            else "Onset and progression details were gathered primarily from patient narrative."
        )

        # 3. Anatomical Distribution
        location_parts = []
        if questionnaires:
            ba = questionnaires.get_body_area()
            if ba:
                areas = ba.get_areas()
                if areas:
                    location_parts.append(f"Regions involved: {', '.join(areas)}")
                if ba.laterality:
                    val = ba.laterality.value if hasattr(ba.laterality, "value") else str(ba.laterality)
                    if val != "UNKNOWN":
                        location_parts.append(f"laterality: {val.lower()}")
                spread = ba.distribution or ba.spread_pattern
                if spread:
                    location_parts.append(f"distribution pattern: {spread}")
                if ba.radiation_target:
                    location_parts.append(f"radiates toward {ba.radiation_target}")

        anatomical_narrative = (
            "; ".join(location_parts) + "."
            if location_parts
            else "Specific anatomical laterality not formally specified."
        )

        # 4. Aggravating & Relieving
        triggers_list = []
        relieving_list = []
        if questionnaires:
            prog = questionnaires.get_progression()
            if prog:
                if prog.triggers:
                    if isinstance(prog.triggers, list):
                        triggers_list.extend(prog.triggers)
                    else:
                        triggers_list.append(str(prog.triggers))
                if prog.aggravating_factors:
                    if isinstance(prog.aggravating_factors, list):
                        triggers_list.extend(prog.aggravating_factors)
                    else:
                        triggers_list.append(str(prog.aggravating_factors))
                if prog.relieving_factors:
                    if isinstance(prog.relieving_factors, list):
                        relieving_list.extend(prog.relieving_factors)
                    else:
                        relieving_list.append(str(prog.relieving_factors))

        aggravating_and_relieving = ""
        if triggers_list or relieving_list:
            parts = []
            if triggers_list:
                parts.append(f"Aggravating triggers reported: {', '.join(triggers_list)}")
            if relieving_list:
                parts.append(f"Relieving measures reported: {', '.join(relieving_list)}")
            aggravating_and_relieving = ". ".join(parts) + "."

        # 5. Relevant History
        history_parts = []
        if questionnaires:
            fh = questionnaires.get_family_history()
            if fh:
                status_val = fh.has_relative or (fh.status.value if hasattr(fh.status, "value") else str(fh.status or ""))
                if status_val in {"Yes", "YES"}:
                    rel = fh.relative_relation or (", ".join(fh.relatives_affected) if isinstance(fh.relatives_affected, list) else str(fh.relatives_affected or "biological relatives"))
                    history_parts.append(f"Positive family history noted in {rel}")
                    diag = fh.known_diagnosis or fh.known_family_diagnosis
                    if diag:
                        history_parts.append(f"known diagnosis in family: {diag}")
                elif "no" in status_val.lower() or status_val == "NO_KNOWN":
                    history_parts.append("No known family history of similar disorders reported")

        if family_obs:
            fam_phrases = [get_text(f) for f in family_obs]
            history_parts.append(f"Narrative mentions relative context: {', '.join(fam_phrases)}")

        relevant_history = ". ".join(history_parts) + "." if history_parts else "No significant hereditary history reported."

        # 6. Unresolved Gaps
        unresolved_gaps: List[str] = []
        dur = questionnaires.get_duration() if questionnaires else None
        if not (dur and (dur.approximate_onset or dur.duration_value)):
            unresolved_gaps.append("Exact onset date / initial triggering event remains unconfirmed.")
        fh = questionnaires.get_family_history() if questionnaires else None
        if not (fh and (fh.known_diagnosis or fh.known_family_diagnosis)):
            unresolved_gaps.append("Prior formal genetic or clinical testing in family members is unconfirmed.")
        prog = questionnaires.get_progression() if questionnaires else None
        if not (prog and prog.relieving_factors):
            unresolved_gaps.append("Response to over-the-counter or prescription therapies has not been systematically catalogued.")

        # 7. Synthesized Chief Clinical Summary
        symptom_summary = (
            f"Patient reports a clinical presentation characterized by {', '.join(primary_symptoms[:4]) if primary_symptoms else 'nonspecific symptoms'}. "
            f"{timeline_narrative} {anatomical_narrative} "
            f"{aggravating_and_relieving} {relevant_history}"
        ).strip()

        # 8. Checklist for Doctor
        checklist: List[str] = [
            f"Document chronologic timeline of symptoms ({timeline_narrative})",
            f"Describe anatomical distribution and laterality ({anatomical_narrative})",
            "Bring record of current medications, supplements, and prior diagnostic laboratory or imaging tests",
            "List specific daily activities, occupational demands, or physical movements that trigger or exacerbate discomfort",
            "Report relevant family health background, including any known neurological, autoimmune, or genetic conditions",
            "Mention whether symptoms improve with rest, temperature changes, or over-the-counter pain relief"
        ]

        # 9. Questions to Ask Doctor
        doctor_questions: List[str] = [
            "Based on the constellation of my symptoms, what primary and differential diagnoses are most plausible?",
            "Are there baseline laboratory tests (e.g. CBC, ESR, CRP, metabolic panel, ANA) or imaging studies that would help clarify the etiology?",
            "Given the duration and progression of these symptoms, would referral to a specialist (e.g. Neurologist, Rheumatologist, or Medical Geneticist) be beneficial?",
            "Could my symptoms be explained by a common condition (such as migraine, musculoskeletal strain, or peripheral nerve compression), or should rare causes be considered?",
            "What warning signs or red flag symptoms should prompt me to seek urgent emergency medical evaluation?",
            "What objective signs or symptom changes should I track before my follow-up appointment?"
        ]

        # 10. Red Flags Evaluation
        red_flags: List[str] = []
        lower_narrative = narrative.lower()
        for phrase, guidance in self.RED_FLAG_PATTERNS:
            if phrase in lower_narrative:
                red_flags.append(guidance)

        return DoctorPreparationSummary(
            symptom_summary=symptom_summary,
            primary_symptoms=primary_symptoms,
            timeline_and_course=timeline_narrative,
            anatomical_distribution=anatomical_narrative,
            aggravating_and_relieving=aggravating_and_relieving or None,
            relevant_history=relevant_history,
            unresolved_gaps=unresolved_gaps,
            checklist_for_doctor=checklist,
            questions_to_ask_doctor=doctor_questions,
            red_flags=red_flags
        )
