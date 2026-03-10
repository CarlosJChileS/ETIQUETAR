import os
import tempfile

from flask import Blueprint, current_app, jsonify, render_template, request
from werkzeug.utils import secure_filename

from ..errors import ValidationError
from ..services.barcode_service import generate_barcode_base64, generate_batch
from ..services.excel_service import parse_excel_file
from ..validators import (
    parse_bool,
    parse_float_in_range,
    validate_barcode_text,
    validate_excel_extension,
    validate_header_row,
    validate_sheet_name,
)

api_bp = Blueprint("api", __name__)


@api_bp.get("/")
def index():
    current_app.logger.info("Renderizando página principal")
    return render_template("index.html")


@api_bp.post("/upload")
def upload():
    if "file" not in request.files:
        raise ValidationError("No se recibió archivo")

    uploaded_file = request.files["file"]
    if uploaded_file.filename == "":
        raise ValidationError("Nombre de archivo vacío")

    extension = validate_excel_extension(uploaded_file.filename)
    header_row = validate_header_row(request.form.get("header_row"))
    sheet_name = validate_sheet_name(request.form.get("sheet_name"))

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_folder, exist_ok=True)
    content_length = request.content_length or 0
    max_content_length = current_app.config.get("MAX_CONTENT_LENGTH")
    if max_content_length and content_length > max_content_length:
        raise ValidationError("El archivo es demasiado grande")

    current_app.logger.info(
        "Procesando upload: filename=%s, header_row=%s, size=%s bytes",
        uploaded_file.filename,
        header_row,
        content_length,
    )

    temp_path = _save_temp_file(uploaded_file, upload_folder, extension)
    try:
        current_app.logger.info("Leyendo archivo Excel: %s", temp_path)
        headers, rows, sheet_names, selected_sheet = parse_excel_file(
            temp_path,
            header_row=header_row,
            sheet_name=sheet_name,
        )
        
        if not headers and not rows:
            raise ValidationError("El archivo Excel está vacío o no contiene datos válidos")

        max_rows = current_app.config.get("MAX_EXCEL_ROWS", 20000)
        max_columns = current_app.config.get("MAX_EXCEL_COLUMNS", 300)
        if len(rows) > max_rows:
            raise ValidationError(
                f"El archivo excede el máximo de {max_rows} filas procesables"
            )
        if len(headers) > max_columns:
            raise ValidationError(
                f"El archivo excede el máximo de {max_columns} columnas procesables"
            )
            
        current_app.logger.info(
            "Upload completado: columnas=%s, filas=%s",
            len(headers),
            len(rows),
        )
    except ValueError as e:
        raise ValidationError(str(e))
    except ValidationError:
        raise
    except Exception as e:
        current_app.logger.error("Error al leer Excel: %s", str(e), exc_info=True)
        raise ValidationError(f"Error al procesar el archivo: {str(e)[:100]}")
    finally:
        _safe_remove(temp_path)

    return jsonify(
        {
            "headers": headers,
            "rows": rows,
            "sheets": sheet_names,
            "selected_sheet": selected_sheet,
        }
    )


@api_bp.post("/barcode")
def barcode_single():
    payload = request.get_json(silent=True)
    if payload is None:
        payload = {}
    if not isinstance(payload, dict):
        raise ValidationError("Formato JSON inválido")

    max_text_len = current_app.config.get("MAX_BARCODE_TEXT_LENGTH", 120)
    text = validate_barcode_text(payload.get("text", ""), max_length=max_text_len)

    barcode_image = generate_barcode_base64(
        text,
        bar_width=parse_float_in_range(
            payload.get("bar_width"),
            1.0,
            min_value=0.2,
            max_value=3.0,
            field_name="Grosor",
        ),
        bar_height=parse_float_in_range(
            payload.get("bar_height"),
            20.0,
            min_value=5.0,
            max_value=80.0,
            field_name="Alto de barras",
        ),
        show_text=parse_bool(payload.get("show_text"), True),
        barcode_type=str(payload.get("barcode_type", "code128")),
    )
    current_app.logger.info("Barcode generado: text_len=%s", len(text))

    return jsonify({"image": barcode_image})


@api_bp.post("/barcode_batch")
def barcode_batch():
    payload = request.get_json(silent=True)
    if payload is None:
        payload = {}
    if not isinstance(payload, dict):
        raise ValidationError("Formato JSON inválido")

    items = payload.get("items", [])
    if not isinstance(items, list):
        raise ValidationError("El campo items debe ser una lista")

    max_batch = current_app.config.get("MAX_BARCODE_BATCH", 5000)
    if len(items) > max_batch:
        raise ValidationError(f"Máximo {max_batch} códigos por lote")

    max_text_len = current_app.config.get("MAX_BARCODE_TEXT_LENGTH", 120)
    normalized_items: list[str] = []
    total_chars = 0
    for item in items:
        text = str(item or "").strip()
        if not text:
            continue
        if len(text) > max_text_len:
            raise ValidationError(
                f"Cada código debe tener máximo {max_text_len} caracteres"
            )
        total_chars += len(text)
        normalized_items.append(text)

    max_total_chars = current_app.config.get("MAX_BARCODE_TOTAL_CHARS", 120000)
    if total_chars > max_total_chars:
        raise ValidationError(
            "El lote de códigos es demasiado grande para procesarse de forma segura"
        )

    images = generate_batch(
        normalized_items,
        bar_width=parse_float_in_range(
            payload.get("bar_width"),
            1.0,
            min_value=0.2,
            max_value=3.0,
            field_name="Grosor",
        ),
        bar_height=parse_float_in_range(
            payload.get("bar_height"),
            20.0,
            min_value=5.0,
            max_value=80.0,
            field_name="Alto de barras",
        ),
        show_text=parse_bool(payload.get("show_text"), True),
        barcode_type=str(payload.get("barcode_type", "code128")),
    )
    current_app.logger.info(
        "Barcode batch: recibidos=%s, generados=%s",
        len(items),
        len(images),
    )

    return jsonify({"images": images})


def _save_temp_file(uploaded_file, upload_folder: str, extension: str) -> str:
    safe_name = secure_filename(uploaded_file.filename or "uploaded")
    prefix = os.path.splitext(safe_name)[0] or "uploaded"

    fd, temp_path = tempfile.mkstemp(
        suffix=extension,
        prefix=f"{prefix}_",
        dir=upload_folder,
    )
    os.close(fd)
    uploaded_file.save(temp_path)
    return temp_path


def _safe_remove(path: str) -> None:
    try:
        os.remove(path)
    except OSError:
        return
