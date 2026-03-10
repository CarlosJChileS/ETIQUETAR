# EtiquetarApp

Aplicacion web local para generar e imprimir etiquetas termicas desde archivos Excel, con generacion de codigos de barras y validaciones de seguridad.

## Tabla de contenido

- [Descripcion](#descripcion)
- [Caracteristicas](#caracteristicas)
- [Tecnologias](#tecnologias)
- [Requisitos](#requisitos)
- [Inicio rapido](#inicio-rapido)
- [Uso de desarrollo](#uso-de-desarrollo)
- [Construccion de ejecutable](#construccion-de-ejecutable)
- [Estructura del proyecto](#estructura-del-proyecto)
- [API principal](#api-principal)
- [Seguridad y limites](#seguridad-y-limites)
- [Antivirus y falsos positivos](#antivirus-y-falsos-positivos)
- [Licencia](#licencia)

## Descripcion

Esta aplicacion corre en `localhost:5000` y esta pensada para uso local.

Flujo principal:

1. Subes un archivo Excel (`.xlsx`, `.xlsm`, `.xls`).
2. Seleccionas y preparas datos para etiqueta.
3. Generas codigos de barras.
4. Imprimes etiquetas con vista previa.

## Caracteristicas

- Lectura de Excel con soporte de hoja y fila de encabezados configurable.
- Generacion de codigo de barras individual y por lote.
- Validaciones de entrada y manejo consistente de errores.
- Cabeceras de seguridad HTTP y compresion de respuestas.
- Modo desarrollo con Python y opcion de distribuir como ejecutable Windows.

## Tecnologias

- Python
- Flask
- OpenPyXL
- xlrd
- python-barcode + Pillow
- PyInstaller

## Requisitos

- Windows 10/11
- Python 3.9 o superior (para modo desarrollo)
- Navegador moderno (Edge, Chrome o Firefox)

## Inicio rapido

### Opcion 1: Ejecutable

1. Abre la carpeta `dist/EtiquetarApp/`.
2. Ejecuta `INICIAR_APLICACION.bat`.
3. Se abrira el navegador en `http://localhost:5000`.

### Opcion 2: Scripts de Python

```bat
instalar.bat
iniciar.bat
```

## Uso de desarrollo

Si prefieres correrlo manualmente:

```bat
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

La app quedara disponible en `http://localhost:5000`.

## Construccion de ejecutable

```bat
construir_ejecutable.bat
```

El resultado se genera en `dist/EtiquetarApp/`.

## Estructura del proyecto

```text
label_app/
  api/routes.py            # Endpoints Flask
  services/excel_service.py
  services/barcode_service.py
  validators.py
  middleware.py
  errors.py
  config.py
static/
templates/
app.py                     # Punto de entrada
app.spec                   # Build PyInstaller
```

## API principal

- `GET /`: renderiza la interfaz.
- `POST /upload`: valida y procesa el archivo Excel.
- `POST /barcode`: genera un codigo de barras (base64).
- `POST /barcode_batch`: genera codigos de barras por lote.

## Seguridad y limites

El proyecto incluye protecciones por defecto:

- Tamano maximo de upload: 50 MB.
- Limite de filas y columnas en Excel.
- Limite de cantidad y tamano en lotes de codigos de barras.
- Validaciones de tipo/formato en payloads.
- Cabeceras de seguridad HTTP y controles de rendimiento.

Los limites se definen en `label_app/config.py`.

## Antivirus y falsos positivos

Los ejecutables empaquetados con PyInstaller pueden marcarse como sospechosos por heuristica (falso positivo), especialmente si:

- no tienen firma digital,
- son binarios nuevos,
- autoextraen recursos internos.

Archivos relacionados:

- `SOBRE_FALSOS_POSITIVOS.txt`
- `AGREGAR_A_DEFENDER.bat`

## Licencia

Uso propietario. Contacta al desarrollador para permisos de distribucion comercial.
