import os
import math
from typing import Optional

from flask import current_app

from .errors import ValidationError


def validate_header_row(raw_header_row: Optional[str]) -> int:
    try:
        header_row = int(raw_header_row) if raw_header_row is not None else 1
    except (TypeError, ValueError):
        raise ValidationError("La fila de encabezado debe ser un número válido")

    if header_row < 1:
        raise ValidationError("La fila de encabezado debe ser mayor o igual a 1")

    return header_row


def validate_excel_extension(filename: str) -> str:
    extension = os.path.splitext(filename or "")[1].lower()
    allowed = current_app.config["ALLOWED_EXCEL_EXTENSIONS"]

    if extension not in allowed:
        raise ValidationError("Solo se aceptan archivos .xlsx / .xls")

    return extension


def validate_sheet_name(raw_sheet_name: Optional[str]) -> Optional[str]:
    if raw_sheet_name is None:
        return None

    sheet_name = str(raw_sheet_name).strip()
    if not sheet_name:
        return None

    if len(sheet_name) > 255:
        raise ValidationError("El nombre de la hoja es demasiado largo")

    return sheet_name


def parse_bool(value, default: bool = True) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        lowered = value.strip().lower()
        if lowered in {"true", "1", "yes", "si", "sí"}:
            return True
        if lowered in {"false", "0", "no"}:
            return False
    return bool(value)


def parse_float(value, default: float) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def parse_float_in_range(
    value,
    default: float,
    *,
    min_value: float,
    max_value: float,
    field_name: str,
) -> float:
    parsed = parse_float(value, default)
    if not math.isfinite(parsed):
        raise ValidationError(f"{field_name} debe ser un número válido")
    if parsed < min_value or parsed > max_value:
        raise ValidationError(
            f"{field_name} debe estar entre {min_value} y {max_value}"
        )
    return parsed


def validate_barcode_text(text: str, *, max_length: int) -> str:
    normalized = str(text or "").strip()
    if not normalized:
        raise ValidationError("Texto vacío")
    if len(normalized) > max_length:
        raise ValidationError(
            f"El texto del código no puede superar {max_length} caracteres"
        )
    if any(ord(char) < 32 for char in normalized):
        raise ValidationError("El texto del código contiene caracteres no válidos")
    return normalized
