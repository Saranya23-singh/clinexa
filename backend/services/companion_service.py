import os
import re
import logging
from typing import Optional, Dict, Any, List
from backend.phenotype.hpo_loader import HPOLoader
from backend.ranking.knowledge_base import DiseaseKnowledgeBase
from backend.services.db_service import DatabaseService
from backend.services.doctor_prep_service import DoctorPreparationService
from backend.models.observation import ClinicalObservation

logger = logging.getLogger("clinexa.companion")


class AIHealthCompanionService:
    _instance: Optional['AIHealthCompanionService'] = None

    def __init__(self):
        self.hpo_loader = HPOLoader.get_instance()
        self.kb = DiseaseKnowledgeBase.get_instance()
        self.db = DatabaseService.get_instance()
        self.doctor_prep_service = DoctorPreparationService()

    @classmethod
    def get_instance(cls) -> 'AIHealthCompanionService':
        if cls._instance is None:
            cls._instance = AIHealthCompanionService()
        return cls._instance

    def respond(self, message: str, user_id: str, session_context_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Generates a clinically-grounded, non-diagnostic appointment-preparation response
        derived from the HPO ontology, Orphanet knowledge base, and session findings.
        """
        clean_msg = message.strip()
        lower_msg = clean_msg.lower()

        # Save user message
        self.db.save_chat_message(user_id=user_id, role="user", message=clean_msg, session_context_id=session_context_id)

        # Pull session context if specified, or default to the most recent user session
        session_data = None
        if session_context_id:
            session_data = self.db.get_screening_session(session_context_id, user_id)
        if not session_data:
            recent_screenings = self.db.list_user_screenings(user_id, limit=1)
            if recent_screenings:
                session_data = recent_screenings[0]

        response_text = ""
        suggested_questions = []

        # Urgent Warning Signs Check (Safety first)
        red_flag_alert = None
        for phrase, warning in self.doctor_prep_service.RED_FLAG_PATTERNS:
            if phrase in lower_msg:
                red_flag_alert = warning
                break

        if red_flag_alert:
            response_text = (
                f"🚨 **Urgent Medical Advisory**:\n\n{red_flag_alert}\n\n"
                "Please do not delay seeking immediate medical attention or calling emergency healthcare services if you are experiencing severe, worsening, or dangerous acute symptoms."
            )
            suggested_questions = [
                "What should I tell my doctor?",
                "What questions should I ask my doctor?",
                "What does my screening outcome mean?"
            ]

        # 1. Action A: "Help me describe my symptoms to a doctor"
        elif any(w in lower_msg for w in ["describe my symptoms", "tell my doctor", "how to explain", "appointment summary", "rephrase my symptoms"]):
            if session_data:
                narrative = session_data.get("narrative", "")
                raw_obs = session_data.get("observations") or []
                # Reconstruct observation models for prep service
                obs_models = [ClinicalObservation(**o) if isinstance(o, dict) and "original_text" in o else o for o in raw_obs]
                
                doc_prep = self.doctor_prep_service.generate_doctor_preparation(
                    narrative=narrative,
                    observations=obs_models,
                    demographics=session_data.get("demographics")
                )

                response_text = (
                    "Here is a structured, factual **Clinical Symptom Summary** formatted for your doctor's appointment:\n\n"
                    f"**1. Chief Concern & Findings**:\n{doc_prep.symptom_summary}\n\n"
                    f"**2. Timeline & Progression**:\n• {doc_prep.timeline_and_course}\n\n"
                    f"**3. Anatomical Distribution**:\n• {doc_prep.anatomical_distribution}\n\n"
                )
                if doc_prep.aggravating_and_relieving:
                    response_text += f"**4. Triggers & Relieving Factors**:\n• {doc_prep.aggravating_and_relieving}\n\n"
                if doc_prep.relevant_history:
                    response_text += f"**5. Family & Background Context**:\n• {doc_prep.relevant_history}\n\n"

                response_text += (
                    "💡 *You can copy or export this summary to share directly with your healthcare provider during your consultation.*"
                )
            else:
                response_text = (
                    "To prepare an individualized symptom summary, please run a screening session or enter your narrative first. "
                    "Once you have a recorded screening, I will assemble your timeline, body sites, and progression into an appointment-ready note!"
                )
            
            suggested_questions = [
                "What should I tell my doctor?",
                "What questions should I ask my doctor?",
                "What does my screening outcome mean?"
            ]

        # 2. Action B: "What should I tell my doctor?" (Personalized Checklist)
        elif any(w in lower_msg for w in ["what should i tell", "what to tell", "checklist", "doctor checklist"]):
            if session_data:
                narrative = session_data.get("narrative", "")
                raw_obs = session_data.get("observations") or []
                obs_models = [ClinicalObservation(**o) if isinstance(o, dict) and "original_text" in o else o for o in raw_obs]
                doc_prep = self.doctor_prep_service.generate_doctor_preparation(
                    narrative=narrative,
                    observations=obs_models,
                    demographics=session_data.get("demographics")
                )
                checklist_items = "\n".join([f"• {item}" for item in doc_prep.checklist_for_doctor])
                response_text = (
                    "Here is your **Personalized Checklist for Your Doctor Consultation**:\n\n"
                    f"{checklist_items}\n\n"
                    "📋 **Key Documents to Bring**:\n"
                    "• Previous lab reports (CBC, ESR/CRP, metabolic panel, hormone levels)\n"
                    "• Radiology records or imaging disks (X-rays, MRI, CT scans)\n"
                    "• Current list of prescribed medications, vitamins, and dosages"
                )
            else:
                response_text = (
                    "Here is a general checklist for a diagnostic consultation:\n\n"
                    "• When each symptom began and whether onset was sudden or gradual\n"
                    "• How symptoms have changed over time (worsening, stable, episodic)\n"
                    "• Exact anatomical locations and whether one or both sides are affected\n"
                    "• Relevant family medical history (autoimmune, neurological, or rare conditions)\n"
                    "• Impact of symptoms on work, walking, sleep, and everyday activities"
                )
            suggested_questions = [
                "What questions should I ask my doctor?",
                "Help me describe my symptoms to a doctor",
                "What does my screening outcome mean?"
            ]

        # 3. Action C: "What questions should I ask my doctor?"
        elif any(w in lower_msg for w in ["what questions should i ask", "questions to ask", "ask my doctor", "ask doctor"]):
            if session_data:
                narrative = session_data.get("narrative", "")
                raw_obs = session_data.get("observations") or []
                obs_models = [ClinicalObservation(**o) if isinstance(o, dict) and "original_text" in o else o for o in raw_obs]
                doc_prep = self.doctor_prep_service.generate_doctor_preparation(
                    narrative=narrative,
                    observations=obs_models,
                    demographics=session_data.get("demographics")
                )
                questions_items = "\n".join([f"• **Q{idx+1}**: {q}" for idx, q in enumerate(doc_prep.questions_to_ask_doctor)])
                response_text = (
                    "Here are **Personalized Questions to Ask Your Physician**:\n\n"
                    f"{questions_items}\n\n"
                    "💡 *Tip: Pick the 2 or 3 questions most important to you first, as physician appointments often have limited time.*"
                )
            else:
                response_text = (
                    "Here are essential questions to ask your physician:\n\n"
                    "• What possible conditions could explain this combination of symptoms?\n"
                    "• What basic laboratory tests or imaging would be most informative?\n"
                    "• Could these symptoms be related to a common condition like migraine or joint strain?\n"
                    "• At what point would a specialist referral (e.g. Neurologist, Rheumatologist) be appropriate?\n"
                    "• What warning signs should prompt me to seek urgent care?"
                )
            suggested_questions = [
                "Help me describe my symptoms to a doctor",
                "What should I tell my doctor?",
                "What does my screening outcome mean?"
            ]

        # 4. Questions about Screening Outcomes (Green, Yellow, Red)
        elif any(w in lower_msg for w in ["what does green mean", "what does yellow mean", "what does red mean", "screening status", "outcome mean", "three outcome"]):
            response_text = (
                "Clinexa evaluates clinical findings using a Three-Outcome Decision Framework:\n\n"
                "• 🟢 **GREEN (No Significant Pattern)**: The symptoms described represent common, nonspecific complaints "
                "(such as isolated joint strain, tension headache, or mild fatigue) with low statistical specificity for rare genetic disorders.\n\n"
                "• 🟡 **YELLOW (Insufficient Evidence)**: A partial overlap with known rare syndromes was detected, but key pathognomonic features are missing or unconfirmed. "
                "Further clinical testing and longitudinal observation are recommended.\n\n"
                "• 🔴 **RED (Potential Pattern)**: High-specificity multi-phenotype alignment was identified across Orphanet reference cohorts. "
                "Specialist clinical genetics or multidisciplinary consultation is advised.\n\n"
                "⚠️ *Remember: Clinexa is an academic research prototype, not a medical diagnostic device.*"
            )
            suggested_questions = [
                "What is Information Content (IC)?",
                "What questions should I ask my doctor?",
                "Help me describe my symptoms to a doctor"
            ]

        # 5. Questions about Information Content (IC)
        elif any(w in lower_msg for w in ["information content", "ic weight", "what is ic"]):
            response_text = (
                "**Information Content (IC)** is a computational measure of clinical specificity based on Shannon entropy:\n\n"
                "• **Common / Nonspecific symptoms** (like headache, fatigue, or knee pain) appear in thousands of conditions and have **low IC** (< 3.5).\n"
                "• **Highly specific phenotypes** (such as absent skin pigmentation in sunlight, episodic ataxia, or macrocephaly) occur in very few syndromes and carry **high IC** (> 6.5).\n\n"
                "Clinexa uses IC to ensure that common complaints do not accidentally trigger rare-disease matches simply because they appear in large medical databases."
            )
            suggested_questions = [
                "What does my screening outcome mean?",
                "Can you explain my candidate diseases?",
                "What questions should I ask my doctor?"
            ]

        # 6. Contextual Session Inquiries
        elif session_data and any(w in lower_msg for w in ["my result", "my screening", "my candidate", "my symptoms", "explain this"]):
            status = session_data.get("status", "INSUFFICIENT_EVIDENCE")
            observations = session_data.get("observations") or []
            candidates = session_data.get("candidates") or []
            common_diffs = session_data.get("common_differentials") or []
            obs_names = [o.get("hpo_term", o.get("original_text", "")) for o in observations[:4]]

            obs_list_str = ", ".join(obs_names) if obs_names else "your reported symptoms"
            top_cand = candidates[0].get("name") if candidates else None

            response_text = f"Based on your session **{session_data.get('id')}**:\n\n"
            response_text += f"• **Evaluation Outcome**: `{status}`\n"
            response_text += f"• **Identified Phenotypes**: {obs_list_str}\n"

            if common_diffs:
                diff_names = [d.get("name") for d in common_diffs[:2]]
                response_text += f"• **Common Differential Possibilities**: {', '.join(diff_names)}\n"

            if top_cand:
                cov = candidates[0].get("coverage")
                cov_pct = (cov * 100) if (cov is not None and isinstance(cov, (int, float))) else 0
                response_text += f"• **Top Rare Candidate Alignment**: **{top_cand}** ({cov_pct:.0f}% phenotype match).\n\n"
                response_text += "This indicates statistical similarity in clinical feature databases, NOT a confirmed diagnosis. "
            else:
                response_text += "• **Rare Candidates**: No strong rare-disease alignment detected.\n\n"

            response_text += "\n*Would you like help preparing an appointment summary or questions for your doctor?*"
            suggested_questions = [
                "Help me describe my symptoms to a doctor",
                "What questions should I ask my doctor?",
                "What should I tell my doctor?"
            ]

        # 7. Concept Lookup in HPO or Orphanet
        else:
            words = [w for w in re.findall(r'\b[a-zA-Z]{4,}\b', lower_msg) if w not in {"what", "when", "where", "which", "about", "explain", "clinexa", "disease", "symptom"}]
            found_term = None
            for w in words:
                lookup_res = self.hpo_loader.lookup_by_exact_name(w)
                if lookup_res:
                    found_term = lookup_res[0] if isinstance(lookup_res, tuple) else lookup_res
                    break

            if found_term:
                syn_list = [s[0] if isinstance(s, (list, tuple)) else str(s) for s in (found_term.synonyms or [])[:3]]
                response_text = (
                    f"**Human Phenotype Ontology (HPO) Definition for '{found_term.name}'** ({found_term.hpo_id}):\n\n"
                    f"• **Definition**: {found_term.definition or 'Standardized phenotypic abnormality term.'}\n"
                    f"• **Information Content**: {found_term.information_content:.2f} (Specificity)\n"
                    f"• **Synonyms**: {', '.join(syn_list) if syn_list else 'None'}\n\n"
                    "In clinical screening, this term helps standardize natural language descriptions into computational evidence."
                )
                suggested_questions = [
                    "Help me describe my symptoms to a doctor",
                    "What questions should I ask my doctor?",
                    "What does my screening outcome mean?"
                ]
            else:
                response_text = (
                    "I am the **Clinexa Clinical AI Companion**.\n\n"
                    "I can help you:\n"
                    "• **Prepare for Your Doctor**: Generate a concise clinical summary and consultation checklist\n"
                    "• **Questions to Ask**: Suggest tailored questions for your physician or specialist\n"
                    "• **Understand Results**: Explain your screening outcome (Green, Yellow, or Red)\n"
                    "• **Medical Terms**: Define Human Phenotype Ontology (HPO) and Orphanet concepts\n\n"
                    "How can I assist your clinical preparation today?"
                )
                suggested_questions = [
                    "Help me describe my symptoms to a doctor",
                    "What should I tell my doctor?",
                    "What questions should I ask my doctor?"
                ]

        # Save assistant message
        self.db.save_chat_message(user_id=user_id, role="assistant", message=response_text, session_context_id=session_context_id)

        return {
            "reply": response_text,
            "suggested_questions": suggested_questions,
            "session_context_id": session_context_id
        }
