@echo off
cd /d "%~dp0"

echo =====================================================
echo  Iniciando Impresor de Etiquetas Termicas
echo =====================================================

set "VENV_DIR=.venv"
set "VENV_PY=%VENV_DIR%\Scripts\python.exe"

REM Crea el entorno virtual si no existe
if not exist "%VENV_PY%" (
    echo Creando entorno virtual en %VENV_DIR%...
    py -3 -m venv "%VENV_DIR%" >nul 2>&1
    if errorlevel 1 (
        python -m venv "%VENV_DIR%" >nul 2>&1
    )
    if errorlevel 1 (
        echo ERROR: No se pudo crear el entorno virtual.
        echo Instala Python y vuelve a intentar.
        pause
        exit /b 1
    )
)

REM Instala dependencias la primera vez
if not exist "%VENV_DIR%\.deps_installed" (
    echo Instalando dependencias...
    "%VENV_PY%" -m pip install --upgrade pip
    "%VENV_PY%" -m pip install -r requirements.txt
    if errorlevel 1 (
        echo ERROR: Fallo la instalacion de dependencias.
        pause
        exit /b 1
    )
    echo ok>"%VENV_DIR%\.deps_installed"
)

REM Start Flask
"%VENV_PY%" app.py

pause
