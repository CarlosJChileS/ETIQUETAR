@echo off
cls
echo ========================================
echo   CONSTRUCCION DEL EJECUTABLE
echo ========================================
echo.

echo [1/3] Instalando PyInstaller si es necesario...
.venv\Scripts\pip.exe install -q pyinstaller
echo.

echo [2/3] Limpiando builds anteriores...
if exist build rmdir /s /q build
if exist dist rmdir /s /q dist
if exist build_pkg rmdir /s /q build_pkg
if exist dist_pkg rmdir /s /q dist_pkg
echo.

echo [3/3] Construyendo el ejecutable...
.venv\Scripts\pyinstaller.exe app.spec
echo.

if exist dist\EtiquetarApp (
    echo [4/4] Copiando archivos de ayuda...
    copy /Y AGREGAR_A_DEFENDER.bat dist\EtiquetarApp\ >nul 2>&1
    copy /Y INICIAR_APLICACION.bat dist\EtiquetarApp\ >nul 2>&1
    copy /Y LEEME.txt dist\EtiquetarApp\ >nul 2>&1
    copy /Y SOBRE_FALSOS_POSITIVOS.txt dist\EtiquetarApp\ >nul 2>&1
    echo.
    
    echo ========================================
    echo   CONSTRUCCION COMPLETADA!
    echo ========================================
    echo.
    echo El ejecutable esta en: dist\EtiquetarApp\
    echo.
    echo ARCHIVOS INCLUIDOS:
    echo   - EtiquetarApp.exe (el programa)
    echo   - INICIAR_APLICACION.bat (USAR ESTE para iniciar)
    echo   - AGREGAR_A_DEFENDER.bat (desbloquear Windows Defender)
    echo   - LEEME.txt (instrucciones completas)
    echo.
    echo Para distribuir: Copia toda la carpeta dist\EtiquetarApp\
    echo.
    echo IMPORTANTE:
    echo   Si Windows Defender bloquea el programa, ejecutar como admin:
    echo   AGREGAR_A_DEFENDER.bat
    echo.
) else (
    echo ========================================
    echo   CONSTRUCCION COMPLETADA!
    echo ========================================
    echo.
    echo El ejecutable esta en: dist\EtiquetarApp\
    echo.
    echo Para distribuir la aplicacion, copia toda la carpeta:
    echo   dist\EtiquetarApp\
    echo.
    echo En esa carpeta encontraras:
    echo   - EtiquetarApp.exe (el programa)
    echo   - Todos los archivos necesarios
    echo.
    echo El usuario solo necesita:
    echo   1. Copiar la carpeta completa a su computadora
    echo   2. Ejecutar EtiquetarApp.exe
    echo.
) else (
    echo ========================================
    echo   ERROR EN LA CONSTRUCCION
    echo ========================================
    echo Revisa los mensajes de error arriba.
    echo.
)

pause
