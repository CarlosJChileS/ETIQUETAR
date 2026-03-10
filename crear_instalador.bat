@echo off
echo ========================================
echo   CREAR INSTALADOR PROFESIONAL
echo ========================================
echo.

echo Verificando requisitos...
echo.

REM Verificar que existe el ejecutable
if not exist "dist_pkg\EtiquetarApp\EtiquetarApp.exe" (
    echo ERROR: No se encuentra el ejecutable.
    echo.
    echo Primero debes compilar la aplicacion ejecutando:
    echo   construir_ejecutable.bat
    echo.
    pause
    exit /b 1
)

REM Verificar si Inno Setup esta instalado
set "INNO_PATH=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
if not exist "%INNO_PATH%" set "INNO_PATH=C:\Program Files\Inno Setup 6\ISCC.exe"

if exist "%INNO_PATH%" (
    echo [OK] Inno Setup encontrado
    echo.
    echo Creando instalador...
    echo.
    "%INNO_PATH%" instalador.iss
    echo.
    
    if exist "instalador_output\EtiquetarApp_Instalador.exe" (
        echo ========================================
        echo   INSTALADOR CREADO EXITOSAMENTE!
        echo ========================================
        echo.
        echo El instalador esta en:
        echo   instalador_output\EtiquetarApp_Instalador.exe
        echo.
        echo Este instalador:
        echo   - Instala la aplicacion automaticamente
        echo   - Crea iconos en escritorio y menu inicio
        echo   - Agrega exclusion a Windows Defender
        echo   - Se ve profesional para tus clientes
        echo.
        echo Distribuye este archivo .exe a tus clientes.
        echo Ellos solo hacen doble click y siguiente, siguiente, siguiente.
        echo.
    ) else (
        echo ERROR: No se pudo crear el instalador.
        echo Revisa los mensajes de error arriba.
        echo.
    )
) else (
    echo ========================================
    echo   INNO SETUP NO ESTA INSTALADO
    echo ========================================
    echo.
    echo Para crear un instalador profesional necesitas Inno Setup.
    echo.
    echo DESCARGA E INSTALA:
    echo   https://jrsoftware.org/isdl.php
    echo.
    echo 1. Descarga "Inno Setup 6" (gratis)
    echo 2. Instalalo (siguiente, siguiente, siguiente)
    echo 3. Vuelve a ejecutar este archivo
    echo.
    echo ALTERNATIVA RAPIDA:
    echo   Puedes comprimir la carpeta dist\EtiquetarApp en un ZIP
    echo   y distribuir el ZIP con instrucciones de que ejecuten
    echo   AGREGAR_A_DEFENDER.bat primero.
    echo.
    pause
    start https://jrsoftware.org/isdl.php
)

pause
