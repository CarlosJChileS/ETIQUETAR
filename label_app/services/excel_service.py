import os

from openpyxl import load_workbook

from ..errors import UnsupportedFormatError


def parse_excel_file(
    filepath: str,
    header_row: int = 1,
    sheet_name: str | None = None,
) -> tuple[list[str], list[dict[str, str]], list[str], str | None]:
    extension = os.path.splitext(filepath)[1].lower()
    raw_rows, sheet_names, selected_sheet = _read_raw_rows(
        filepath,
        extension,
        sheet_name=sheet_name,
    )

    if not raw_rows:
        return [], [], sheet_names, selected_sheet

    header_index = max(1, min(header_row, len(raw_rows))) - 1
    headers = _build_headers(raw_rows[header_index])
    rows = _build_data_rows(raw_rows[header_index + 1 :], headers)

    return headers, rows, sheet_names, selected_sheet


def _read_raw_rows(
    filepath: str,
    extension: str,
    sheet_name: str | None = None,
) -> tuple[list[list], list[str], str | None]:
    if extension in (".xlsx", ".xlsm"):
        return _read_openpyxl(filepath, sheet_name=sheet_name)
    if extension == ".xls":
        return _read_xlrd(filepath, sheet_name=sheet_name)
    raise UnsupportedFormatError(f"Formato no soportado: {extension}")


def _read_openpyxl(filepath: str, sheet_name: str | None = None) -> tuple[list[list], list[str], str | None]:
    workbook = None
    try:
        workbook = load_workbook(filepath, read_only=True, data_only=True)
        if not workbook or not workbook.active:
            raise UnsupportedFormatError("Libro de trabajo vacío o no accesible")

        sheet_names = list(workbook.sheetnames)
        if not sheet_names:
            raise UnsupportedFormatError("Libro de trabajo vacío (sin hojas)")

        if sheet_name:
            if sheet_name not in sheet_names:
                raise ValueError(f"La hoja '{sheet_name}' no existe en el archivo")
            sheet = workbook[sheet_name]
            selected_sheet = sheet_name
        else:
            sheet = workbook.active
            selected_sheet = sheet.title if sheet else None

        return [list(row) for row in sheet.iter_rows(values_only=True)], sheet_names, selected_sheet
    except ValueError:
        raise
    except UnsupportedFormatError:
        raise
    except Exception as e:
        msg = str(e).lower()
        if "not a valid" in msg or "signature" in msg:
            raise UnsupportedFormatError(f"Archivo Excel corrompido o inválido: {str(e)[:80]}")
        raise UnsupportedFormatError(f"Error al leer Excel: {str(e)[:80]}")
    finally:
        if workbook:
            try:
                workbook.close()
            except Exception:
                pass


def _read_xlrd(filepath: str, sheet_name: str | None = None) -> tuple[list[list], list[str], str | None]:
    import xlrd

    try:
        workbook = xlrd.open_workbook(filepath)
        if workbook.nsheets == 0:
            raise UnsupportedFormatError("Libro de trabajo vacío (sin hojas)")

        sheet_names = workbook.sheet_names()
        if sheet_name:
            if sheet_name not in sheet_names:
                raise ValueError(f"La hoja '{sheet_name}' no existe en el archivo")
            sheet = workbook.sheet_by_name(sheet_name)
            selected_sheet = sheet_name
        else:
            sheet = workbook.sheet_by_index(0)
            selected_sheet = sheet_names[0] if sheet_names else None

        return [sheet.row_values(index) for index in range(sheet.nrows)], sheet_names, selected_sheet
    except ValueError:
        raise
    except UnsupportedFormatError:
        raise
    except Exception as e:
        msg = str(e).lower()
        if "not an excel" in msg or "signature" in msg:
            raise UnsupportedFormatError(f"Archivo XLS corrompido o inválido: {str(e)[:80]}")
        raise UnsupportedFormatError(f"Error al leer XLS: {str(e)[:80]}")


def _build_headers(header_row_values: list) -> list[str]:
    headers: list[str] = []
    for index, value in enumerate(header_row_values):
        cell_value = str(value).strip() if value is not None else ""
        headers.append(cell_value if cell_value else f"Col{index + 1}")
    return headers


def _build_data_rows(raw_rows: list[list], headers: list[str]) -> list[dict[str, str]]:
    parsed_rows: list[dict[str, str]] = []

    for row in raw_rows:
        if _is_empty_row(row):
            continue

        padded_row = list(row) + [None] * (len(headers) - len(row))
        parsed_rows.append(
            {
                header: str(padded_row[idx]) if padded_row[idx] is not None else ""
                for idx, header in enumerate(headers)
            }
        )

    return parsed_rows


def _is_empty_row(row: list) -> bool:
    return all(cell is None or str(cell).strip() == "" for cell in row)
