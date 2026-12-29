#!/usr/bin/env python3
"""Converte a planilha do clã no payload gzip usado pelo dashboard."""
from __future__ import annotations

import base64
import gzip
import json
import math
import re
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK = ROOT / "Clash Tunado.xlsx"
DATA_JS = ROOT / "src" / "data.js"

SCORE_KEYS = [
    "Guerra 1 - Seg", "Guerra 1 - Qua",
    "Guerra 2 - Seg", "Guerra 2 - Qua",
    "Guerra 3 - Seg", "Guerra 3 - Qua",
    "Guerra 4 - Seg", "Guerra 4 - Qua",
    "Punição",
    "Raid 1", "Raid 2", "Raid 3", "Raid 4",
    "Jogos de clã", "Evento especial",
]
SYSTEM_SHEETS = {
    "LEIA-ME", "PAINEL", "CADASTRO", "RANKING",
    "RANKING_ANTIGO", "MODELO",
}


def clean(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        number = float(value)
        if not math.isfinite(number):
            return None
        return int(number) if number.is_integer() else number
    return str(value).strip()


def number(value: Any, default: float = 0) -> float:
    if value is None or value == "":
        return default
    if isinstance(value, str):
        value = value.strip().replace(",", ".").replace("%", "")
    try:
        result = float(value)
        return result if math.isfinite(result) else default
    except (TypeError, ValueError):
        return default


def main() -> None:
    if not WORKBOOK.exists():
        raise SystemExit(f"Planilha não encontrada: {WORKBOOK}")
    if not DATA_JS.exists():
        raise SystemExit(f"Arquivo não encontrado: {DATA_JS}")

    # data_only=True usa os resultados armazenados das fórmulas do Excel.
    wb = load_workbook(WORKBOOK, data_only=True, read_only=False)
    months: list[str] = []
    rows: list[dict[str, Any]] = []
    weights: dict[str, dict[str, Any]] = {}

    for ws in wb.worksheets:
        month = ws.title.strip()
        if month.upper() in SYSTEM_SHEETS:
            continue

        headers = [clean(ws.cell(4, col).value) for col in range(1, 22)]
        if headers[:3] != ["ID", "Nome", "Nick"]:
            continue

        months.append(month)
        month_weights = [number(ws.cell(1, col).value) for col in range(5, 20)]
        month_max = number(ws.cell(1, 21).value)
        weights[month] = {"values": month_weights, "max": month_max}

        for row_idx in range(5, ws.max_row + 1):
            values = [ws.cell(row_idx, col).value for col in range(1, 22)]
            # Ignora linhas realmente vazias, mas mantém registros sem Nick.
            if not any(value not in (None, "") for value in values[:3] + values[4:]):
                continue

            record: dict[str, Any] = {
                "ID": clean(values[0]),
                "Nome": clean(values[1]),
                "Nick": clean(values[2]),
                "Mes": month,
            }
            for offset, key in enumerate(SCORE_KEYS, start=4):
                record[key] = clean(values[offset])

            points = clean(values[19])
            if points is None:
                points = sum(
                    number(record.get(key)) * month_weights[index]
                    for index, key in enumerate(SCORE_KEYS)
                )
            adherence = clean(values[20])
            if adherence is None and month_max > 0:
                adherence = number(points) / month_max
            record["Pontos"] = points
            record["Aderência"] = adherence
            rows.append(record)

    wb.close()
    if not months or not rows:
        raise SystemExit("Nenhum mês ou registro válido foi encontrado na planilha.")

    payload = {
        "months": months,
        "rows": rows,
        "weights": weights,
    }
    raw = json.dumps(
        payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False
    ).encode("utf-8")
    encoded = base64.b64encode(gzip.compress(raw, mtime=0)).decode("ascii")

    source = DATA_JS.read_text(encoding="utf-8")
    pattern = r'(export\s+const\s+EMBEDDED_DATA_B64\s*=\s*)"(?:[^"\\]|\\.)*"(\s*;)'
    updated, count = re.subn(
        pattern, lambda match: match.group(1) + '"' + encoded + '"' + match.group(2),
        source, count=1,
    )
    if count != 1:
        raise SystemExit("Não foi possível localizar EMBEDDED_DATA_B64 em src/data.js.")

    DATA_JS.write_text(updated, encoding="utf-8")
    print(
        f"Payload atualizado: {len(months)} meses, {len(rows)} registros, "
        f"{len(encoded)} caracteres gzip/base64."
    )


if __name__ == "__main__":
    main()
