# INSTRUCCIONES PARA CREAR EL EJECUTABLE

## Para el Desarrollador (tú)

### Paso 1: Instalar dependencias
Si aún no lo has hecho, ejecuta:
```
instalar.bat
```

### Paso 2: Construir el ejecutable
Ejecuta el archivo:
```
construir_ejecutable.bat
```

Este proceso puede tomar varios minutos. Al finalizar, se creará una carpeta `dist\EtiquetarApp\` con todo lo necesario.

### Paso 3: Distribuir la aplicación
1. Comprime la carpeta `dist\EtiquetarApp\` en un archivo ZIP
2. Envía el ZIP a la persona que necesita la aplicación

---

## Para el Usuario Final (otra computadora)

### Requisitos
- Windows (cualquier versión reciente)
- NO necesita tener Python instalado
- NO necesita instalar nada adicional

### Instalación
1. Descomprime el archivo ZIP que recibiste
2. Coloca la carpeta `EtiquetarApp` donde quieras (Escritorio, Documentos, etc.)

### Uso
1. Abre la carpeta `EtiquetarApp`
2. Haz doble clic en `EtiquetarApp.exe`
3. Se abrirá automáticamente tu navegador con la aplicación
4. ¡Listo para usar!

### Notas importantes:
- **NO** borres ni muevas archivos dentro de la carpeta `EtiquetarApp`
- Si quieres un acceso directo en el escritorio, haz clic derecho en `EtiquetarApp.exe` → "Crear acceso directo" y mueve el acceso directo al escritorio
- La primera vez que ejecutes puede tardar unos segundos en abrirse
- Puede aparecer una ventana de consola (fondo negro), es normal, NO la cierres mientras uses la aplicación

### Solución de problemas:

#### Si Windows Defender bloquea el ejecutable:
Esto es normal con ejecutables nuevos (falso positivo). Hay 3 formas de solucionarlo:

**Opción 1 - Permitir una vez (el usuario):**
1. Windows mostrará "Windows protegió tu PC"
2. Haz clic en "Más información"
3. Haz clic en "Ejecutar de todas formas"

**Opción 2 - Agregar a exclusiones (el usuario):**
1. Abre Windows Security
2. Ve a "Protección contra virus y amenazas"
3. Haz clic en "Administrar configuración"
4. Desplázate a "Exclusiones" → "Agregar o quitar exclusiones"
5. Agrega la carpeta completa `EtiquetarApp`

**Opción 3 - Script automático (el desarrollador puede incluirlo):**
- Ejecuta como administrador el archivo `agregar_exclusion_defender.bat` (si lo incluiste)

#### Otros problemas:
- **Si no se abre el navegador**: Abre manualmente tu navegador y ve a: `http://localhost:5000`
- **Si aparece un error**: Asegúrate de que todo el contenido de la carpeta `EtiquetarApp` esté completo
- **Si el puerto 5000 está ocupado**: Cierra otras aplicaciones que puedan usar ese puerto

---

## Personalización Opcional

### Agregar un ícono personalizado
1. Crea o consigue un archivo `icon.ico` (32x32 o 64x64 píxeles)
2. Colócalo en la carpeta raíz del proyecto
3. Edita el archivo `app.spec`, busca la línea:
   ```python
   icon=None,
   ```
   Y cámbiala por:
   ```python
   icon='icon.ico',
   ```
4. Vuelve a ejecutar `construir_ejecutable.bat`

### Ocultar la ventana de consola
1. Edita el archivo `app.spec`, busca la línea:
   ```python
   console=True,
   ```
   Y cámbiala por:
   ```python
   console=False,
   ```
2. Vuelve a ejecutar `construir_ejecutable.bat`

**Nota**: Si ocultas la consola, será más difícil ver errores si algo falla.

---

## Estructura del ejecutable

Cuando construyas el ejecutable, la carpeta `dist\EtiquetarApp\` contendrá:
```
EtiquetarApp\
├── EtiquetarApp.exe    (el programa principal)
├── templates\           (plantillas HTML)
├── static\              (CSS, JavaScript)
├── _internal\           (librerías y dependencias)
└── (otros archivos de sistema)
```

Al ejecutar, se crearán automáticamente las carpetas:
- `logs\` - para los registros de la aplicación
- `uploads\` - para los archivos Excel subidos
