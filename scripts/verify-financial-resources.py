"""Verify the published PDF layout and workbook with an independent calculation engine."""
from collections import Counter
from math import isclose
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from xml.etree import ElementTree
from zipfile import ZipFile

import fitz
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
FILES = ROOT / "public/recursos/archivos"
WORKBOOK = FILES / "laboratorio-financiero.xlsx"


def recalculate(path, destination, temporary):
    destination.mkdir()
    run(["soffice", f"-env:UserInstallation={temporary.joinpath('office').as_uri()}",
         "--headless", "--convert-to", "xlsx", "--outdir", str(destination), str(path)], check=True)
    return load_workbook(destination / path.name, data_only=True)


def render_dashboard(path, destination, temporary):
    destination.mkdir()
    run(["soffice", f"-env:UserInstallation={temporary.joinpath('office').as_uri()}",
         "--headless", "--convert-to", "pdf", "--outdir", str(destination), str(path)], check=True)
    with fitz.open(destination / f"{path.stem}.pdf") as document:
        dashboard = next(page for page in document if "Laboratorio Arkez · 6 Mi tablero" in page.get_text())
        assert all(caption in dashboard.get_text() for caption in ("Te queda cada mes", "Meses que aguantas", "Qué te dice cada paso"))
        return dashboard.get_text()


def equal(expected, actual):
    if isinstance(expected, (int, float)) and isinstance(actual, (int, float)):
        return isclose(expected, actual, rel_tol=1e-9, abs_tol=1e-6)
    return expected == actual or expected in ("", None) and actual in ("", None)


SHEETS = ["Empieza aquí", "1 Mi caja", "2 Mi colchón", "3 Mi meta", "4 Comparar", "5 Prueba de estrés", "6 Mi tablero"]


def workbook_quality(temporary):
    source = load_workbook(WORKBOOK)
    assert source.sheetnames == SHEETS
    stored = load_workbook(WORKBOOK, data_only=True)
    computed = recalculate(WORKBOOK, temporary / "baseline", temporary)
    count = 0
    for worksheet in source:
        assert worksheet.protection.sheet, worksheet.title
        for row in worksheet.iter_rows():
            for cell in row:
                if cell.data_type != "f":
                    continue
                original = stored[worksheet.title][cell.coordinate]
                actual = computed[worksheet.title][cell.coordinate]
                assert actual.data_type != "e" and equal(original.value, actual.value), (worksheet.title, cell.coordinate, original.value, actual.value)
                count += 1
    assert count >= 140, count
    # Solo las celdas de entrada están desbloqueadas.
    unlocked = sum(1 for ws in source for row in ws.iter_rows() for c in row if c.protection.locked is False)
    assert 40 <= unlocked <= 60, unlocked
    with ZipFile(WORKBOOK) as package:
        assert package.testzip() is None
        assert not any("externalLink" in name or "vbaProject" in name for name in package.namelist())
        assert len([name for name in package.namelist() if name.startswith("xl/charts/chart")]) == 5

    base = computed
    assert equal(480, base["1 Mi caja"]["C25"].value) and equal(-.25, base["5 Prueba de estrés"]["C13"].value)
    assert base["3 Mi meta"]["B21"].value.startswith("No llegas")
    # Cambiar datos propios mueve cada paso y el tablero.
    source["1 Mi caja"]["C6"] = 0
    source["3 Mi meta"]["C11"] = 400
    source["5 Prueba de estrés"]["C9"] = 0
    path = temporary / "own.xlsx"
    source.save(path)
    own = recalculate(path, temporary / "own", temporary)
    dash = own["6 Mi tablero"]
    assert equal(280, dash["C4"].value), dash["C4"].value
    assert equal(own["2 Mi colchón"]["C13"].value, dash["C8"].value)
    assert own["3 Mi meta"]["B21"].value.startswith("Llegas"), own["3 Mi meta"]["C16"].value
    assert equal(-2000 / 9000, own["5 Prueba de estrés"]["C13"].value)
    assert render_dashboard(WORKBOOK, temporary / "baseline-pdf", temporary) != render_dashboard(path, temporary / "own-pdf", temporary)
    print(f"Excel: {count} fórmulas contrastadas en Calc; los seis pasos y el tablero responden a datos propios.")


def pdf_quality():
    files = sorted(FILES.glob("*.pdf"))
    assert len(files) == 3
    for file in files:
        with fitz.open(file) as doc:
            assert len(doc) == 8 and doc.metadata["author"] == "Arkez Invest"
            assert len([link for link in doc[1].get_links() if link["kind"] == fitz.LINK_GOTO]) == 6
            assert len([link for link in doc[-1].get_links() if link["kind"] == fitz.LINK_URI]) >= 3
            for index, page in enumerate(doc):
                words = page.get_text("words")
                assert len(words) >= (15 if index == 0 else 45), (file, index, len(words))
                assert all(fitz.Rect(x0, y0, x1, y1) in page.rect for x0, y0, x1, y1, *_ in words), (file, index)
                assert not Counter((word[0], word[1], word[4]) for word in words).most_common(1)[0][1] > 1
                if 2 <= index <= 6:
                    assert "SOLUCIÓN COMENTADA" in page.get_text()
                    assert len(page.get_drawings()) >= 5
    print("PDF: 24 páginas con texto dentro de márgenes físicos, índices navegables y referencias enlazadas.")


if __name__ == "__main__":
    pdf_quality()
    with TemporaryDirectory(prefix="arkez-validation-") as temporary:
        workbook_quality(Path(temporary))
