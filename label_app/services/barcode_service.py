import base64
import io

import barcode
from barcode.writer import ImageWriter
from PIL import Image


def generate_barcode_base64(
    text: str,
    bar_width: float = 1.0,
    bar_height: float = 20.0,
    show_text: bool = True,
    barcode_type: str = "code128",
) -> str:
    normalized_text = str(text).strip()
    if not normalized_text:
        return ""

    # Validate and get barcode class
    valid_types = ["code128", "ean13", "ean8", "upca", "ean", "code39"]
    barcode_type_lower = barcode_type.lower()
    if barcode_type_lower not in valid_types:
        barcode_type_lower = "code128"
    
    try:
        barcode_class = barcode.get_barcode_class(barcode_type_lower)
    except Exception:
        barcode_class = barcode.get_barcode_class("code128")
    
    options = _build_barcode_options(normalized_text, bar_width, bar_height, show_text)

    input_buffer = io.BytesIO()
    try:
        barcode_image = barcode_class(normalized_text, writer=ImageWriter())
        barcode_image.write(input_buffer, options)
    except Exception:
        # Fallback to code128 if the type doesn't work with this data
        barcode_class = barcode.get_barcode_class("code128")
        barcode_image = barcode_class(normalized_text, writer=ImageWriter())
        barcode_image.write(input_buffer, options)
    
    input_buffer.seek(0)

    with Image.open(input_buffer) as image:
        output_buffer = io.BytesIO()
        image.save(output_buffer, format="PNG")
        output_buffer.seek(0)
        return base64.b64encode(output_buffer.read()).decode("utf-8")


def generate_batch(
    items: list,
    bar_width: float = 1.0,
    bar_height: float = 20.0,
    show_text: bool = True,
    barcode_type: str = "code128",
    chunk_size: int = 500,
) -> dict[str, str]:
    """Generate barcode images for all items, processing in chunks for stability."""
    images: dict[str, str] = {}

    # Keep first-seen order and avoid regenerating duplicates.
    unique_items: list[str] = []
    seen: set[str] = set()
    for item in items:
        normalized_text = str(item).strip()
        if not normalized_text or normalized_text in seen:
            continue
        seen.add(normalized_text)
        unique_items.append(normalized_text)

    effective_chunk_size = max(1, int(chunk_size or 1))

    for i in range(0, len(unique_items), effective_chunk_size):
        chunk = unique_items[i : i + effective_chunk_size]
        for normalized_text in chunk:
            try:
                images[normalized_text] = generate_barcode_base64(
                    normalized_text,
                    bar_width=bar_width,
                    bar_height=bar_height,
                    show_text=show_text,
                    barcode_type=barcode_type,
                )
            except Exception:
                images[normalized_text] = ""

    return images


def _build_barcode_options(text: str, bar_width: float, bar_height: float, show_text: bool) -> dict:
    modules_count = 11 * len(text) + 35
    target_pixels = 500.0
    auto_width = round(target_pixels / modules_count, 3)
    effective_width = min(bar_width, auto_width) if auto_width < bar_width else bar_width

    return {
        "module_width": effective_width,
        "module_height": bar_height,
        "quiet_zone": 2.0,
        "font_size": 8 if show_text else 0,
        "text_distance": 3.0 if show_text else 0.0,
        "background": "white",
        "foreground": "black",
        "write_text": show_text,
    }
