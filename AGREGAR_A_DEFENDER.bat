@echo off
echo ========================================
echo   DESBLOQUEAR EN WINDOWS DEFENDER
echo ========================================
echo.
echo Windows Defender puede bloquear este programa como
echo falso positivo. Este script lo agregara a las
echo exclusiones de Defender.
echo.
echo IMPORTANTE: Debes ejecutar como ADMINISTRADOR
echo (Click derecho -^> Ejecutar como administrador)
echo.
pause

echo.
echo Agregando exclusion para: %~dp0
powershell -Command "Add-MpPreference -ExclusionPath '%~dp0'" 2>nul

if %errorlevel% equ 0 (
    echo.
    echo ========================================
    echo   EXCLUSION AGREGADA EXITOSAMENTE
    echo ========================================
    echo.
    echo Ya puedes ejecutar EtiquetarApp.exe sin problemas.
    echo.
) else (
    echo.
    echo ========================================
    echo   ERROR O NO TIENES PERMISOS
    echo ========================================
    echo.
    echo Intenta:
    echo 1. Ejecutar este archivo como ADMINISTRADOR
    echo 2. O agregar manualmente:
    echo    - Abre Windows Security
    echo    - Proteccion contra virus y amenazas
    echo    - Administrar configuracion
    echo    - Exclusiones -^> Agregar carpeta
    echo    - Selecciona: %~dp0
    echo.
)

pause
