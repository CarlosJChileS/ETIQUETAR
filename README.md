# EtiquetarApp

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?logo=flask&logoColor=white)
![Excel](https://img.shields.io/badge/Input-Excel-217346?logo=microsoftexcel&logoColor=white)
![Windows](https://img.shields.io/badge/Installer-Windows-0078D6?logo=windows&logoColor=white)

**Local web app that turns Excel product lists into printable thermal labels** — with automatic barcode generation, data validation, and a one-click Windows installer for non-technical users.

## What it solves

Retail staff need product labels *now*, from the spreadsheet they already have. EtiquetarApp reads the Excel file, validates the data (catching duplicated or malformed codes before they hit the printer), renders barcode labels sized for thermal printers, and prints — no cloud, no account, everything runs locally.

## Features

- 📊 **Excel in, labels out** — reads `.xlsx`/`.xls` (openpyxl, xlrd)
- 🏷️ **Barcode generation** — python-barcode + Pillow rendering
- ✅ **Validation layer** — detects bad codes and false positives before printing (documented in `SOBRE_FALSOS_POSITIVOS.txt`)
- 🖨️ **Thermal-printer ready** — label layout tuned for thermal media
- 💻 **Zero-setup distribution** — PyInstaller executable + Inno Setup installer (`instalador.iss`), batch launchers for one-click start
- 🔒 **Fully offline** — runs on localhost, data never leaves the machine

## Tech Stack

Python · Flask (+ flask-compress) · openpyxl / xlrd · python-barcode · Pillow · PyInstaller + Inno Setup

## Getting Started

```bash
pip install -r requirements.txt
python app.py            # open http://localhost:5000
```

Or build the Windows executable:

```bash
construir_ejecutable.bat   # PyInstaller build
crear_instalador.bat       # Inno Setup installer
```

---

## 🇪🇸 Español

**Aplicación web local que convierte listas de productos en Excel en etiquetas térmicas imprimibles** — con generación automática de códigos de barras, validaciones de datos e instalador de Windows para usuarios no técnicos.

**Funcionalidades:** lee `.xlsx`/`.xls`, genera códigos de barras, valida códigos incorrectos antes de imprimir, diseño listo para impresoras térmicas, ejecutable PyInstaller con instalador Inno Setup, y funciona 100% offline en localhost.

```bash
pip install -r requirements.txt && python app.py
```
