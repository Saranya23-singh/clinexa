# Frontend Architecture & UI/UX Wireframe Specification

## 1. UX Design Philosophy & Visual Language

- **Academic & Healthcare Aesthetic**: Professional dark/light mode healthcare UI using slate, deep indigo, teal, and high-contrast typography (Inter / Roboto).
- **Non-Alarmist Design**: Prominent disclaimers, calm clinical color indicators (Emerald for Green, Amber for Yellow, Rose/Burgundy for Red).
- **Anti-Chatbot Layout**: Multi-column dashboard layout with clear step-by-step progress, evidence breakdown cards, and tabular disease ranking.

---

## 2. Main Page Layouts & User Flows

```
+-----------------------------------------------------------------------------------+
| CLINEXA | Patient Assessment | Results Dashboard | Doctor Review | About & Method |
+-----------------------------------------------------------------------------------+
|  [!] MANDATORY CLINICAL DISCLAIMER: Research Prototype Only - Not a Diagnostic Tool|
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  LEFT PANEL: Input Form                       RIGHT PANEL: Live NLP Analysis      |
|  +---------------------------------------+   +---------------------------------+  |
|  | Patient Narrative:                    |   | Extracted HPO Concepts:         |  |
|  | [ Enter natural language symptoms...] |   | • Tremor (HP:0002353)           |  |
|  |                                       |   | • Hypohidrosis (HP:0000966)     |  |
|  | Demographics (Optional):              |   |                                 |  |
|  | Age: [ 24 ]  Sex: [ Male v ]          |   | Negated Terms (Filtered Out):   |  |
|  | Onset Age: [ 10 ]                     |   | ✗ No headache                   |  |
|  | Family History: [ ... ]               |   +---------------------------------+  |
|  |                                       |                                        |
|  | [ RUN CLINEXA SCREENING PIPELINE ]    |                                        |
|  +---------------------------------------+                                        |
+-----------------------------------------------------------------------------------+
```

---

## 3. The 3-Outcome Results Dashboard Layout

### 3.1 Tier Banner Visual Variants

#### GREEN TIER (Nonspecific / Low Specificity)
```
+-----------------------------------------------------------------------------------+
| (✓) NO STRONG RARE-DISEASE PATTERN DETECTED                                       |
| Features described are common/nonspecific and do not justify rare-disease testing. |
+-----------------------------------------------------------------------------------+
```

#### YELLOW TIER (Ambiguous / Incomplete)
```
+-----------------------------------------------------------------------------------+
| (!) INSUFFICIENT EVIDENCE — FURTHER CLINICAL EVALUATION REQUIRED                  |
| Partial phenotype overlap detected, but critical characteristic features missing. |
+-----------------------------------------------------------------------------------+
```

#### RED TIER (Specific Pattern Identified)
```
+-----------------------------------------------------------------------------------+
| (▲) POTENTIAL RARE-DISEASE PHENOTYPE PATTERN IDENTIFIED                           |
| Specialist evaluation recommended based on specific multi-phenotype alignment.    |
+-----------------------------------------------------------------------------------+
```

---

## 4. Key UI Components Specification

1. **Medical Disclaimer Modal & Sticky Banner**: Requires explicit acknowledgment before first analysis.
2. **Interactive Phenotype Tag Cloud**: Displays extracted HPO terms with toggle controls (Present / Absent / Remove).
3. **Candidate Disease Breakdown Card**:
   - Compatibility score progress bar.
   - Accordion expanding into:
     - **Supporting Features**: Green badges for matched HPO terms.
     - **Missing / Contradicting Features**: Grey/Red badges for expected absent features.
     - **Age / Onset Alignment**: Visual indicator.
4. **RAG Evidence Explorer Tab**: Displays retrieved excerpts from Orphanet/GARD with clickable external DOI/Web links.
5. **Doctor / Review Mode Toggle**: Switch view to reveal raw mathematical weights, IC values, embedding similarity scores, and execution log timeline.
6. **Clinical Screening Report Generator**: One-click export to PDF or printable HTML report.
