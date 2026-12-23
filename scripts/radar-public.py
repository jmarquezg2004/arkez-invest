"""Versión gratuita del Radar: foto al cierre del mes anterior y solo lo necesario para ver 1 año.

La historia completa y la semana más reciente quedan en deployment/radar/radar-full.json, que solo
entrega el servidor a quien tiene Básico o Plus (/api/radar/datos). Se regenera junto con los datos.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FULL = ROOT / "deployment/radar/radar-full.json"
PUBLIC = ROOT / "app/prototipos/arkez-integrado/radar-data.json"
# 52 semanas visibles + 45 de arranque para la rotación (fuerza relativa de 26 semanas, suavizado e impulso).
KEEP = 52 + 45


def build_public(full: dict) -> dict:
    month_start = full["asOf"][:8] + "01"
    cut = max(i for i, week in enumerate(full["weeks"]) if week < month_start)
    start = max(0, cut + 1 - KEEP)
    trim = lambda series: {key: values[start:cut + 1] for key, values in series.items()}
    return {"source": full["source"], "asOf": full["weeks"][cut], "tier": "free", "weeks": full["weeks"][start:cut + 1],
            "prices": trim(full["prices"]), "levels": trim(full["levels"])}


if __name__ == "__main__":
    data = build_public(json.loads(FULL.read_text()))
    PUBLIC.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"Radar gratuito: {len(data['weeks'])} semanas hasta {data['asOf']}")
