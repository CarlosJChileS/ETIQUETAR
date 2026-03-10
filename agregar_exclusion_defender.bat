@echo off
echo ========================================
echo   AGREGAR EXCLUSION A WINDOWS DEFENDER
echo ========================================
echo.
echo Este script agregara esta aplicacion a las exclusiones
echo de Windows Defender para evitar falsos positivos.
echo.
echo IMPORTANTE: Debes ejecutar como ADMINISTRADOR
echo.
pause

echo.
echo Agregando exclusion...
powershell -Command "Add-MpPreference -ExclusionPath '%~dp0EtiquetarApp'" 2>nul

if %errorlevel% equ 0 (
    echo.
    echo ========================================
    echo   EXCLUSION AGREGADA EXITOSAMENTE
    echo ========================================
    echo.
    echo La carpeta EtiquetarApp ya no sera bloqueada
    echo por Windows Defender.
    echo.
) else (
    echo.
    echo ========================================
    echo   ERROR
    echo ========================================
    echo.
    echo No se pudo agregar la exclusion.
    echo.
    echo Posibles razones:
    echo - No ejecutaste como administrador
    echo - Windows Defender esta desactivado
    echo - Otra politica de seguridad lo impide
    echo.
    echo Puedes agregar la exclusion manualmente:
    echo 1. Abre Windows Security
    echo 2. Ve a Proteccion contra virus y amenazas
    echo 3. Administrar configuracion
    echo 4. Exclusiones - Agregar carpeta
    echo 5. Selecciona la carpeta EtiquetarApp
    echo.
)

pause
