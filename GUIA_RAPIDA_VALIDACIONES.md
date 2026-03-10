# ⚡ GUÍA RÁPIDA - VALIDACIONES IMPLEMENTADAS

## 🎯 3 Validaciones Principales

### ✅ #1: Código de Barras - OBLIGATORIO *

**¿Qué es?**
- Campo que especifica cuál columna del Excel tiene el código de barras

**¿Cómo funciona?**
- ❌ **NO** puedes imprimir sin seleccionar uno
- ⚠️ Aparece mensaje rojo: `Debe seleccionar un campo para el código de barras`
- 🔴 Botón "Imprimir" queda deshabilitado (gris)
- ✅ Se preselecciona automáticamente la primera columna

**¿Qué hizo el usuario?**
| Acción | Resultado |
|--------|-----------|
| Carga Excel | ✅ Se preselecciona la 1ª columna |
| Deja en blanco | ❌ Print deshabilitado + advertencia |
| Selecciona columna | ✅ Listo, puede imprimir |

---

### ✅ #2: Campos de Etiqueta - MÍNIMO 1 *

**¿Qué es?**
- Una lista de campos que será impreso en cada etiqueta
- Puede arrastrar para reordenar
- Puede seleccionar/deseleccionar con checkboxes

**¿Cómo funciona?**
- ❌ **NO** puedes imprimir con CERO campos
- ⚠️ Aparece mensaje rojo: `Debe seleccionar al menos 1 campo de la etiqueta`
- 🔴 Botón "Imprimir" queda deshabilitado (gris)
- ✅ Por defecto, se habilitan los 2 primeros campos

**¿Qué hizo el usuario?**
| Acción | Resultado |
|--------|-----------|
| Carga Excel | ✅ Se habilitan 2 campos por defecto |
| Deshabilita todos | ❌ Print deshabilitado + advertencia |
| Habilita 1+ campos | ✅ Listo, puede imprimir |

---

### ✅ #3: Copias por Etiqueta - NO PERMITE 0 *

**¿Qué es?**
- Número de veces que se repite cada etiqueta en la impresión
- Rango: 1 a 99

**¿Cómo funciona?**
- ❌ **NO** puedes tener 0 copias
- ⚠️ Si intenta 0, se auto-corrige a 1
- ⚠️ Si intenta dejar vacío, se auto-corrige a 1
- ⚠️ Si intenta pegar "0", se auto-corrige a 1
- ✅ Rango válido: 1 - 99

**¿Qué hizo el usuario?**
| Acción | Resultado |
|--------|-----------|
| Escribe 0 | ⚙️ Se corrige a 1 automáticamente |
| Borra el valor | ⚙️ Se corrige a 1 automáticamente |
| Pega 0 | ⚙️ Se corrige a 1 automáticamente |
| Escribe 50 | ✅ Válido, se acepta |

---

## 🔔 Indicadores Visuales

### En la Interfaz

```
4. Código de barras *         ← Asterisco rojo = campo obligatorio
   Columna con el código *
   
5. Campos de la etiqueta *    ← Asterisco rojo = campo obligatorio
   
Copias por etiqueta *         ← Asterisco rojo = campo obligatorio
```

### Mensajes de Error

```
⚠️ Debe seleccionar un campo para el código de barras
   ↑ Aparece en rojo, con ícono de advertencia
   
⚠️ Debe seleccionar al menos 1 campo de la etiqueta
   ↑ Aparece en rojo, con ícono de advertencia
   
⚠️ Las copias deben ser mínimo 1
   ↑ Aparece en rojo, con ícono de advertencia
```

### Estado del Botón Imprimir

```
🔴 GRIS / DESHABILITADO    ← Faltan validaciones
   ↓
   Usuario configura todo correctamente
   ↓
🔵 AZUL / HABILITADO       ← Todo está listo
```

---

## 📋 Checklist Antes de Imprimir

Asegúrate que:

