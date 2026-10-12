import io
from datetime import datetime
from typing import Dict, Any, List
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

# Brand Colors matching Clinexa Visual Identity
NAVY = colors.HexColor("#0f4c81")
TEAL = colors.HexColor("#00a896")
TEXT_MAIN = colors.HexColor("#0f172a")
TEXT_MUTED = colors.HexColor("#475569")
BG_SUBTLE = colors.HexColor("#f8fafc")
BORDER_COLOR = colors.HexColor("#e2e8f0")

COLOR_GREEN_BG = colors.HexColor("#ecfdf5")
COLOR_GREEN_TEXT = colors.HexColor("#065f46")
COLOR_AMBER_BG = colors.HexColor("#fffbeb")
COLOR_AMBER_TEXT = colors.HexColor("#92400e")
COLOR_ROSE_BG = colors.HexColor("#fff1f2")
COLOR_ROSE_TEXT = colors.HexColor("#9f1239")


def generate_screening_pdf(session_data: Dict[str, Any], user_data: Dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=NAVY,
        spaceAfter=4
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=13,
        textColor=TEAL
    )

    disclaimer_style = ParagraphStyle(
        'Disclaimer',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#b45309")
    )

    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=NAVY,
        spaceBefore=10,
        spaceAfter=6
    )

    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=TEXT_MAIN
    )

    body_bold = ParagraphStyle(
        'BodyBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=10.5,
        textColor=TEXT_MAIN
    )

    story = []

    # 1. Header Banner
    story.append(Paragraph("CLINEXA", title_style))
    story.append(Paragraph("Rare Disease Screening & Clinical Reasoning Summary Report", subtitle_style))
    story.append(Spacer(1, 6))

    # 2. Prominent Academic Disclaimer Box
    disclaimer_text = (
        "<b>ACADEMIC RESEARCH DISCLAIMER:</b> Clinexa is an experimental clinical decision-support "
        "prototype developed for scientific inquiry. It is <b>NOT</b> a medical diagnostic device, "
        "does not establish a confirmed clinical diagnosis, and must never replace formal clinical evaluation "
        "or genetic counseling by qualified medical practitioners."
    )
    disclaimer_table = Table(
        [[Paragraph(disclaimer_text, disclaimer_style)]],
        colWidths=[7.25 * inch]
    )
    disclaimer_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), COLOR_AMBER_BG),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#fcd34d")),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(disclaimer_table)
    story.append(Spacer(1, 10))

    # 3. Patient & Report Metadata
    demographics = session_data.get("demographics") or {}
    age_str = f"{demographics.get('age', 'Not specified')} years" if demographics.get('age') else "Not specified"
    sex_str = str(demographics.get('sex', 'Not specified')).capitalize()
    onset_str = f"{demographics.get('onset_age', 'Not specified')} years" if demographics.get('onset_age') else "Not specified"
    session_id = session_data.get("id", "CLX-UNKNOWN")
    report_date = datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")

    meta_data = [
        [
            Paragraph(f"<b>Session ID:</b> {session_id}", body_style),
            Paragraph(f"<b>Report Generated:</b> {report_date}", body_style),
            Paragraph(f"<b>Patient Age:</b> {age_str}", body_style)
        ],
        [
            Paragraph(f"<b>Patient Name:</b> {user_data.get('display_name', 'Anonymous')}", body_style),
            Paragraph(f"<b>Patient Sex:</b> {sex_str}", body_style),
            Paragraph(f"<b>Reported Onset:</b> {onset_str}", body_style)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[2.4 * inch, 2.5 * inch, 2.35 * inch])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), BG_SUBTLE),
        ('BOX', (0, 0), (-1, -1), 1, BORDER_COLOR),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 10))

    # 4. Clinical Narrative
    story.append(Paragraph("Reported Clinical Narrative", section_heading))
    narrative_text = session_data.get("narrative", "No clinical narrative provided.")
    narrative_table = Table([[Paragraph(f"<i>\"{narrative_text}\"</i>", body_style)]], colWidths=[7.25 * inch])
    narrative_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.white),
        ('BOX', (0, 0), (-1, -1), 1, BORDER_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(narrative_table)
    story.append(Spacer(1, 10))

    # 5. Three-Outcome Screening Evaluation
    story.append(Paragraph("Screening Outcome Evaluation", section_heading))
    status = session_data.get("status", "INSUFFICIENT_EVIDENCE")
    status_msg = session_data.get("status_message", "")

    if status == "POTENTIAL_RARE_DISEASE_PATTERN":
        outcome_color_bg = COLOR_ROSE_BG
        outcome_color_text = COLOR_ROSE_TEXT
        outcome_label = "RED: Potential Rare-Disease Phenotype Pattern Identified"
    elif status == "INSUFFICIENT_EVIDENCE":
        outcome_color_bg = COLOR_AMBER_BG
        outcome_color_text = COLOR_AMBER_TEXT
        outcome_label = "YELLOW: Insufficient Evidence — Further Clinical Evaluation Required"
    else:
        outcome_color_bg = COLOR_GREEN_BG
        outcome_color_text = COLOR_GREEN_TEXT
        outcome_label = "GREEN: No Significant Rare-Disease Pattern Detected"

    outcome_style = ParagraphStyle(
        'OutcomeStyle',
        parent=body_style,
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=outcome_color_text
    )

    outcome_content = [
        Paragraph(f"<b>{outcome_label}</b>", outcome_style),
        Spacer(1, 3),
        Paragraph(status_msg, body_style)
    ]
    outcome_table = Table([[outcome_content]], colWidths=[7.25 * inch])
    outcome_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), outcome_color_bg),
        ('BOX', (0, 0), (-1, -1), 1.5, outcome_color_text),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(outcome_table)
    story.append(Spacer(1, 10))

    # 6. Extracted Phenotypes Table
    story.append(Paragraph("Extracted & Normalized Phenotype Concepts (HPO)", section_heading))
    observations = session_data.get("observations") or []
    if observations:
        pheno_rows = [
            [
                Paragraph("Reported Finding", table_header_style),
                Paragraph("HPO ID", table_header_style),
                Paragraph("Normalized HPO Term", table_header_style),
                Paragraph("Status", table_header_style),
                Paragraph("IC Weight", table_header_style),
                Paragraph("Specificity", table_header_style),
            ]
        ]
        for obs in observations[:10]:
            ic_val = f"{obs.get('information_content', 0.0):.2f}" if obs.get('information_content') is not None else "N/A"
            pheno_rows.append([
                Paragraph(str(obs.get("original_text") or ""), table_cell_style),
                Paragraph(str(obs.get("hpo_id") or "N/A"), table_cell_style),
                Paragraph(str(obs.get("hpo_term") or "N/A"), table_cell_style),
                Paragraph(str(obs.get("status") or "PRESENT"), table_cell_style),
                Paragraph(ic_val, table_cell_style),
                Paragraph(str(obs.get("specificity_category") or "MODERATE"), table_cell_style),
            ])

        pheno_table = Table(pheno_rows, colWidths=[1.8 * inch, 0.9 * inch, 2.0 * inch, 0.8 * inch, 0.8 * inch, 0.95 * inch])
        pheno_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), NAVY),
            ('BOX', (0, 0), (-1, -1), 1, BORDER_COLOR),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('LEFTPADDING', (0, 0), (-1, -1), 4),
            ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(pheno_table)
    else:
        story.append(Paragraph("<i>No structured phenotypes were mapped from narrative.</i>", body_style))

    story.append(Spacer(1, 10))

    # 7. Candidate Rare Diseases Table (if any)
    candidates = session_data.get("candidates") or []
    if candidates:
        story.append(Paragraph("Ranked Candidate Rare Diseases (Orphanet Ingestion)", section_heading))
        cand_rows = [
            [
                Paragraph("Rank", table_header_style),
                Paragraph("Rare Disease Entity", table_header_style),
                Paragraph("Identifier", table_header_style),
                Paragraph("Match Score", table_header_style),
                Paragraph("Coverage", table_header_style),
                Paragraph("Key Supporting Phenotypes", table_header_style),
            ]
        ]
        for idx, cand in enumerate(candidates[:5], 1):
            score_val = f"{cand.get('screening_score', 0.0):.1f}"
            cov_val = f"{cand.get('coverage', 0.0) * 100:.0f}%"
            supp_phenos = ", ".join([p.get('hpo_term', '') for p in cand.get('supporting_phenotypes', [])[:3]])
            cand_rows.append([
                Paragraph(str(idx), table_cell_style),
                Paragraph(cand.get("name", "Unknown Disease"), table_cell_style),
                Paragraph(cand.get("disease_id", "N/A"), table_cell_style),
                Paragraph(score_val, table_cell_style),
                Paragraph(cov_val, table_cell_style),
                Paragraph(supp_phenos or "General phenotype overlap", table_cell_style),
            ])

        cand_table = Table(cand_rows, colWidths=[0.5 * inch, 2.5 * inch, 1.0 * inch, 0.8 * inch, 0.75 * inch, 1.7 * inch])
        cand_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), TEAL),
            ('BOX', (0, 0), (-1, -1), 1, BORDER_COLOR),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('LEFTPADDING', (0, 0), (-1, -1), 4),
            ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(cand_table)
        story.append(Spacer(1, 10))

    # 8. Clinical Discussion Points & Next Steps
    story.append(Paragraph("Recommended Clinical Discussion Points", section_heading))
    discussion_points = [
        "1. <b>Symptom Progression:</b> Provide a chronological record of symptom triggers, attack frequencies, and functional limitations.",
        "2. <b>Diagnostic Workup:</b> Inquire whether targeted blood panels, biochemical enzyme assays, or genetic sequencing (exome/panel) are indicated.",
        "3. <b>Specialist Referral:</b> Request consultation with a medical geneticist, pediatric neurologist, or metabolic disease specialist.",
        "4. <b>Family Tree:</b> Bring records of any family members with similar early-onset, neurological, or autoimmune manifestations."
    ]
    for pt in discussion_points:
        story.append(Paragraph(pt, body_style))
        story.append(Spacer(1, 2))

    story.append(Spacer(1, 10))

    # 9. Provenance & Scientific Data Sources
    story.append(Paragraph("Biomedical Knowledge Base Provenance", section_heading))
    provenance_text = (
        "Grounding knowledge ingested from: <b>Human Phenotype Ontology (HPO)</b> (obo release), "
        "<b>Orphanet/Orphadata</b> (Rare disease epidemiology & clinical phenotypes under CC-BY 4.0), "
        "and <b>GARD (Genetic and Rare Diseases Information Center)</b>. Information Content (IC) "
        "weighted using negative log-frequency across reference rare disease cohorts."
    )
    story.append(Paragraph(provenance_text, table_cell_style))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
