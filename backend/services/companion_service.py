import os
import re
import logging
from typing import Optional, Dict, Any, List
from backend.phenotype.hpo_loader import HPOLoader
from backend.ranking.knowledge_base import DiseaseKnowledgeBase
from backend.services.db_service import DatabaseService

logger = logging.getLogger("clinexa.companion")


class AIHealthCompanionService:
    _instance: Optional['AIHealthCompanionService'] = None

    def __init__(self):
        self.hpo_loader = HPOLoader.get_instance()
        self.kb = DiseaseKnowledgeBase.get_instance()
        self.db = DatabaseService.get_instance()

    @classmethod
    def get_instance(cls) -> 'AIHealthCompanionService':
        if cls._instance is None:
            cls._instance = AIHealthCompanionService()
        return cls._instance

    def respond(self, message: str, user_id: str, session_context_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Generates a clinically-grounded, non-diagnostic educational response
        derived from the HPO ontology, Orphanet knowledge base, and session findings.
        """
        clean_msg = message.strip()
        lower_msg = clean_msg.lower()

        # Save user message
        self.db.save_chat_message(user_id=user_id, role="user", message=clean_msg, session_context_id=session_context_id)

        # Pull session context if specified
        session_data = None
        if session_context_id:
            session_data = self.db.get_screening_session(session_context_id, user_id)

        response_text = ""
        suggested_questions = []

        # 1. Questions about Screening Outcomes (Green, Yellow, Red)
        if any(w in lower_msg for w in ["what does green mean", "what does yellow mean", "what does red mean", "screening status", "outcome mean", "three outcome"]):
            response_text = (
                "Clinexa evaluates clinical findings using a Three-Outcome Decision Framework:\n\n"
                "• 🟢 **GREEN (No Significant Pattern)**: The symptoms you described are common, nonspecific (e.g. general fatigue, isolated joint strain), "
                "or lack the multi-system specificity characteristic of rare genetic disorders.\n\n"
                "• 🟡 **YELLOW (Insufficient Evidence)**: A partial overlap with known rare syndromes was identified, but key pathognomonic features are missing or unconfirmed. "
                "Further clinical tests and symptom observation are advised.\n\n"
                "• 🔴 **RED (Potential Pattern)**: High-specificity multi-phenotype alignment was detected across Orphanet reference cohorts. "
                "Consultation with a clinical geneticist or relevant subspecialist is strongly recommended.\n\n"
                "⚠️ *Remember: Clinexa is an academic research prototype, not a medical diagnostic device.*"
            )
            suggested_questions = [
                "What is Information Content (IC)?",
                "What questions should I ask my doctor?",
                "How does Clinexa prevent false positives?"
            ]

        # 2. Questions about Information Content (IC)
        elif any(w in lower_msg for w in ["information content", "ic weight", "what is ic"]):
            response_text = (
                "**Information Content (IC)** is a computational measure of clinical specificity based on Shannon entropy:\n\n"
                "• **Common / Nonspecific symptoms** (like headache, fatigue, or knee pain) appear in thousands of conditions and have **low IC** (< 3.5).\n"
                "• **Highly specific phenotypes** (such as macrocephaly, laryngeal angioedema, or episodic ataxia) occur in very few syndromes and carry **high IC** (> 6.5).\n\n"
                "Clinexa uses IC to ensure that common complaints do not accidentally trigger rare-disease matches simply because they appear in large medical databases."
            )
            suggested_questions = [
                "How are missing symptoms handled?",
                "What does my screening score mean?",
                "Can you explain my candidate diseases?"
            ]

        # 3. Doctor Discussion / Preparation for Appointment
        elif any(w in lower_msg for w in ["doctor", "appointment", "specialist", "what should i ask", "questions to ask"]):
            response_text = (
                "Here are practical, evidence-based recommendations to discuss with your healthcare provider:\n\n"
                "1. **Bring a Detailed Timeline**: Note when each symptom began, how frequently attacks occur, and whether they are stable or progressive.\n"
                "2. **Ask About Targeted Diagnostics**: Inquire whether baseline labs (e.g., CPK, complement C1-INH levels, inflammatory markers) or specialized imaging are indicated.\n"
                "3. **Explore Genetic Evaluation**: If multiple high-specificity features co-occur, ask whether referral to a clinical genetics clinic for exome or multi-gene panel testing is appropriate.\n"
                "4. **Download Your Report**: You can download the complete Clinexa PDF report from the Results page to share directly with your clinician."
            )
            suggested_questions = [
                "How can I download my PDF report?",
                "What family history details should I collect?",
                "What should I do if my symptoms worsen?"
            ]

        # 4. Contextual Session Inquiries
        elif session_data and any(w in lower_msg for w in ["my result", "my screening", "my candidate", "my symptoms", "explain this"]):
            status = session_data.get("status", "INSUFFICIENT_EVIDENCE")
            observations = session_data.get("observations") or []
            candidates = session_data.get("candidates") or []
            obs_names = [o.get("hpo_term", o.get("original_text", "")) for o in observations[:4]]

            obs_list_str = ", ".join(obs_names) if obs_names else "your reported symptoms"
            top_cand = candidates[0].get("name") if candidates else None

            response_text = f"Based on your session **{session_data.get('id')}**:\n\n"
            response_text += f"• **Evaluation Outcome**: `{status}`\n"
            response_text += f"• **Identified Phenotypes**: {obs_list_str}\n"

            if top_cand:
                cov = candidates[0].get("coverage")
                cov_pct = (cov * 100) if (cov is not None and isinstance(cov, (int, float))) else 0
                response_text += f"• **Top Ranked Pattern**: **{top_cand}** with {cov_pct:.0f}% phenotype alignment.\n\n"
                response_text += "This indicates that the combination of features you described shows statistical overlap with clinical descriptions of this condition in Orphanet. "
            else:
                response_text += "• **Candidates**: No strong multi-phenotype alignment was found.\n\n"

            response_text += "\n*Would you like me to explain any specific phenotype, or help prepare discussion points for your doctor?*"
            suggested_questions = [
                "What tests might a doctor consider?",
                "What is the difference between correlation and diagnosis?",
                "How do I track my symptoms over time?"
            ]

        # 5. Concept Lookup in HPO or Orphanet
        else:
            # Check if user mentioned an HPO concept or search query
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
                    "In rare disease screening, this term helps standardize natural language descriptions so algorithms can match them to clinical disease databases."
                )
                suggested_questions = [
                    "What other symptoms are associated with this?",
                    "What questions should I ask my doctor?",
                    "What does my screening outcome mean?"
                ]
            else:
                response_text = (
                    "I am the **Clinexa Clinical AI Companion**.\n\n"
                    "I can help you:\n"
                    "• Understand your **screening outcome** (Green, Yellow, or Red)\n"
                    "• Explain **biomedical terminology** and Human Phenotype Ontology (HPO) concepts\n"
                    "• Understand why certain phenotypes have high **Information Content (IC)**\n"
                    "• Prepare **focused questions** for your next appointment with a specialist\n\n"
                    "What aspect of your screening or symptoms would you like to explore?"
                )
                suggested_questions = [
                    "What does my screening outcome mean?",
                    "What is Information Content (IC)?",
                    "What questions should I ask my doctor?"
                ]

        # Save assistant message
        self.db.save_chat_message(user_id=user_id, role="assistant", message=response_text, session_context_id=session_context_id)

        return {
            "reply": response_text,
            "suggested_questions": suggested_questions,
            "session_context_id": session_context_id
        }
