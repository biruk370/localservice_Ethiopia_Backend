import os
import pypdf
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Preformatted
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

# A simple Python script using reportlab to generate BACKEND_API_GUIDE.pdf without heavy network wheels if possible, or we can parse markdown into ReportLab flowables.

def generate_pdf():
    pdf_path = "BACKEND_API_GUIDE.pdf"
    doc = SimpleDocTemplate(pdf_path, pagesize=letter,
                            rightMargin=40, leftMargin=40,
                            topMargin=40, bottomMargin=40)
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=20,
        textColor=colors.HexColor('#1a365d'),
        spaceAfter=15
    )
    
    h2_style = ParagraphStyle(
        'DocH2',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor('#2b6cb0'),
        spaceBefore=15,
        spaceAfter=8
    )

    h3_style = ParagraphStyle(
        'DocH3',
        parent=styles['Heading3'],
        fontSize=12,
        textColor=colors.HexColor('#2c5282'),
        spaceBefore=12,
        spaceAfter=6
    )

    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#333333'),
        spaceAfter=6
    )

    code_style = ParagraphStyle(
        'DocCode',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8.5,
        textColor=colors.HexColor('#1a202c'),
        backColor=colors.HexColor('#f7fafc'),
        borderColor=colors.HexColor('#e2e8f0'),
        borderWidth=1,
        borderPadding=6,
        spaceAfter=8,
        spaceBefore=4
    )

    story = []
    
    with open("BACKEND_API_GUIDE.md", "r", encoding="utf-8") as f:
        lines = f.readlines()
        
    in_code_block = False
    code_buffer = []
    
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("```"):
            if in_code_block:
                # Flush code block
                story.append(Preformatted("\n".join(code_buffer), code_style))
                code_buffer = []
                in_code_block = False
            else:
                in_code_block = True
            continue
            
        if in_code_block:
            code_buffer.append(line.rstrip())
            continue
            
        if stripped.startswith("# "):
            story.append(Paragraph(stripped[2:], title_style))
        elif stripped.startswith("## "):
            story.append(Paragraph(stripped[3:], h2_style))
        elif stripped.startswith("### "):
            story.append(Paragraph(stripped[4:], h3_style))
        elif stripped.startswith("- ") or stripped.startswith("* "):
            story.append(Paragraph("&bull; " + stripped[2:], body_style))
        elif stripped.startswith("1. ") or stripped.startswith("2. ") or stripped.startswith("3. ") or stripped.startswith("4. ") or stripped.startswith("5. ") or stripped.startswith("6. ") or stripped.startswith("7. ") or stripped.startswith("8. ") or stripped.startswith("9. "):
            story.append(Paragraph(stripped, body_style))
        elif stripped == "":
            story.append(Spacer(1, 4))
        else:
            story.append(Paragraph(stripped, body_style))
            
    doc.build(story)
    print("ReportLab PDF generated successfully.")

if __name__ == "__main__":
    generate_pdf()
