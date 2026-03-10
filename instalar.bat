@echo off
echo =====================================================
echo  Instalando dependencias del Impresor de Etiquetas
echo =====================================================

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python no esta instalado o no esta en PATH.
    echo Descargalo desde https://www.python.org/downloads/
    pause
    exit /b 1
)

REM Create virtual environment if it doesn't exist
if not exist ".venv" (
    echo Creando entorno virtual...
    python -m venv .venv
)

REM Activate and install
echo Instalando paquetes...
call .venv\Scripts\activate.bat
pip install --upgrade pip
pip install -r requirements.txt

echo.
echo =====================================================
echo  Instalacion completada. Ejecuta iniciar.bat
echo =====================================================
pause
