# Bundles index.html, style.css, js/*.js and assets/ into one self-contained file.
# Run from this folder: python3 build.py
from pathlib import Path
import re, base64
here = Path(__file__).parent
mime = {".png": "image/png", ".woff2": "font/woff2"}
def embed(m):
    f = here / "assets" / m[1]
    return "data:" + mime[f.suffix] + ";base64," + base64.b64encode(f.read_bytes()).decode()
inline = lambda t: re.sub(r"assets/([\w-]+\.(?:png|woff2))", embed, t)
html = (here / "index.html").read_text(encoding="utf-8")
html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + inline((here / "style.css").read_text(encoding="utf-8")) + "\n</style>")
scripts = re.findall(r'<script defer src="(js/[^"]+)"></script>', html)
html = re.sub(r'\s*<script defer src="js/[^"]+"></script>', "", html)
code = "\n".join("<script>\n" + (here / s).read_text(encoding="utf-8") + "\n</script>" for s in scripts)
html = re.sub(r'\s*<script defer src="\.\./js/menu\.js"[^>]*></script>', "", html)
code += "\n<script>\n" + (here.parent / "js" / "menu.js").read_text(encoding="utf-8") + "\n</script>"   # links to the live site
html = inline(html).replace("</body>", code + "\n</body>")
out = here / "power-the-kingdom-night-shift.html"
out.write_text(html, encoding="utf-8")
print(out.name, len(html) // 1024, "KB")
