from datetime import datetime, timedelta, timezone
import html
import io
import json
import re
import sys
import pymupdf as pdf

def field(label, value):
    # Give long unbroken text a line-break opportunity inside the content box.
    value = re.sub(r'[^\s]{26}', lambda m: m.group() + '\u200b', value)
    value = html.escape(value).replace('\n', '<br>')
    return f'<h3>{label}</h3><p dir="auto">{value}</p>'

data = json.load(sys.stdin)
issued = datetime.now(timezone(timedelta(minutes=data["utcOffsetMinutes"])))
content = f"<h1>{issued:%d %B %Y} &middot; {issued:%H:%M}</h1>"
for label, key in [('Name','name'), ('Project name','project'), ('Control system serial number','serial'), ('Additional notes','notes')]:
    content += field(label, data[key] or 'None provided')
key_lines = [data['key'][i:i+72] for i in range(0, len(data['key']), 72)]
content += '<div class="signature"><h3>License key</h3><p>In SIMPL Windows, paste this key into the module&rsquo;s <b>License_Key</b> parameter.</p><pre>' + '\n'.join(key_lines) + '</pre></div>'
story = pdf.Story(html=content, user_css="""
body {font-family:serif; color:#202020; font-size:12pt}
h1 {font-family:serif; font-size:10pt; font-weight:normal; margin:0 0 23pt;
    padding-bottom:10pt; border-bottom:0.7pt solid #505050}
h3 {font-family:sans-serif; font-size:9pt; font-weight:bold; color:#454545;
    margin:15pt 0 3pt; page-break-after:avoid}
p {margin:0; line-height:1.4}
.signature {margin-top:22pt; border-top:0.5pt solid #888; page-break-inside:avoid}
pre {font-family:monospace; font-size:9pt; margin:6pt 0 0; line-height:1.45}
""")
buf = io.BytesIO()
writer = pdf.DocumentWriter(buf)
while True:
    dev = writer.begin_page(pdf.paper_rect('a4'))
    more, _ = story.place(pdf.Rect(54, 54, 541, 696))
    story.draw(dev)
    writer.end_page()
    if not more: break
writer.close()
with pdf.open(stream=buf.getvalue(), filetype="pdf") as document:
    page = document[-1]
    page.insert_textbox(pdf.Rect(54, 722, 541, 746), "End", fontname="tiro",
                        fontsize=12, align=pdf.TEXT_ALIGN_CENTER)
    page.insert_textbox(pdf.Rect(54, 750, 541, 790),
                        "This is an unofficial, community-developed project.\n"
                        "It is provided without warranty.",
                        fontname="tiro", fontsize=10, align=pdf.TEXT_ALIGN_CENTER)
    sys.stdout.buffer.write(document.tobytes(garbage=3, deflate=True))
