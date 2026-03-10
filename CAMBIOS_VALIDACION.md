# Sistema de Validación Mejorado - Cambios Implementados

## Descripción General
Se ha implementado un sistema completo de validación en la aplicación de etiquetado que **obliga** a los usuarios a:
1. Seleccionar un campo de código de barras (**campo obligatorio**)
2. Seleccionar al menos 1 campo de la etiqueta (**mínimo requerido**)
3. Mantener copias por etiqueta entre 1 y 99 (**sin permitir 0**)
4. El botón de impresión se **deshabilita** hasta que todas las validaciones se cumplan

---

## Cambios por Archivo

### 1. `templates/index.html`
**Agregados:**
- Badges rojos (*) indicando campos obligatorios en:
  - Sección 4: "Código de barras"
  - Sección 5: "Campos de la etiqueta"  
  - Campo: "Copias por etiqueta"
  
- Elementos de mensaje de validación `<div class="validation-message hidden">`:
  - `barcodeValidationMsg` - para código de barras faltante
  - `fieldsValidationMsg` - para campos no seleccionados
  - `copiesValidationMsg` - para copias inválidas

- Textos descriptivos mejorados explicando los requisitos

### 2. `static/style.css`
**Nuevos estilos:**
```css
.badge-required {
  color: var(--danger);  /* Rojo */
  font-weight: bold;
  font-size: 1.1em;
}

.validation-message {
  background: #fee2e2;   /* Fondo rojo claro */
  color: #dc2626;        /* Texto rojo */
  border: 1px solid #fecaca;
  border-radius: 4px;
  padding: 6px 8px;
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.validation-message::before {
  content: "⚠";          /* Ícono de advertencia */
  font-weight: bold;
}
```

### 3. `static/app.js`
**Nuevas funciones de validación:**

#### `getBarcodeFieldCount()`
- Cuenta cuántos campos de barcode están habilitados
- Retorna número de campos activos

#### `getNonBarcodeFieldCount()`
- Cuenta cuántos campos no-barcode están habilitados
- Usado para verificar que haya al menos 1 campo visible

#### `isValidForPrint()`
- Valida todas las condiciones requeridas para imprimir
- Retorna objeto: `{ valid: boolean, reason: string }`
- Verifica:
  1. ✅ Código de barras seleccionado (`state.barcodeCol` no vacío)
  2. ✅ Al menos 1 campo no-barcode habilitado
  3. ✅ Copias >= 1
  4. ✅ Al menos 1 fila seleccionada para imprimir

#### `updateValidationMessages()`
- Actualiza visibilidad de los mensajes de validación
- Muestra/oculta cada mensaje según su condición
- Deshabilita el botón de impresión si hay validaciones pendientes
- Se llama automáticamente cuando:
  - Se carga un Excel
  - Se cambia la selección de campos
  - Se cambia el barcode column
  - Se modifican las copias
  - Se seleccionan/deseleccionan filas

**Mejoras en validación de copias:**
```javascript
// El range [1, 99] se enforce automáticamente en:
// - Evento "input": en tiempo real
// - Evento "change": al perder el foco
// Previene que el usuario ingrese o pegue valores inválidos
```

**Integración con el flujo existente:**
- `renderPreview()` → llamada al final llama a `updateValidationMessages()`
- `scheduleRender()` → debounced render automático
- Campo checkboxes → ya llaman a `scheduleRender()`
- Selector de barcode → ya llama a `renderPreview()`
- Input de copias → ahora enforce validación en tiempo real

---

## Comportamiento de Usuario

### Cuando se carga un Excel:
1. Se preselecciona automáticamente el primer campo como barcode ✅
2. Se habilitan automáticamente los 2 primeros campos de datos
3. Se valida la configuración y se muestra si faltan campos obligatorios

### Si el usuario intenta imprimir sin configuración válida:
1. Botón de impresión aparece **DESHABILITADO** (gris)
2. Se muesta **mensaje de advertencia rojo** explicando qué falta:
   - ⚠️ "Debe seleccionar un campo para el código de barras"
   - ⚠️ "Debe seleccionar al menos 1 campo de la etiqueta"
   - ⚠️ "Las copias deben ser mínimo 1"

### Al corregir los errores:
1. Los mensajes de validación desaparecen
2. El botón de impresión se **HABILITA** automáticamente
3. El usuario puede proceder a imprimir

---

## Casos de Uso Cubiertos

| Caso | Validación | Resultado |
|------|-----------|-----------|
| No hay Excel cargado | ❌ Sin datos | Print disabled |
| Excel cargado, sin barcode seleccionado | ❌ Barcode vacío | Print disabled + ⚠️ mensaje |
| Barcode seleccionado, sin campos | ❌ Sin campos activos | Print disabled + ⚠️ mensaje |
| Barcode y campos, pero copias = 0 | ❌ Copias inválidas | Print disabled + ⚠️ mensaje |
| Todo configurado correctamente | ✅ Válido | Print enabled |
| Usuario intenta pegar "0" en copias | ❌ Rechazado | Se corrige a 1 automáticamente |
| Usuario intenta eliminar todas las copias | ❌ Rechazado | Se enforce min=1 |

---

## Notas Técnicas

- **No hay backend changes** - Toda la validación es frontend
- **Performance** - Validación es muy rápida, no ralentiza la app
- **UX** - Mensajes claros en español
- **Accessible** - Badges con titles explicativos, mensajes semánticos
- **Responsivo** - Validación funciona en mobile/tablet/desktop

---

## Prueba Rápida

Para verificar que todo funciona:

1. Inicia la aplicación: `python app.py`
2. Carga un Excel
3. Observa el botón "Imprimir" deshabilitado inicialmente
4. Verifica los mensajes de validación en rojo
5. Intenta cambiar copias a "0" → se corrige automáticamente a 1
6. Intenta deseleccionar todos los campos → mensaje de error aparece
7. Reconfigura todo correctamente → botón se habilita

---

## Compatibilidad

- ✅ Chrome/Edge/Firefox/Safari (navegadores modernos)
- ✅ Modo light y dark (si está configurado)
- ✅ Responsive design (mobile/tablet/desktop)
- ✅ No requiere dependencias adicionales
