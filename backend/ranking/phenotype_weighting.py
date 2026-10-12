import math
import logging
from typing import Dict, Optional
from backend.models.disease import FrequencyCategory
from backend.phenotype.hpo_loader import HPOLoader

logger = logging.getLogger("clinexa.phenotype_weighting")


class PhenotypeWeighter:
    FREQUENCY_WEIGHTS: Dict[FrequencyCategory, float] = {
        FrequencyCategory.OBLIGATE: 1.0,
        FrequencyCategory.VERY_FREQUENT: 0.9,
        FrequencyCategory.FREQUENT: 0.6,
        FrequencyCategory.OCCASIONAL: 0.3,
        FrequencyCategory.VERY_RARE: 0.1,
        FrequencyCategory.UNKNOWN: 0.5
    }

    def __init__(self, hpo_loader: Optional[HPOLoader] = None):
        self.hpo_loader = hpo_loader or HPOLoader.get_instance()

    def get_information_content(self, hpo_id: str) -> float:
        """
        Retrieves precalculated Information Content IC(p) from HPOLoader.
        If term is unknown, returns default baseline IC of 4.0.
        """
        term = self.hpo_loader.get_term(hpo_id)
        if term:
            return term.information_content
        return 4.0

    def get_frequency_multiplier(self, category: FrequencyCategory, percentage: Optional[float] = None) -> float:
        """
        Returns frequency multiplier w_freq based on Orphanet frequency category or percentage.
        """
        if percentage is not None and percentage > 0:
            return max(0.1, min(1.0, percentage / 100.0))
        return self.FREQUENCY_WEIGHTS.get(category, 0.5)

    def calculate_match_weight(self, hpo_id: str, category: FrequencyCategory = FrequencyCategory.UNKNOWN, percentage: Optional[float] = None) -> float:
        """
        Composite match weight W(p, D) = IC(p) * w_freq(D, p)
        """
        ic = self.get_information_content(hpo_id)
        w_freq = self.get_frequency_multiplier(category, percentage)
        return ic * w_freq
