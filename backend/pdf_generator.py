import os
import base64
from io import BytesIO
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def create_report_pdf(scan_data, output_path):
    """
    Generate a beautiful, professional clinical PDF report using ReportLab.
    """
    # Create document template
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )
    
    story = []
    
    # Styles
    styles = getSampleStyleSheet()
    
    # Primary clinical color (Medical Blue)
    primary_color = colors.HexColor("#0284c7")
    text_color = colors.HexColor("#0f172a")
    border_color = colors.HexColor("#cbd5e1")
    light_bg = colors.HexColor("#f8fafc")
    
    # Custom Paragraph Styles
    title_style = ParagraphStyle(
        'ReportTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        textColor=primary_color,
        spaceAfter=15,
        alignment=0 # Left aligned
    )
    
    subtitle_style = ParagraphStyle(
        'ReportSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=colors.HexColor("#64748b"),
        spaceAfter=20
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=primary_color,
        spaceBefore=12,
        spaceAfter=8,
        borderPadding=(0, 0, 2, 0)
    )
    
    body_style = ParagraphStyle(
        'ReportBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=text_color,
        leading=14
    )
    
    body_bold = ParagraphStyle(
        'ReportBodyBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    meta_label = ParagraphStyle(
        'MetaLabel',
        parent=body_style,
        fontName='Helvetica-Bold',
        textColor=colors.HexColor("#475569")
    )
    
    notes_style = ParagraphStyle(
        'DoctorNotes',
        parent=body_style,
        fontName='Helvetica-Oblique',
        textColor=colors.HexColor("#334155")
    )

    # 1. Header
    story.append(Paragraph("AI-Assisted Neuro-Diagnostic Analysis Report", title_style))
    story.append(Paragraph("SYSTEM: NEUROSCAN CLINICAL BRAIN MRI ANALYZER (RESNET-18)", subtitle_style))
    
    # Divider line
    divider = Table([[""]], colWidths=[515], rowHeights=[2])
    divider.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), primary_color),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(divider)
    story.append(Spacer(1, 15))

    # 2. Patient Demographics & Record Meta
    patient_data = [
        [
            Paragraph("Patient Name:", meta_label),
            Paragraph(scan_data.get("name", "N/A"), body_style),
            Paragraph("Patient ID:", meta_label),
            Paragraph(scan_data.get("patient_id", "N/A"), body_style)
        ],
        [
            Paragraph("Age:", meta_label),
            Paragraph(str(scan_data.get("age", "N/A")), body_style),
            Paragraph("Gender:", meta_label),
            Paragraph(scan_data.get("gender", "N/A"), body_style)
        ],
        [
            Paragraph("Scan Date:", meta_label),
            Paragraph(scan_data.get("date", "N/A")[:19], body_style),
            Paragraph("Report ID:", meta_label),
            Paragraph(f"NS-{scan_data.get('id', '0000'):04d}", body_style)
        ]
    ]
    
    patient_table = Table(patient_data, colWidths=[100, 160, 100, 155])
    patient_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('BACKGROUND', (0,0), (-1,-1), light_bg),
        ('BOX', (0,0), (-1,-1), 1, border_color),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
    ]))
    story.append(patient_table)
    story.append(Spacer(1, 15))

    # 3. Primary Diagnostic Summary
    story.append(Paragraph("1. Primary Diagnostic Summary", section_heading))
    
    pred_class = scan_data.get("prediction", "Healthy")
    conf = scan_data.get("confidence", 0.0)
    risk_level = scan_data.get("severity", "Normal")
    recist_status = scan_data.get("recist_status", "Baseline Scan")
    
    diagnosis_box_data = [
        [
            Paragraph("Classification Result:", meta_label),
            Paragraph(f"<b>{pred_class}</b>", ParagraphStyle('Diag', parent=body_style, fontSize=11, textColor=colors.HexColor("#b91c1c") if pred_class != "Healthy (No Tumor)" else colors.HexColor("#15803d"))),
            Paragraph("Risk Severity:", meta_label),
            Paragraph(f"<b>{risk_level}</b>", ParagraphStyle('Risk', parent=body_style, fontSize=11, textColor=colors.HexColor("#b91c1c") if risk_level == "High Risk" else (colors.HexColor("#d97706") if risk_level == "Medium Risk" else colors.HexColor("#15803d"))))
        ],
        [
            Paragraph("Model Confidence:", meta_label),
            Paragraph(f"{conf}%", body_style),
            Paragraph("Affected Lobe / Region:", meta_label),
            Paragraph(scan_data.get("lobe", "N/A"), body_style)
        ],
        [
            Paragraph("Tumor Occupancy %:", meta_label),
            Paragraph(f"{scan_data.get('occupancy', 0.0)}% of brain area", body_style),
            Paragraph("Physical Tumor Size:", meta_label),
            Paragraph(f"{scan_data.get('area_cm2', 0.0)} cm²", body_style)
        ],
        [
            Paragraph("RECIST 1.1 Status:", meta_label),
            Paragraph(f"<b>{recist_status}</b>", ParagraphStyle('Recist', parent=body_style, fontSize=10, textColor=colors.HexColor("#0369a1"))),
            Paragraph("Digital Caliper Metric:", meta_label),
            Paragraph(f"Est. Diameter: {round(float(scan_data.get('area_cm2', 0.5) ** 0.5 * 10 * 1.13), 1)} mm", body_style)
        ]
    ]
    
    diag_table = Table(diagnosis_box_data, colWidths=[130, 130, 130, 125])
    diag_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('BACKGROUND', (0,0), (-1,-1), colors.white),
        ('BOX', (0,0), (-1,-1), 1, border_color),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
    ]))
    story.append(diag_table)
    story.append(Spacer(1, 12))

    # Helper to decode base64 image strings and return temporary files
    temp_files = []
    
    def get_temp_img_flowable(b64_str, filename):
        if not b64_str:
            return None
        if ',' in b64_str:
            b64_str = b64_str.split(',')[1]
        try:
            img_data = base64.b64decode(b64_str)
            with open(filename, "wb") as f:
                f.write(img_data)
            temp_files.append(filename)
            return Image(filename, width=2.3*inch, height=2.3*inch)
        except Exception as e:
            print(f"Error decoding image {filename}: {e}")
            return None

    raw_flowable = get_temp_img_flowable(scan_data.get("raw_image"), "temp_raw.png")
    heatmap_flowable = get_temp_img_flowable(scan_data.get("heatmap_image"), "temp_heatmap.png")
    gradcam_plus_flowable = get_temp_img_flowable(scan_data.get("gradcam_plus_image"), "temp_gcplus.png")
    contour_flowable = get_temp_img_flowable(scan_data.get("contour_image"), "temp_contour.png")

    # 4. Neuro-Imaging Visualizations (Grad-CAM & Contour)
    story.append(Paragraph("2. Neuro-Imaging Visualizations & Explainable AI (XAI)", section_heading))
    
    image_rows = []
    if contour_flowable and (gradcam_plus_flowable or heatmap_flowable):
        xai_img = gradcam_plus_flowable if gradcam_plus_flowable else heatmap_flowable
        xai_label = "Grad-CAM++ Activation" if gradcam_plus_flowable else "Grad-CAM Activation"
        image_rows = [
            [contour_flowable, xai_img],
            [
                Paragraph("<b>Figure A:</b> Segmented Tumor Boundary (Green)<br/>& Centroid Crosshair Localization", ParagraphStyle('Fig', parent=body_style, fontSize=8, textColor=colors.HexColor("#475569"), alignment=1)),
                Paragraph(f"<b>Figure B:</b> Explainable AI {xai_label}<br/>Gradient Localization (layer4)", ParagraphStyle('Fig', parent=body_style, fontSize=8, textColor=colors.HexColor("#475569"), alignment=1))
            ]
        ]
    elif raw_flowable and heatmap_flowable:
        image_rows = [
            [raw_flowable, heatmap_flowable],
            [
                Paragraph("<b>Figure A:</b> Original MRI Scan Input", ParagraphStyle('Fig', parent=body_style, fontSize=8, textColor=colors.HexColor("#475569"), alignment=1)),
                Paragraph("<b>Figure B:</b> Explainable AI Grad-CAM<br/>Activation Map (layer4)", ParagraphStyle('Fig', parent=body_style, fontSize=8, textColor=colors.HexColor("#475569"), alignment=1))
            ]
        ]

    if image_rows:
        img_table = Table(image_rows, colWidths=[250, 250])
        img_table.setStyle(TableStyle([
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 4),
        ]))
        story.append(img_table)
        story.append(Spacer(1, 10))

    # Automated Clinical Impression Section
    impression_data = scan_data.get("clinical_impression")
    if impression_data and isinstance(impression_data, dict):
        story.append(Paragraph("3. Automated Clinical Impression & Radiologist Synthesis", section_heading))
        imp_primary = impression_data.get("primary", "")
        imp_findings = impression_data.get("findings", "")
        imp_recs = "<br/>• ".join(impression_data.get("recommendations", []))
        if imp_recs:
            imp_recs = "• " + imp_recs
        
        impression_table_data = [
            [
                Paragraph("<b>Primary Impression:</b>", meta_label),
                Paragraph(f"<b>{imp_primary}</b>", ParagraphStyle('ImpPrim', parent=body_style, fontSize=9.5, textColor=colors.HexColor("#0f172a")))
            ],
            [
                Paragraph("<b>Radiological Findings:</b>", meta_label),
                Paragraph(imp_findings, ParagraphStyle('ImpFind', parent=body_style, fontSize=8.5, leading=12))
            ],
            [
                Paragraph("<b>Action Plan & Recommendations:</b>", meta_label),
                Paragraph(imp_recs, ParagraphStyle('ImpRec', parent=body_style, fontSize=8.5, leading=12, textColor=colors.HexColor("#0369a1")))
            ]
        ]
        imp_table = Table(impression_table_data, colWidths=[130, 385])
        imp_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BACKGROUND', (0,0), (-1,-1), light_bg),
            ('BOX', (0,0), (-1,-1), 1, border_color),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('LEFTPADDING', (0,0), (-1,-1), 8),
            ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ]))
        story.append(imp_table)
        story.append(Spacer(1, 10))

    # Doctor's Notes
    story.append(Paragraph("4. Clinician Observations & Notes", section_heading))
    notes = scan_data.get("notes") or ""
    if not notes.strip():
        notes = "No clinical notes provided. MRI findings are based on deep learning model outputs. Further clinical examination and biopsy are recommended for definitive diagnosis."
    
    notes_box = Table([[Paragraph(notes, notes_style)]], colWidths=[515])
    notes_box.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), light_bg),
        ('BOX', (0,0), (-1,-1), 1, border_color),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(notes_box)
    story.append(Spacer(1, 20))

    # 6. Disclaimer & Signatures
    disclaimer_text = ("<b>Disclaimer:</b> This report is generated by an artificial intelligence model "
                       "for educational and screening assistance purposes. It does not replace the professional "
                       "medical advice, diagnosis, or treatment of a board-certified radiologist or oncologist.")
    story.append(Paragraph(disclaimer_text, ParagraphStyle('Disc', parent=body_style, fontSize=7.5, textColor=colors.HexColor("#64748b"), leading=10)))
    story.append(Spacer(1, 30))

    # Signature lines
    sig_data = [
        [
            Paragraph("_____________________________<br/><b>Examining Radiologist / Physician</b>", body_style),
            Paragraph("_____________________________<br/><b>Neuro-Oncology Review Board</b>", body_style)
        ]
    ]
    sig_table = Table(sig_data, colWidths=[260, 255])
    sig_table.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(sig_table)

    try:
        # Build Document
        doc.build(story)
    finally:
        # Clean up temporary image files
        for temp_file in temp_files:
            if os.path.exists(temp_file):
                try:
                    os.remove(temp_file)
                except Exception as e:
                    print(f"Could not remove temp file {temp_file}: {e}")
