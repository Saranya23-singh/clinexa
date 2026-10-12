import os
import re
import math
import pickle
import logging
from typing import Dict, List, Set, Tuple, Optional

logger = logging.getLogger("clinexa.hpo_loader")


class HPOTerm:
    def __init__(self, hpo_id: str, name: str, definition: str = "", synonyms: Optional[List[Tuple[str, str]]] = None, is_a: Optional[List[str]] = None, alt_ids: Optional[List[str]] = None):
        self.hpo_id = hpo_id
        self.name = name
        self.definition = definition
        self.synonyms = synonyms or []  # List of (synonym_text, synonym_type)
        self.is_a = is_a or []           # List of parent HPO IDs
        self.alt_ids = alt_ids or []     # List of alt IDs
        self.is_obsolete = False
        self.annotation_count = 0
        self.information_content = 0.0
        self.depth = 0

    def to_dict(self) -> Dict:
        return {
            "hpo_id": self.hpo_id,
            "name": self.name,
            "definition": self.definition,
            "synonyms": self.synonyms,
            "is_a": self.is_a,
            "alt_ids": self.alt_ids,
            "information_content": round(self.information_content, 4),
            "depth": self.depth
        }


class HPOLoader:
    _instance: Optional['HPOLoader'] = None

    def __init__(self, obo_path: str = "datasets/HPO/hp.obo", hpoa_path: str = "datasets/HPO/phenotype.hpoa", cache_dir: str = "data/processed"):
        self.obo_path = obo_path
        self.hpoa_path = hpoa_path
        self.cache_path = os.path.join(cache_dir, "hpo_cache.pkl")

        self.terms: Dict[str, HPOTerm] = {}
        self.name_to_id: Dict[str, str] = {}
        self.synonym_to_id: Dict[str, Tuple[str, str]] = {}  # text -> (hpo_id, type)
        self.alt_to_canonical: Dict[str, str] = {}
        self.parent_to_children: Dict[str, Set[str]] = {}
        self.is_loaded = False

    @classmethod
    def get_instance(cls, obo_path: str = "datasets/HPO/hp.obo", hpoa_path: str = "datasets/HPO/phenotype.hpoa") -> 'HPOLoader':
        if cls._instance is None:
            cls._instance = HPOLoader(obo_path=obo_path, hpoa_path=hpoa_path)
            cls._instance.load()
        return cls._instance

    def load(self, force_reload: bool = False):
        if self.is_loaded and not force_reload:
            return

        if not force_reload and os.path.exists(self.cache_path):
            try:
                logger.info(f"Loading HPO data from cache: {self.cache_path}")
                with open(self.cache_path, "rb") as f:
                    cache_data = pickle.load(f)
                    self.terms = cache_data["terms"]
                    self.name_to_id = cache_data["name_to_id"]
                    self.synonym_to_id = cache_data["synonym_to_id"]
                    self.alt_to_canonical = cache_data["alt_to_canonical"]
                    self.parent_to_children = cache_data.get("parent_to_children", {})
                self.is_loaded = True
                logger.info(f"Loaded {len(self.terms)} HPO terms from cache.")
                return
            except Exception as e:
                logger.warning(f"Failed to load HPO cache ({e}), reloading from raw files...")

        logger.info(f"Parsing HPO OBO file: {self.obo_path}")
        self._parse_obo()
        self._build_hierarchy_and_depth()
        self._calculate_information_content()
        self._build_lookup_indexes()
        self._save_cache()
        self.is_loaded = True
        logger.info(f"HPO loading complete. Indexed {len(self.terms)} active terms.")

    def _clean_string(self, text: str) -> str:
        return re.sub(r'\s+', ' ', text.strip().lower())

    def _parse_obo(self):
        if not os.path.exists(self.obo_path):
            raise FileNotFoundError(f"HPO obo file not found at: {self.obo_path}")

        with open(self.obo_path, "r", encoding="utf-8") as f:
            content = f.read()

        blocks = content.split("\n[Term]\n")

        for block in blocks[1:]:  # Skip header block
            if "is_obsolete: true" in block:
                continue

            id_match = re.search(r"^id:\s*(HP:\d+)", block, re.MULTILINE)
            if not id_match:
                continue
            hpo_id = id_match.group(1)

            name_match = re.search(r"^name:\s*(.+)", block, re.MULTILINE)
            name = name_match.group(1).strip() if name_match else ""

            def_match = re.search(r'^def:\s*"([^"]*)"', block, re.MULTILINE)
            definition = def_match.group(1) if def_match else ""

            synonyms = re.findall(r'^synonym:\s*"([^"]*)"\s+(EXACT|BROAD|NARROW|RELATED)', block, re.MULTILINE)
            is_a = re.findall(r'^is_a:\s*(HP:\d+)', block, re.MULTILINE)
            alt_ids = re.findall(r'^alt_id:\s*(HP:\d+)', block, re.MULTILINE)

            term = HPOTerm(
                hpo_id=hpo_id,
                name=name,
                definition=definition,
                synonyms=synonyms,
                is_a=is_a,
                alt_ids=alt_ids
            )

            for alt in alt_ids:
                self.alt_to_canonical[alt] = hpo_id

            self.terms[hpo_id] = term

    def _build_hierarchy_and_depth(self):
        for hpo_id, term in self.terms.items():
            for parent_id in term.is_a:
                if parent_id not in self.parent_to_children:
                    self.parent_to_children[parent_id] = set()
                self.parent_to_children[parent_id].add(hpo_id)

        # BFS for depth from root 'HP:0000001' or 'HP:0000118'
        roots = ["HP:0000001", "HP:0000118"]
        visited = set()
        queue = [(root_id, 0) for root_id in roots if root_id in self.terms]

        while queue:
            node_id, d = queue.pop(0)
            if node_id in visited:
                continue
            visited.add(node_id)
            if node_id in self.terms:
                self.terms[node_id].depth = d

            children = self.parent_to_children.get(node_id, set())
            for child_id in children:
                if child_id not in visited:
                    queue.append((child_id, d + 1))

    def _calculate_information_content(self):
        if not os.path.exists(self.hpoa_path):
            logger.warning(f"phenotype.hpoa file not found at {self.hpoa_path}. Using ontology depth for IC estimate.")
            for term in self.terms.values():
                term.information_content = min(10.0, term.depth * 1.2)
            return

        annotation_counts: Dict[str, int] = {hpo_id: 0 for hpo_id in self.terms}
        total_annotations = 0

        with open(self.hpoa_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("#") or line.startswith("database_id"):
                    continue
                parts = line.strip().split("\t")
                if len(parts) >= 4:
                    hpo_id = parts[3].strip()
                    if hpo_id in self.terms:
                        annotation_counts[hpo_id] += 1
                        total_annotations += 1

        # Propagate counts up hierarchy
        propagated_counts = annotation_counts.copy()
        for hpo_id, term in self.terms.items():
            ancestors = self.get_ancestors(hpo_id)
            count = annotation_counts[hpo_id]
            if count > 0:
                for anc_id in ancestors:
                    propagated_counts[anc_id] = propagated_counts.get(anc_id, 0) + count

        max_count = max(propagated_counts.values()) if propagated_counts and max(propagated_counts.values()) > 0 else 1

        for hpo_id, term in self.terms.items():
            freq = propagated_counts.get(hpo_id, 0)
            if freq == 0:
                term.information_content = min(12.0, 6.0 + (term.depth * 0.8))
            else:
                prob = freq / max_count
                term.information_content = max(0.1, -math.log2(prob))

    def get_ancestors(self, hpo_id: str) -> Set[str]:
        ancestors = set()
        queue = [hpo_id]
        while queue:
            curr = queue.pop(0)
            if curr in self.terms:
                for parent in self.terms[curr].is_a:
                    if parent not in ancestors:
                        ancestors.add(parent)
                        queue.append(parent)
        return ancestors

    def _build_lookup_indexes(self):
        for hpo_id, term in self.terms.items():
            clean_name = self._clean_string(term.name)
            self.name_to_id[clean_name] = hpo_id

            for syn_text, syn_type in term.synonyms:
                clean_syn = self._clean_string(syn_text)
                if clean_syn not in self.synonym_to_id or syn_type == "EXACT":
                    self.synonym_to_id[clean_syn] = (hpo_id, syn_type)

    def _save_cache(self):
        os.makedirs(os.path.dirname(self.cache_path), exist_ok=True)
        try:
            with open(self.cache_path, "wb") as f:
                pickle.dump({
                    "terms": self.terms,
                    "name_to_id": self.name_to_id,
                    "synonym_to_id": self.synonym_to_id,
                    "alt_to_canonical": self.alt_to_canonical,
                    "parent_to_children": self.parent_to_children
                }, f)
            logger.info(f"Saved HPO cache to {self.cache_path}")
        except Exception as e:
            logger.warning(f"Could not write HPO cache: {e}")

    def get_term(self, hpo_id: str) -> Optional[HPOTerm]:
        hpo_id = self.alt_to_canonical.get(hpo_id, hpo_id)
        return self.terms.get(hpo_id)

    def lookup_by_exact_name(self, phrase: str) -> Optional[Tuple[HPOTerm, float]]:
        clean_phrase = self._clean_string(phrase)
        if clean_phrase in self.name_to_id:
            hpo_id = self.name_to_id[clean_phrase]
            return (self.terms[hpo_id], 1.0)
        return None

    def lookup_by_synonym(self, phrase: str) -> Optional[Tuple[HPOTerm, float, str]]:
        clean_phrase = self._clean_string(phrase)
        if clean_phrase in self.synonym_to_id:
            hpo_id, syn_type = self.synonym_to_id[clean_phrase]
            conf = 0.98 if syn_type == "EXACT" else 0.90
            return (self.terms[hpo_id], conf, syn_type)
        return None
