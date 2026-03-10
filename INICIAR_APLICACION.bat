@echo off
cd /d "%~dp0"
echo ========================================
echo   INICIANDO ETIQUETAR APP
echo ========================================
echo.
echo La aplicacion se abrira en tu navegador...
echo.
echo IMPORTANTE: NO CIERRES ESTA VENTANA
echo mientras uses la aplicacion.
echo.
echo Para cerrar la aplicacion, presiona Ctrl+C aqui
echo o simplemente cierra esta ventana.
echo.
echo ========================================
echo.

EtiquetarApp.exe

if %errorlevel% neq 0 (
    echo.
    echo ========================================
    echo   ERROR AL INICIAR
    echo ========================================
    echo.
    echo Si Windows Defender bloqueo el programa:
    echo 1. Ejecuta AGREGAR_A_DEFENDER.bat como administrador
    echo 2. O permite manualmente en Windows Security
    echo.
    pause
)
