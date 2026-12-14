import markdown
from weasyprint import HTML

with open("BACKEND_API_GUIDE.md", "r", encoding="utf-8") as f:
    md_content = f.read()

html_content = markdown.markdown(md_content, extensions=['fenced_code', 'tables'])

styled_html = f"""
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body {{ font-family: Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #333; margin: 40px; }}
  h1 {{ color: #1a365d; border-bottom: 2px solid #2b6cb0; padding-bottom: 8px; font-size: 24pt; }}
  h2 {{ color: #2b6cb0; margin-top: 25px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; font-size: 16pt; }}
  h3 {{ color: #2c5282; margin-top: 20px; font-size: 13pt; }}
  h4 {{ color: #2d3748; margin-top: 15px; font-size: 11pt; }}
  pre {{ background-color: #f7fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 5px; font-size: 9.5pt; overflow-x: auto; }}
  code {{ font-family: Courier, monospace; background-color: #edf2f7; padding: 2px 4px; border-radius: 3px; font-size: 9.5pt; }}
  pre code {{ background-color: transparent; padding: 0; }}
  ul {{ margin-bottom: 10px; }}
  li {{ margin-bottom: 4px; }}
</style>
</head>
<body>
{html_content}
</body>
</html>
"""

HTML(string=styled_html).write_pdf("BACKEND_API_GUIDE.pdf")
print("PDF generated successfully.")