```
□ Archivo Excel cargado
□ Seleccioné un campo para Código de Barras
□ Seleccioné al menos 1 campo de la Etiqueta
□ Copias está entre 1 y 99
□ Botón "Imprimir" está AZUL/HABILITADO
✅ READY TO PRINT!
```

---

## ⚙️ Correcciones Automáticas

Estas acciones se **corrigen automáticamente**:

| Intento del Usuario | ¿Qué Pasa? | Resultado |
|-------------------|-----------|-----------|
| Dejar Barcode vacío | ❌ Rechazado | Muestra advertencia |
| Deseleccionar todos los campos | ❌ Rechazado | Muestra advertencia |
| Escribir "0" en copias | ⚙️ Se auto-corrige | Se pone "1" |
| Dejar copias vacío | ⚙️ Se auto-corrige | Se pone "1" |
| Pegar "0" en copias | ⚙️ Se auto-corrige | Se pone "1" |
| Escribe "999" en copias | ✅ Se limita | Se pone "99" (máximo) |

---

## 🎬 Flujo Típico de Uso

```
1. ABRE LA APLICACIÓN
   ↓
2. CARGA UN ARCHIVO EXCEL
   ↓ Automáticamente:
   • Se preselecciona 1er columa como barcode ✅
   • Se seleccionan primeros 2 campos ✅
   • Botón Imprimir se HABILITA ✅
   ↓
3. (OPCIONAL) PERSONALIZA:
   • Cambia el barcode si quieres
   • Selecciona/deselecciona campos
   • Cambia cantidad de copias (1-99)
   ↓
4. VERIFICA VALIDACIONES
   • ¿Barcode seleccionado? ✅
   • ¿Al menos 1 campo? ✅
   • ¿Copias 1-99? ✅
   • ¿Botón AZUL? ✅
   ↓
5. CLICK EN "IMPRIMIR" 🖨️
```

---

## 🤔 Preguntas Frecuentes

**P: ¿Qué pasa si dejo todo vacío?**
R: El botón "Imprimir" está GRIS y aparecen 3 advertencias en rojo.

**P: ¿Puedo poner 0 copias?**
R: No, se auto-corrige a 1 automáticamente.

**P: ¿Qué pasa si deselecciono TODOS los campos?**
R: El botón se deshabilita y aparece un aviso.

**P: ¿El código de barras es obligatorio?**
R: Sí, es un campo OBLIGATORIO. No puedes dejararlo en blanco.

**P: ¿Se guardan mis cambios?**
R: No, cada vez que cargas un nuevo Excel se resetean con valores por defecto.

**P: ¿Funciona en teléfono?**
R: Sí, todas las validaciones funcionan en cualquier dispositivo.

---

## 🎨 Resumen Visual

```
┌─────────────────────────────────────┐
│ 4. Código de barras *               │
│ Columna con el código *             │
│ [▼ Selecciona campo]                │
│ ⚠️ Debe seleccionar un campo... ❌  │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ 5. Campos de la etiqueta *          │
│ ☑ Campo 1  ☑ Campo 2  ☐ Campo 3   │
│ ⚠️ Debe seleccionar al menos 1... ❌│
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Copias por etiqueta *               │
│ [1  ]  (rango: 1-99)               │
│ ⚠️ Las copias deben ser mínimo 1... ❌
└─────────────────────────────────────┘

         ↓
 🔴 IMPRESIÓN DESHABILITADA
    (Fix los errores arriba)
         ↓
    [Todas las validaciones pasan]
         ↓
 🔵 IMPRESIÓN LISTA
    [Botón está AZUL]
```

---

## ✅ Validaciones Completadas

- ✅ Código de Barras: OBLIGATORIO
- ✅ Campos: MÍNIMO 1
- ✅ Copias: RANGO 1-99
- ✅ Mensajes de error en rojo
- ✅ Correcciones automáticas
- ✅ Botón inteligente (enable/disable)
- ✅ Funciona en todas las resoluciones
- ✅ Sin nuevas dependencias

---

**¡Todo está listo para usar! 🚀**
