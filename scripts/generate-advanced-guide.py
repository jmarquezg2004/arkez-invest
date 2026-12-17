"""Build the paid "Guía avanzada" with the editorial layout of the study editions.

The PDF lives in deployment/research/privado/: it is never part of the public
export and only the staging worker attaches it to the order email."""
import importlib.util
import json
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("editions", ROOT / "scripts/generate-resource-pdfs.py")
ed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ed)

DOC = json.loads((ROOT / "resources/guia-avanzada.json").read_text(encoding="utf-8"))
DEST = ROOT / "deployment/research/privado" / f"{DOC['slug']}.pdf"


def conclusions(canvas, document):
    canvas.bookmarkPage(f"page-{canvas.getPageNumber()}", fit="XYZ", left=0, top=ed.PAGE_H, zoom=0)
    y = ed.page_frame(canvas, document, "Conclusiones y fuentes")
    for i, text in enumerate(document["conclusions"], start=1):
        ed.label(canvas, f"{i:02d}", ed.LEFT, y - 13, color=ed.NAVY)
        y = ed.paragraph(canvas, text, ed.LEFT + 24, y, "body", ed.W - 24) - 15
    canvas.setStrokeColor(ed.LINE)
    canvas.line(ed.LEFT, y, ed.LEFT + ed.W, y)
    ed.label(canvas, "REFERENCIAS CONSULTADAS", ed.LEFT, y - 20, color=ed.NAVY)
    y -= 34
    for source in document["sources"]:
        address = escape(source["url"], {'"': "&quot;"})
        y = ed.paragraph(canvas, f'<link href="{address}">{escape(source["name"])}</link>', ed.LEFT, y, "link", markup=True) - 3
        y = ed.paragraph(canvas, source["url"], ed.LEFT, y, "small") - 12
    assert y >= 70, y
    canvas.showPage()


def main():
    DEST.parent.mkdir(parents=True, exist_ok=True)
    canvas = Canvas(str(DEST), pagesize=A4, lang="es", pageCompression=1)
    canvas.setTitle(f"{DOC['series']} · {DOC['title']}")
    canvas.setAuthor("Arkez Invest")
    canvas.setSubject(DOC["subtitle"])
    ed.cover(canvas, DOC)
    ed.contents(canvas, DOC)
    for chapter in DOC["chapters"]:
        ed.chapter_page(canvas, DOC, chapter)
    conclusions(canvas, DOC)
    canvas.save()
    print(DEST)


if __name__ == "__main__":
    main()
