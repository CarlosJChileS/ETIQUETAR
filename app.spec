# -*- mode: python ; coding: utf-8 -*-

block_cipher = None

a = Analysis(
    ['app.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('templates', 'templates'),
        ('static', 'static'),
        ('label_app', 'label_app'),
        ('.venv/Lib/site-packages/barcode', 'barcode'),
    ],
    hiddenimports=[
        'label_app',
        'label_app.api',
        'label_app.api.routes',
        'label_app.services',
        'label_app.services.barcode_service',
        'label_app.services.excel_service',
        'label_app.config',
        'label_app.errors',
        'label_app.logging_config',
        'label_app.middleware',
        'label_app.validators',
        'openpyxl',
        'openpyxl.workbook',
        'openpyxl.cell',
        'openpyxl.styles',
        'openpyxl.utils',
        'openpyxl.reader',
        'openpyxl.reader.excel',
        'openpyxl.writer',
        'xlrd',
        'barcode',
        'barcode.codex',
        'barcode.code128',
        'barcode.writer',
        'PIL',
        'PIL.Image',
        'PIL.ImageDraw',
        'PIL.ImageFont',
        'flask_compress',
        'brotli',
        'socket',
        'threading',
    ],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='EtiquetarApp',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,  # Desactivado para reducir falsos positivos de antivirus
    console=True,  # Cambia a False si no quieres que se muestre la consola
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=None,  # Puedes agregar un ícono aquí: icon='icon.ico'
    version='version_info.txt',  # Metadatos completos del ejecutable
    uac_admin=False,  # No requiere privilegios de administrador
    uac_uiaccess=False,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=False,
    upx_exclude=[],
    name='EtiquetarApp',
)
