import os
import logging
from typing import List, Tuple, Optional
from backend.phenotype.hpo_loader import HPOLoader, HPOTerm
from backend.nlp.extractor import SymptomExtractor, ExtractedPhrase
from backend.nlp.context import ContextExtractor
from backend.models.phenotype import (
    NormalizedPhenotype, PhenotypeStatus, AssertionStatus,
    MatchingMethod, SpecificityCategory, PhenotypeNormalizeResponse,
    DemographicsInput
)

logger = logging.getLogger("clinexa.normalizer")

# Optional sentence-transformers support
try:
    from sentence_transformers import SentenceTransformer, util
    import torch
    HAS_SENTENCE_TRANSFORMERS = True
except ImportError:
    HAS_SENTENCE_TRANSFORMERS = False


class PhenotypeNormalizer:
    CONFIDENCE_THRESHOLD = 0.65

    def __init__(self, hpo_loader: Optional[HPOLoader] = None, use_embeddings: bool = True):
        self.hpo_loader = hpo_loader or HPOLoader.get_instance()
        self.extractor = SymptomExtractor()
        self.context_extractor = ContextExtractor()

        self.use_embeddings = use_embeddings and HAS_SENTENCE_TRANSFORMERS
        self.embed_model = None
        self.hpo_term_list: List[HPOTerm] = []
        self.hpo_embeddings = None

        if self.use_embeddings:
            self._init_embedding_index()

    def _init_embedding_index(self):
        try:
            logger.info("Initializing SentenceTransformer model ('all-MiniLM-L6-v2')...")
            self.embed_model = SentenceTransformer('all-MiniLM-L6-v2')
            self.hpo_term_list = list(self.hpo_loader.terms.values())
            
            cache_pt_path = "data/processed/hpo_embeddings.pt"
            if os.path.exists(cache_pt_path):
                logger.info(f"Loading pre-computed HPO embeddings from {cache_pt_path}...")
                self.hpo_embeddings = torch.load(cache_pt_path)
            else:
                term_texts = [t.name for t in self.hpo_term_list]
                logger.info(f"Encoding {len(term_texts)} HPO terms for semantic search...")
                self.hpo_embeddings = self.embed_model.encode(term_texts, convert_to_tensor=True, show_progress_bar=False)
                os.makedirs("data/processed", exist_ok=True)
                torch.save(self.hpo_embeddings, cache_pt_path)
                logger.info(f"Saved pre-computed HPO embeddings to {cache_pt_path}")
            logger.info("Semantic embedding index ready.")
        except Exception as e:
            logger.warning(f"Failed to initialize sentence-transformers ({e}). Fallback to rule-based normalization.")
            self.use_embeddings = False

    def _categorize_specificity(self, ic: float) -> SpecificityCategory:
        if ic < 3.5:
            return SpecificityCategory.COMMON_NONSPECIFIC
        elif ic < 6.5:
            return SpecificityCategory.MODERATE
        else:
            return SpecificityCategory.HIGHLY_SPECIFIC

    def normalize_phrase(self, phrase: str, assertion: AssertionStatus = AssertionStatus.PRESENT) -> NormalizedPhenotype:
        clean_phrase = phrase.strip().lower()

        # 1. Exact Name Match
        exact_res = self.hpo_loader.lookup_by_exact_name(clean_phrase)
        if exact_res:
            term, conf = exact_res
            return NormalizedPhenotype(
                original_phrase=phrase,
                hpo_id=term.hpo_id,
                hpo_term=term.name,
                confidence=conf,
                match_method=MatchingMethod.EXACT_NAME,
                status=PhenotypeStatus.NORMALIZED,
                assertion=assertion,
                information_content=term.information_content,
                specificity_category=self._categorize_specificity(term.information_content)
            )

        # 2. Exact Synonym Match
        syn_res = self.hpo_loader.lookup_by_synonym(clean_phrase)
        if syn_res:
            term, conf, syn_type = syn_res
            method = MatchingMethod.EXACT_SYNONYM if syn_type == "EXACT" else MatchingMethod.RELATED_SYNONYM
            return NormalizedPhenotype(
                original_phrase=phrase,
                hpo_id=term.hpo_id,
                hpo_term=term.name,
                confidence=conf,
                match_method=method,
                status=PhenotypeStatus.NORMALIZED,
                assertion=assertion,
                information_content=term.information_content,
                specificity_category=self._categorize_specificity(term.information_content)
            )

        # 3. Substring / Token Match in HPO Names & Synonyms
        for term in self.hpo_loader.terms.values():
            term_name_lower = term.name.lower()
            if clean_phrase == term_name_lower or (len(clean_phrase) > 4 and clean_phrase in term_name_lower):
                return NormalizedPhenotype(
                    original_phrase=phrase,
                    hpo_id=term.hpo_id,
                    hpo_term=term.name,
                    confidence=0.82,
                    match_method=MatchingMethod.SUBSTRING,
                    status=PhenotypeStatus.NORMALIZED,
                    assertion=assertion,
                    information_content=term.information_content,
                    specificity_category=self._categorize_specificity(term.information_content)
                )

        # 4. Semantic Embedding Match (Fallback)
        if self.use_embeddings and self.embed_model is not None and self.hpo_embeddings is not None:
            phrase_vec = self.embed_model.encode(clean_phrase, convert_to_tensor=True)
            scores = util.cos_sim(phrase_vec, self.hpo_embeddings)[0]
            best_idx = int(torch.argmax(scores))
            best_score = float(scores[best_idx])

            if best_score >= self.CONFIDENCE_THRESHOLD:
                best_term = self.hpo_term_list[best_idx]
                return NormalizedPhenotype(
                    original_phrase=phrase,
                    hpo_id=best_term.hpo_id,
                    hpo_term=best_term.name,
                    confidence=round(best_score, 3),
                    match_method=MatchingMethod.SEMANTIC_EMBEDDING,
                    status=PhenotypeStatus.NORMALIZED,
                    assertion=assertion,
                    information_content=best_term.information_content,
                    specificity_category=self._categorize_specificity(best_term.information_content)
                )

        # 5. Unresolved Fallback (No match above threshold)
        return NormalizedPhenotype(
            original_phrase=phrase,
            hpo_id=None,
            hpo_term=None,
            confidence=0.0,
            match_method=MatchingMethod.UNRESOLVED,
            status=PhenotypeStatus.UNRESOLVED,
            assertion=assertion,
            information_content=0.0,
            specificity_category=SpecificityCategory.COMMON_NONSPECIFIC
        )

    def normalize_text(self, text: str, demographics: Optional[DemographicsInput] = None) -> PhenotypeNormalizeResponse:
        # Extract patient context
        context = self.context_extractor.extract_context(text, user_demographics=demographics)

        # Extract phrases
        extracted_phrases = self.extractor.extract_phrases(text)

        normalized_list: List[NormalizedPhenotype] = []
        unresolved_list: List[str] = []

        for item in extracted_phrases:
            res = self.normalize_phrase(item.phrase, assertion=item.assertion)
            if res.status == PhenotypeStatus.NORMALIZED:
                normalized_list.append(res)
            else:
                unresolved_list.append(item.phrase)

        summary_msg = f"Processed text narrative. Extracted {len(extracted_phrases)} clinical phrases ({len(normalized_list)} normalized to HPO, {len(unresolved_list)} unresolved)."

        return PhenotypeNormalizeResponse(
            phenotypes=normalized_list,
            unresolved_phrases=unresolved_list,
            patient_context=context,
            summary=summary_msg
        )
