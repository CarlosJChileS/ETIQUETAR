import os
import sys


def get_base_dir():
    """Obtener el directorio base para templates y static."""
    if getattr(sys, 'frozen', False):
        # Si está ejecutándose como ejecutable de PyInstaller
        # sys._MEIPASS es el directorio temporal donde PyInstaller extrae los archivos
        return sys._MEIPASS
    else:
        # Si está ejecutándose en desarrollo normal
        return os.path.dirname(os.path.dirname(__file__))


def get_app_dir():
    """Obtener el directorio donde está el ejecutable (para uploads, logs, etc.)."""
    if getattr(sys, 'frozen', False):
        # Si es ejecutable, usar el directorio donde está el .exe
        return os.path.dirname(sys.executable)
    else:
        # En desarrollo, usar el directorio raíz del proyecto
        return os.path.dirname(os.path.dirname(__file__))


class AppConfig:
    BASE_DIR = get_base_dir()  # Para templates y static
    APP_DIR = get_app_dir()     # Para uploads y logs
    UPLOAD_FOLDER = os.path.join(APP_DIR, "uploads")
    ALLOWED_EXCEL_EXTENSIONS = {".xlsx", ".xlsm", ".xls"}
    MAX_CONTENT_LENGTH = 50 * 1024 * 1024  # 50 MB límite de subida
    MAX_BARCODE_BATCH = 5000  # Máximo de items en un lote de códigos de barras
    MAX_BARCODE_TEXT_LENGTH = 120  # Longitud máxima por código individual
    MAX_BARCODE_TOTAL_CHARS = 120000  # Límite total de caracteres por lote
    MAX_EXCEL_ROWS = 20000  # Límite para proteger memoria/UI
    MAX_EXCEL_COLUMNS = 300  # Límite de columnas procesadas
