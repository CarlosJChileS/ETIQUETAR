# CÓMO DISTRIBUIR LA APLICACIÓN

## Opción 1: INSTALADOR PROFESIONAL (RECOMENDADO) ✅

### Paso 1: Instalar Inno Setup
1. Descarga Inno Setup (gratis): https://jrsoftware.org/isdl.php
2. Instala con siguiente → siguiente → finalizar

### Paso 2: Compilar la aplicación
```
construir_ejecutable.bat
```

### Paso 3: Crear el instalador
```
crear_instalador.bat
```

### Paso 4: Distribuir
Comparte el archivo: `instalador_output\EtiquetarApp_Instalador.exe`

### Lo que hace el instalador automáticamente:
- ✅ Instala la aplicación en Archivos de Programa
- ✅ Crea acceso directo en el escritorio
- ✅ Crea entrada en el menú inicio
- ✅ Agrega exclusión a Windows Defender (requiere admin)
- ✅ Crea carpetas necesarias (uploads, logs)
- ✅ Incluye desinstalador profesional
- ✅ Se ve profesional y confiable

### El cliente solo debe:
1. Hacer doble clic en EtiquetarApp_Instalador.exe
2. Aceptar permisos de administrador (si se solicitan)
3. Siguiente → Siguiente → Instalar → Finalizar
4. ¡Listo! Ya puede usar la aplicación

---

## Opción 2: DISTRIBUIR CARPETA ZIP (Más simple)

Si no quieres usar instalador:

### Paso 1: Compilar
```
construir_ejecutable.bat
```

### Paso 2: Comprimir
Haz click derecho en `dist\EtiquetarApp` → Enviar a → Carpeta comprimida

### Paso 3: Distribuir
Comparte el archivo ZIP con estas instrucciones:

**INSTRUCCIONES PARA EL CLIENTE:**
1. Descomprime el ZIP en cualquier carpeta
2. PRIMERA VEZ: Click derecho en "AGREGAR_A_DEFENDER.bat" → Ejecutar como administrador
3. Usa "INICIAR_APLICACION.bat" para ejecutar la app

---

## Opción 3: SOLO EL .EXE (NO RECOMENDADO)

Puedes distribuir solo la carpeta `dist\EtiquetarApp`, pero:
- ❌ Windows Defender lo bloqueará siempre
- ❌ El cliente tendrá que dar permisos manualmente cada vez
- ❌ Se ve menos profesional

---

## RECOMENDACIÓN FINAL

**Para vender a clientes no técnicos:**
Usa la OPCIÓN 1 (Instalador con Inno Setup)

**Ventajas:**
- Se ve profesional como cualquier software comercial
- El cliente no ve nada técnico, solo "siguiente, siguiente"
- Maneja Windows Defender automáticamente
- Incluye desinstalador
- Genera confianza

**Tiempo de setup:**
- Primera vez: 5 minutos (instalar Inno Setup)
- Cada actualización: 30 segundos (ejecutar crear_instalador.bat)

---

## ACTUALIZAR LA APLICACIÓN

Cuando hagas cambios:

1. Modifica tu código Python
2. Prueba con `iniciar.bat`
3. Ejecuta `construir_ejecutable.bat`
4. Ejecuta `crear_instalador.bat`
5. Distribuye el nuevo instalador

El cliente puede instalar sobre la versión anterior, se actualiza automáticamente.
