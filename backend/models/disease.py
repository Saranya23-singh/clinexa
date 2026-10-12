from enum import Enum
from typing import List, Optional, Dict
from pydantic import BaseModel, Field


class FrequencyCategory(str, Enum):
    VERY_FREQUENT = "VERY_FREQUENT"      # 80-99%
    FREQUENT = "FREQUENT"                # 30-79%
    OCCASIONAL = "OCCASIONAL"            # 5-29%
    VERY_RARE = "VERY_RARE"              # 1-4%
    OBLIGATE = "OBLIGATE"                # 100%
    UNKNOWN = "UNKNOWN"


class PhenotypeAssociation(BaseModel):
    hpo_id: str = Field(..., description="HPO concept ID (e.g. HP:0002353)")
    hpo_name: Optional[str] = Field(None, description="HPO term label")
    assertion: str = Field("PRESENT", description="PRESENT or ABSENT (negated feature)")
    frequency_text: Optional[str] = Field(None, description="Frequency text (e.g. 85%, HP:0040283)")
    frequency_percentage: Optional[float] = Field(None, description="Parsed frequency percentage (0.0 - 100.0)")
    frequency_category: FrequencyCategory = Field(FrequencyCategory.UNKNOWN, description="Categorized frequency tier")
    onset: Optional[str] = Field(None, description="Typical onset stage for this phenotype")
    evidence: Optional[str] = Field(None, description="Evidence code (e.g. PCS, TAS, IEA)")
    aspect: Optional[str] = Field(None, description="Aspect code (P=Phenotype, I=Inheritance, C=Clinical course)")


class GeneAssociation(BaseModel):
    gene_symbol: str = Field(..., description="Gene symbol (e.g. GLA, FBN1)")
    gene_name: Optional[str] = Field(None, description="Full gene name")
    association_type: Optional[str] = Field(None, description="Association type (e.g. Disease-causing germline mutation)")


class DiseaseRecord(BaseModel):
    disease_id: str = Field(..., description="Canonical disease identifier (e.g. ORPHA:586 or OMIM:301500)")
    orpha_code: Optional[int] = Field(None, description="Numeric OrphaCode")
    omim_id: Optional[str] = Field(None, description="OMIM ID if mapped")
    mondo_id: Optional[str] = Field(None, description="Monarch MONDO ID if mapped")
    gard_id: Optional[str] = Field(None, description="NIH GARD ID if mapped")
    name: str = Field(..., description="Primary disease name")
    disorder_type: Optional[str] = Field(None, description="Type of disorder (Disease, Malformation syndrome, etc.)")
    disorder_group: Optional[str] = Field(None, description="Disorder group classification")
    icd10: Optional[str] = Field(None, description="ICD-10 code")
    icd11: Optional[str] = Field(None, description="ICD-11 code")
    age_of_onset: Optional[str] = Field(None, description="Typical age of onset stages")
    inheritance: Optional[str] = Field(None, description="Type of inheritance (Autosomal dominant, etc.)")
    prevalence: Optional[str] = Field(None, description="Prevalence summary string")
    phenotypes: List[PhenotypeAssociation] = Field(default_factory=list, description="Associated HPO phenotypes")
    genes: List[GeneAssociation] = Field(default_factory=list, description="Associated genes")


class DiseaseSearchResponse(BaseModel):
    query: str
    total_results: int
    results: List[DiseaseRecord]
