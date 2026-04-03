/* ============================================================
   app.js  –  Thermal Label Printer App
   ============================================================ */

// ── State ─────────────────────────────────────────────────────
const state = {
  headers: [],
  rows: [],
  labelW: 50.8,   // mm
  labelH: 25.4,   // mm
  barcodeCol: null,
  showBarcode: true,
  showBarcodeText: false,
  barcodeType: "code128",  // NEW: tipo de código de barras
  rotation: 0,             // NEW: rotación de etiqueta (0, 90, 180, 270)
  fields: [],     // [{col, label, enabled}] — ordered list of extra fields
  rowMode: "all", // "all" | "range" | "pick"
  rangeFrom: 1,
  rangeTo: 10,
  pickedRows: new Set(),
  zoom: 100,
  barcodeCache: {},  // text -> base64
  headerRow: 1,
  sheetName: null,
  availableSheets: [],
  currentFile: null,
  barcodeHeight: 12,
  barcodeWidth: 1.0,
  barcodeAutoFit: true,        // stretch barcode img to full label width
  selectedForPrint: new Set(), // selected row objects for printing
  rowNumbers: new WeakMap(),   // row object -> original Excel row number
  labelPadding: 1.5,           // mm — inner padding of every label
  copiesPerLabel: 1,           // how many times each label is repeated in print
  rowCopies: new WeakMap(),    // per-row copies override
  fontFamily: "system-ui, sans-serif", // global font family
  previewLimit: 50,            // max labels to render initially
  renderTimeout: null,         // debounce timer
  isPrinting: false,           // avoid concurrent print jobs
  printHistory: [],            // persisted print snapshots for reprint
  activeHistoryEntryId: null,
  templates: [],               // NEW: saved templates
  darkMode: false,             // NEW: dark mode toggle
};

// ── DOM refs ──────────────────────────────────────────────────
const fileInput      = document.getElementById("fileInput");
const dropzone       = document.getElementById("dropzone");
const fileInfo       = document.getElementById("fileInfo");
const selBarcodeCol  = document.getElementById("selBarcodeCol");
const chkShowBarcode = document.getElementById("chkShowBarcode");
const chkShowBarcodeText = document.getElementById("chkShowBarcodeText");
const fieldsList     = document.getElementById("fieldsList");
const rowCountHint   = document.getElementById("rowCountHint");
const rowPickTable   = document.getElementById("rowPickTable");
const rowPickSearch  = document.getElementById("rowPickSearch");
const btnPickAll     = document.getElementById("btnPickAll");
const btnPickNone    = document.getElementById("btnPickNone");
const previewArea    = document.getElementById("previewArea");
const printRoot      = document.getElementById("printRoot");
const btnPrint       = document.getElementById("btnPrint");
const zoomSlider     = document.getElementById("zoomSlider");
const zoomVal        = document.getElementById("zoomVal");
const rangeFrom      = document.getElementById("rangeFrom");
const rangeTo        = document.getElementById("rangeTo");
const sizeLabel      = document.getElementById("sizeLabel");
const customW          = document.getElementById("customW");
const customH          = document.getElementById("customH");
const headerRowInput   = document.getElementById("headerRowInput");
const selSheetName     = document.getElementById("selSheetName");
const slBarcodeHeight  = document.getElementById("barcodeHeight");
const slBarcodeWidth   = document.getElementById("barcodeWidth");
const valBarcodeHeight = document.getElementById("barcodeHeightVal");
const valBarcodeWidth  = document.getElementById("barcodeWidthVal");
const inputLabelPadding   = document.getElementById("labelPadding");
const selFontFamily       = document.getElementById("fontFamily");
const inputCopiesPerLabel = document.getElementById("copiesPerLabel");
const chkBarcodeAutoFit   = document.getElementById("chkBarcodeAutoFit");
const barcodeSliders      = document.getElementById("barcodeSliders");
const printHistoryList    = document.getElementById("printHistoryList");
const btnClearHistory     = document.getElementById("btnClearHistory");
const historyDetailModal  = document.getElementById("historyDetailModal");
const historyDetailTitle  = document.getElementById("historyDetailTitle");
const historyDetailMeta   = document.getElementById("historyDetailMeta");
const historyDetailBody   = document.getElementById("historyDetailBody");
const btnHistoryDetailClose = document.getElementById("btnHistoryDetailClose");
const btnHistoryDetailPrint = document.getElementById("btnHistoryDetailPrint");
const selBarcodeType = document.getElementById("selBarcodeType");
const selRotation = document.getElementById("selRotation");
const btnDarkMode = document.getElementById("btnDarkMode");
const historySearch = document.getElementById("historySearch");
const btnSaveTemplate = document.getElementById("btnSaveTemplate");
const templateName = document.getElementById("templateName");
const templatesList = document.getElementById("templatesList");

// Validation message elements
const barcodeValidationMsg = document.getElementById("barcodeValidationMsg");
const fieldsValidationMsg  = document.getElementById("fieldsValidationMsg");
const copiesValidationMsg  = document.getElementById("copiesValidationMsg");

// ── Helpers ───────────────────────────────────────────────────

const MM_TO_PX = 3.7795275591; // 96dpi → mm
const FRONTEND_LIMITS = {
  maxUploadBytes: 50 * 1024 * 1024,
  maxBarcodeTextLength: 120,
  maxBarcodeTotalChars: 120000,
  maxPrintLabels: 5000,
  maxPrintHistoryEntries: 20,
  maxTemplates: 10,
};

const PRINT_HISTORY_KEY = "etiquetar.printHistory.v1";
const TEMPLATES_KEY = "etiquetar.templates.v1";
const CONFIG_KEY = "etiquetar.config.v1";

function mmToPx(mm) { return mm * MM_TO_PX; }

const PT_TO_CSS_PX = 96 / 72;

function fieldFontSizePx(fontSizePt, zoomFactor) {
  return fontSizePt * PT_TO_CSS_PX * zoomFactor;
}

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function pickBestBarcodeColumn(headers, rows) {
  if (!Array.isArray(headers) || !headers.length) return null;
  const normalized = headers.map(h => String(h || "").toLowerCase());

  // Prefer explicit barcode-like header names.
  const nameMatchIdx = normalized.findIndex(h => /(barcode|codigo|c[oó]digo|ean|gtin)/i.test(h));
  if (nameMatchIdx >= 0) return headers[nameMatchIdx];

  // Fallback: choose the column with more non-empty values on sample rows.
  const sample = Array.isArray(rows) ? rows.slice(0, 500) : [];
  if (!sample.length) return headers[0];

  let bestHeader = headers[0];
  let bestScore = -1;
  headers.forEach(header => {
    let nonEmpty = 0;
    for (const row of sample) {
      const value = String((row && row[header]) ?? "").trim();
      if (value) nonEmpty += 1;
    }
    if (nonEmpty > bestScore) {
      bestScore = nonEmpty;
      bestHeader = header;
    }
  });

  return bestHeader;
}

function getRowCopies(row) {
  const val = state.rowCopies.get(row);
  if (val !== undefined) return Math.max(1, parseInt(val, 10) || 1);
  return Math.max(1, parseInt(state.copiesPerLabel, 10) || 1);
}

function setRowCopies(row, copies) {
  state.rowCopies.set(row, Math.max(1, parseInt(copies, 10) || 1));
}

function getSelectedRows() {
  if (!state.rows.length) return [];
  if (state.rowMode === "all") return state.rows;
  if (state.rowMode === "range") {
    const from = Math.max(1, state.rangeFrom) - 1;
    const to   = Math.min(state.rows.length, state.rangeTo);
    return state.rows.slice(from, to);
  }
  if (state.rowMode === "pick") {
    return state.rows.filter((_, i) => state.pickedRows.has(i));
  }
  return state.rows;
}

function hasRenderableContent(row) {
  if (!row || !state.fields.length) return false;
  const enabledFields = state.fields.filter(f => f.enabled);
  if (!enabledFields.length) return false;

  for (const f of enabledFields) {
    if (f.isBarcodeSlot) {
      if (!state.barcodeCol) continue;
      const code = String(row[state.barcodeCol] || "").trim();
      if (code) return true;
      continue;
    }

    const val = String(row[f.col] || "").trim();
    if (val) return true;
  }

  return false;
}

function getSelectedRenderableRows() {
  return getSelectedRows().filter(hasRenderableContent);
}

// ── Barcode fetching ──────────────────────────────────────────

async function fetchBarcodes(texts) {
  const unique = [...new Set(texts.map(t => String(t).trim()).filter(Boolean))]
    .filter(t => t.length <= FRONTEND_LIMITS.maxBarcodeTextLength);
  const missing = unique.filter(t => !(t in state.barcodeCache));
  if (!missing.length) return;

  const totalChars = missing.reduce((acc, txt) => acc + txt.length, 0);
  if (totalChars > FRONTEND_LIMITS.maxBarcodeTotalChars) {
    console.warn("Barcode batch skipped: payload too large");
    return;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    const res = await fetch("/barcode_batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        items: missing,
        show_text: state.showBarcodeText,
        bar_height: state.barcodeHeight,
        bar_width: state.barcodeWidth,
        barcode_type: state.barcodeType,
      }),
    });
    clearTimeout(timeoutId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("Barcode batch error:", err.error || res.statusText);
      return;
    }
    const data = await res.json();
    Object.assign(state.barcodeCache, data.images || {});
  } catch (e) {
    console.error("Barcode fetch error:", e);
  }
}

function invalidateBarcodeCache() {
  state.barcodeCache = {};
}

// ── Debounced render ──────────────────────────────────────────
function scheduleRender() {
  if (state.renderTimeout) clearTimeout(state.renderTimeout);
  state.renderTimeout = setTimeout(() => renderPreview(), 150);
}

// ── Build label HTML ──────────────────────────────────────────

function buildLabelContent(row, forPrint = false) {
  const frag = document.createDocumentFragment();
  const enabledFields = state.fields.filter(f => f.enabled);
  const z = state.zoom / 100;

  enabledFields.forEach(f => {

    // ─ Barcode slot
    if (f.isBarcodeSlot) {
      if (!state.barcodeCol) return;
      const code = String(row[state.barcodeCol] || "").trim();
      if (!code) return;

      const wrapper = document.createElement("div");
      wrapper.classList.add(forPrint ? "pl-barcode-wrap" : "lc-barcode-wrap");
      wrapper.style.width = "100%";
      wrapper.style.display = "flex";
      wrapper.style.justifyContent =
        f.align === "left" ? "flex-start" : f.align === "right" ? "flex-end" : "center";
      if (f.paddingTop) {
        wrapper.style.paddingTop = forPrint
          ? `${f.paddingTop}mm`
          : `${mmToPx(f.paddingTop) * z}px`;
      }

      const b64 = state.barcodeCache[code];
      if (b64) {
        const img = document.createElement("img");
        img.src = `data:image/png;base64,${b64}`;
        img.className = forPrint ? "pl-barcode-img" : "lc-barcode-img";
        if (state.barcodeAutoFit) img.style.width = "100%";
        wrapper.appendChild(img);
      } else {
        const ph = document.createElement("div");
        ph.className = forPrint ? "pl-field" : "lc-field";
        ph.style.background = "#f3f4f6";
        ph.style.padding = "2px 4px";
        ph.textContent = `[${code}]`;
        wrapper.appendChild(ph);
      }
      frag.appendChild(wrapper);
      return;
    }

    // ─ Text field
    const val = row[f.col] || "";
    if (!val) return;
    const div = document.createElement("div");
    const wrapCls = f.wrap ? " label-text-wrap" : "";
    if (forPrint) {
      div.className = `pl-field${f.isName ? " pl-name" : ""}${wrapCls}`;
    } else {
      div.className = `lc-field${f.isName ? " lc-name" : ""}${wrapCls}`;
    }
    div.textContent = val;
    div.title = val;

    div.style.fontSize     = forPrint ? `${f.fontSize}pt` : `${fieldFontSizePx(f.fontSize, z)}px`;
    div.style.fontFamily   = state.fontFamily;
    div.style.fontWeight   = f.bold ? "bold" : "normal";
    div.style.textAlign    = f.align || "center";
    div.style.color        = "#111827";
    div.style.lineHeight   = "1.15";
    div.style.whiteSpace   = f.wrap ? "normal" : "nowrap";
    div.style.overflow     = "hidden";
    div.style.textOverflow = f.wrap ? "clip" : "ellipsis";
    if (f.wrap) {
      div.style.wordBreak = "break-word";
      div.style.overflowWrap = "break-word";
    }
    if (f.paddingTop) {
      div.style.paddingTop = forPrint
        ? `${f.paddingTop}mm`
        : `${mmToPx(f.paddingTop) * z}px`;
    }

    frag.appendChild(div);
  });

  return frag;
}

// ── Preview ───────────────────────────────────────────────────

function updatePrintBtnLabel() {
  const total = getSelectedRenderableRows().length;
  const selectedRows = getSelectedRenderableRows().filter(row => state.selectedForPrint.has(row));
  const sel = selectedRows.length;
  const totalCopies = selectedRows.reduce((acc, row) => acc + getRowCopies(row), 0);
  btnPrint.innerHTML = sel === total
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:4px"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> Imprimir todas (${total} etiquetas / ${totalCopies} copias)`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:4px"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> Imprimir selección (${sel} etiquetas / ${totalCopies} copias)`;
  btnPrint.disabled = sel === 0;
}

function updateSelInfo() {
  const total = getSelectedRenderableRows().length;
  const selectedRows = getSelectedRenderableRows().filter(row => state.selectedForPrint.has(row));
  const sel = selectedRows.length;
  const totalCopies = selectedRows.reduce((acc, row) => acc + getRowCopies(row), 0);
  const el    = document.getElementById("previewSelInfo");
  if (el) el.textContent = `${sel} de ${total} seleccionadas (${totalCopies} copias)`;
}

// ── Validation ──────────────────────────────────────────────

function getBarcodeFieldCount() {
  return state.fields.filter(f => f.isBarcodeSlot && f.enabled).length;
}

function getNonBarcodeFieldCount() {
  return state.fields.filter(f => !f.isBarcodeSlot && f.enabled).length;
}

function isValidForPrint() {
  // Check 1: Barcode column must be selected
  if (!state.barcodeCol) {
    return { valid: false, reason: "barcode_missing" };
  }

  // Check 2: At least 1 non-barcode field must be enabled
  if (getNonBarcodeFieldCount() === 0) {
    return { valid: false, reason: "no_fields" };
  }

  // Check 3: Copies per label must be > 0
  if (state.copiesPerLabel < 1) {
    return { valid: false, reason: "copies_invalid" };
  }

  // Check 4: At least 1 row must be selected for printing
  const selectedRows = getSelectedRenderableRows().filter(row => state.selectedForPrint.has(row));
  if (selectedRows.length === 0) {
    return { valid: false, reason: "no_rows" };
  }

  return { valid: true, reason: "" };
}

function updateValidationMessages() {
  const validation = isValidForPrint();

  // Update barcode validation message
  if (!state.barcodeCol) {
    barcodeValidationMsg.textContent = "Debe seleccionar un campo para el código de barras";
    barcodeValidationMsg.classList.remove("hidden");
  } else {
    barcodeValidationMsg.classList.add("hidden");
  }

  // Update fields validation message
  if (getNonBarcodeFieldCount() === 0) {
    fieldsValidationMsg.textContent = "Debe seleccionar al menos 1 campo de la etiqueta";
    fieldsValidationMsg.classList.remove("hidden");
  } else {
    fieldsValidationMsg.classList.add("hidden");
  }

  // Update copies validation message
  if (state.copiesPerLabel < 1) {
    copiesValidationMsg.textContent = "Las copias deben ser mínimo 1";
    copiesValidationMsg.classList.remove("hidden");
  } else {
    copiesValidationMsg.classList.add("hidden");
  }

  // Update print button state based on validation
  if (!validation.valid) {
    btnPrint.disabled = true;
  } else {
    updatePrintBtnLabel();
  }
}

async function renderPreview() {
  const rows = getSelectedRenderableRows();
  if (!rows.length) {
    previewArea.innerHTML = '<div class="empty-msg">No hay datos visibles para las filas seleccionadas. Revisa columna de código y campos habilitados.</div>';
    btnPrint.disabled = true;
    const el = document.getElementById("previewSelInfo");
    if (el) el.textContent = "";
    return;
  }

  // Show selected labels first to reduce mistakes in manual picking.
  const orderedRows = [
    ...rows.filter(row => state.selectedForPrint.has(row)),
    ...rows.filter(row => !state.selectedForPrint.has(row)),
  ];

  // Lazy load: only render first N labels for performance
  const visibleRows = orderedRows.slice(0, state.previewLimit);
  
  // Pre-fetch barcodes only for visible labels
  if (state.showBarcode && state.barcodeCol) {
    const codes = visibleRows.map(r => r[state.barcodeCol]);
    await fetchBarcodes(codes);
  }

  const z = state.zoom / 100;
  const wPx = mmToPx(state.labelW) * z;
  const hPx = mmToPx(state.labelH) * z;

  previewArea.innerHTML = "";

  // Show load more button if there are more rows
  if (rows.length > state.previewLimit) {
    const loadMoreInfo = document.createElement("div");
    loadMoreInfo.className = "load-more-info";
    loadMoreInfo.innerHTML = `
      <p>Mostrando ${state.previewLimit} de ${rows.length} etiquetas</p>
      <button class="btn btn-primary" id="btnLoadMore">Cargar más (${Math.min(50, rows.length - state.previewLimit)} etiquetas)</button>
      <button class="btn" id="btnLoadAll">Cargar todas</button>
    `;
    previewArea.appendChild(loadMoreInfo);
    
    document.getElementById("btnLoadMore")?.addEventListener("click", () => {
      state.previewLimit += 50;
      renderPreview();
    });
    document.getElementById("btnLoadAll")?.addEventListener("click", () => {
      state.previewLimit = rows.length;
      renderPreview();
    });
  }

  visibleRows.forEach((row) => {
    const rowNumber = state.rowNumbers.get(row) || (state.rows.indexOf(row) + 1);
    const isSelected = state.selectedForPrint.has(row);

    const wrapper = document.createElement("div");
    wrapper.className = "label-card-wrapper" + (isSelected ? " selected" : " deselected");
    wrapper.dataset.rowIdx = rowNumber;
    wrapper.title = "Clic para seleccionar / deseleccionar";

    // ─ top bar: checkbox + row number + quick-print button
    const topBar = document.createElement("div");
    topBar.className = "lc-topbar";

    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.className = "lc-chk";
    chk.checked = isSelected;
    chk.title = "Incluir en impresión";

    const rowLbl = document.createElement("span");
    rowLbl.className = "label-index";
    rowLbl.textContent = `Fila ${rowNumber}`;

    const copiesWrap = document.createElement("label");
    copiesWrap.className = "lc-copies";
    copiesWrap.title = "Copias para esta etiqueta";

    const copiesTxt = document.createElement("span");
    copiesTxt.textContent = "Copias";

    const copiesInput = document.createElement("input");
    copiesInput.type = "number";
    copiesInput.min = "1";
    copiesInput.max = "99";
    copiesInput.step = "1";
    copiesInput.className = "lc-copies-input";
    copiesInput.value = String(getRowCopies(row));
    copiesInput.addEventListener("click", e => e.stopPropagation());
    copiesInput.addEventListener("input", e => {
      setRowCopies(row, e.target.value);
      e.target.value = String(getRowCopies(row));
      updatePrintBtnLabel();
      updateSelInfo();
    });

    copiesWrap.appendChild(copiesTxt);
    copiesWrap.appendChild(copiesInput);

    const btnOne = document.createElement("button");
    btnOne.className = "btn-print-one";
    btnOne.title = "Imprimir solo esta etiqueta";
    btnOne.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`;
    btnOne.addEventListener("click", async e => {
      e.stopPropagation();
      await printRows([row]);
    });

    topBar.appendChild(chk);
    topBar.appendChild(rowLbl);
    topBar.appendChild(copiesWrap);
    topBar.appendChild(btnOne);
    wrapper.appendChild(topBar);

    // ─ label card
    const card = document.createElement("div");
    card.className = "label-card";
    card.style.width      = `${wPx}px`;
    card.style.height     = `${hPx}px`;
    card.style.padding    = `${mmToPx(state.labelPadding) * z}px`;
    card.style.fontFamily = state.fontFamily;
    
    // Apply rotation if set
    if (state.rotation) {
      card.style.transform = `rotate(${state.rotation}deg)`;
      // If rotated 90 or 270, the card dimensions visually swap
      // We keep container size but content rotates inside
    }
    
    card.appendChild(buildLabelContent(row, false));
    wrapper.appendChild(card);

    // ─ toggle selection
    const toggleSel = () => {
      if (state.selectedForPrint.has(row)) state.selectedForPrint.delete(row);
      else state.selectedForPrint.add(row);
      const sel = state.selectedForPrint.has(row);
      wrapper.classList.toggle("selected",   sel);
      wrapper.classList.toggle("deselected", !sel);
      chk.checked = sel;
      updatePrintBtnLabel();
      updateSelInfo();
    };
    wrapper.addEventListener("click", e => {
      if (e.target === btnOne || btnOne.contains(e.target)) return;
      if (e.target === chk) return;
      toggleSel();
    });
    chk.addEventListener("change", toggleSel);

    previewArea.appendChild(wrapper);
  });

  updatePrintBtnLabel();
  updateSelInfo();
  updateValidationMessages();
}

// ── Print ─────────────────────────────────────────────────────

async function printRows(rows) {
  if (!rows.length || state.isPrinting) return;
  // Expand per-row copies
  const expanded = [];
  rows.forEach(r => {
    const copies = getRowCopies(r);
    for (let c = 0; c < copies; c++) expanded.push(r);
  });

  if (expanded.length > FRONTEND_LIMITS.maxPrintLabels) {
    alert(`Demasiadas etiquetas para imprimir de una vez. Máximo ${FRONTEND_LIMITS.maxPrintLabels}.`);
    return;
  }

  if (state.showBarcode && state.barcodeCol) {
    await fetchBarcodes(expanded.map(r => r[state.barcodeCol]));
  }

  const labelsHtml = expanded.map(row => {
    const label = document.createElement("div");
    label.appendChild(buildLabelContent(row, true));
    return label.innerHTML;
  });

  const snapshot = buildPrintSnapshot(rows, labelsHtml);
  pushPrintHistoryEntry(snapshot);
  printSnapshot(snapshot);
}

async function doPrint() {
  const all  = getSelectedRenderableRows();
  const rows = all.filter(row => state.selectedForPrint.has(row));
  if (!rows.length) {
    alert("No hay etiquetas con contenido para imprimir.");
    return;
  }
  await printRows(rows);
}

// ── Fields List (draggable) ───────────────────────────────────

function buildFieldsList() {
  fieldsList.innerHTML = "";

  if (!state.fields.length) {
    fieldsList.innerHTML = '<p class="placeholder">Sin columnas — sube un Excel.</p>';
    return;
  }

  state.fields.forEach((f, idx) => {
    const item = document.createElement("div");
    item.className = "field-item";
    item.draggable = true;
    item.dataset.idx = idx;

    // ─ Row 1
    const row1 = document.createElement("div");
    row1.className = "fi-row1";

    if (f.isBarcodeSlot) {
      row1.innerHTML = `
        <span class="drag-handle" title="Arrastra para reordenar">⠿</span>
        <input type="checkbox" class="field-chk" data-idx="${idx}" ${f.enabled ? "checked" : ""} />
        <span class="field-label-static">Código de Barras</span>
        <span class="badge badge-barcode">▦ barcode</span>
      `;
    } else {
      row1.innerHTML = `
        <span class="drag-handle" title="Arrastra para reordenar">⠿</span>
        <input type="checkbox" class="field-chk" data-idx="${idx}" ${f.enabled ? "checked" : ""} />
        <input class="field-label-input" type="text" value="${escHtml(f.label)}" data-idx="${idx}" placeholder="Texto en etiqueta" />
        <span class="badge">${escHtml(f.col)}</span>
      `;
    }

    // ─ Row 2
    const row2 = document.createElement("div");
    row2.className = "fi-row2";

    if (f.isBarcodeSlot) {
      row2.innerHTML = `
        <div class="fi-align-group">
          <button class="fi-align-btn${f.align === "left"   ? " active" : ""}" data-idx="${idx}" data-align="left"   title="Izquierda">←</button>
          <button class="fi-align-btn${f.align === "center" ? " active" : ""}" data-idx="${idx}" data-align="center" title="Centro">≡</button>
          <button class="fi-align-btn${f.align === "right"  ? " active" : ""}" data-idx="${idx}" data-align="right"  title="Derecha">→</button>
        </div>
        <label class="fi-ctrl" title="Espacio superior antes del código de barras">
          <span class="fi-ctrl-lbl">Espacio</span>
          <input type="number" class="fi-pad" data-idx="${idx}" value="${f.paddingTop}" min="0" max="20" step="0.5" />
          <span class="fi-unit">mm</span>
        </label>
      `;
    } else {
      row2.innerHTML = `
        <label class="fi-ctrl" title="Tamaño de fuente (pt)">
          <span class="fi-ctrl-lbl">Fuente</span>
          <input type="number" class="fi-fontsize" data-idx="${idx}" value="${f.fontSize}" min="4" max="72" step="0.5" />
          <span class="fi-unit">pt</span>
        </label>
        <button class="fi-bold-btn${f.bold ? " active" : ""}" data-idx="${idx}" title="Negrita"><b>N</b></button>
        <button class="fi-wrap-btn${f.wrap ? " active" : ""}" data-idx="${idx}" title="Salto de línea automático">↵</button>
        <div class="fi-align-group">
          <button class="fi-align-btn${f.align === "left"   ? " active" : ""}" data-idx="${idx}" data-align="left"   title="Izquierda">←</button>
          <button class="fi-align-btn${f.align === "center" ? " active" : ""}" data-idx="${idx}" data-align="center" title="Centro">≡</button>
          <button class="fi-align-btn${f.align === "right"  ? " active" : ""}" data-idx="${idx}" data-align="right"  title="Derecha">→</button>
        </div>
        <label class="fi-ctrl" title="Espacio superior antes de este campo">
          <span class="fi-ctrl-lbl">Espacio</span>
          <input type="number" class="fi-pad" data-idx="${idx}" value="${f.paddingTop}" min="0" max="20" step="0.5" />
          <span class="fi-unit">mm</span>
        </label>
      `;
    }

    item.appendChild(row1);
    item.appendChild(row2);

    // ─ Checkbox (both types)
    row1.querySelector(".field-chk").addEventListener("change", e => {
      const i = +e.target.dataset.idx;
      state.fields[i].enabled = e.target.checked;
      if (state.fields[i].isBarcodeSlot) {
        state.showBarcode = e.target.checked;
        chkShowBarcode.checked = e.target.checked;
      }
      scheduleRender();
    });

    if (!f.isBarcodeSlot) {
      row1.querySelector(".field-label-input").addEventListener("input", e => {
        state.fields[+e.target.dataset.idx].label = e.target.value;
      });
    }

    // ─ Align + padding (both types)
    row2.querySelectorAll(".fi-align-btn").forEach(btn => {
      btn.addEventListener("click", e => {
        const i = +e.currentTarget.dataset.idx;
        state.fields[i].align = e.currentTarget.dataset.align;
        row2.querySelectorAll(".fi-align-btn").forEach(b => b.classList.remove("active"));
        e.currentTarget.classList.add("active");
        scheduleRender();
      });
    });
    row2.querySelector(".fi-pad").addEventListener("input", e => {
      state.fields[+e.target.dataset.idx].paddingTop = parseFloat(e.target.value) || 0;
      scheduleRender();
    });

    // ─ Text-field-only controls
    if (!f.isBarcodeSlot) {
      row2.querySelector(".fi-fontsize").addEventListener("input", e => {
        state.fields[+e.target.dataset.idx].fontSize = parseFloat(e.target.value) || 8;
        scheduleRender();
      });
      row2.querySelector(".fi-bold-btn").addEventListener("click", e => {
        const i = +e.currentTarget.dataset.idx;
        state.fields[i].bold = !state.fields[i].bold;
        e.currentTarget.classList.toggle("active", state.fields[i].bold);
        scheduleRender();
      });
      row2.querySelector(".fi-wrap-btn").addEventListener("click", e => {
        const i = +e.currentTarget.dataset.idx;
        state.fields[i].wrap = !state.fields[i].wrap;
        e.currentTarget.classList.toggle("active", state.fields[i].wrap);
        scheduleRender();
      });
    }

    // ─ Drag events
    item.addEventListener("dragstart", onDragStart);
    item.addEventListener("dragover",  onDragOver);
    item.addEventListener("drop",      onDrop);
    item.addEventListener("dragend",   onDragEnd);

    fieldsList.appendChild(item);
  });
}

// ── Drag-and-drop reorder ─────────────────────────────────────
let dragSrcIdx = null;

function onDragStart(e) {
  dragSrcIdx = +e.currentTarget.dataset.idx;
  e.currentTarget.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
}
function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
}
function onDrop(e) {
  e.preventDefault();
  const targetIdx = +e.currentTarget.dataset.idx;
  if (dragSrcIdx === null || dragSrcIdx === targetIdx) return;
  const moved = state.fields.splice(dragSrcIdx, 1)[0];
  state.fields.splice(targetIdx, 0, moved);
  buildFieldsList();
  renderPreview();
}
function onDragEnd(e) {
  e.currentTarget.classList.remove("dragging");
  dragSrcIdx = null;
}

// ── Row pick table ────────────────────────────────────────────

function buildRowPickTable() {
  rowPickTable.innerHTML = "";
  
  // Get search filter
  const searchTerm = rowPickSearch ? rowPickSearch.value.toLowerCase().trim() : "";

  const visibleEntries = state.rows
    .map((row, i) => ({ row, i }))
    .filter(({ row, i }) => {
      if (!searchTerm) return true;
      const rowNum = (i + 1).toString();
      const rowContent = state.headers.map(h => String(row[h] || "")).join(" ").toLowerCase();
      return rowNum.includes(searchTerm) || rowContent.includes(searchTerm);
    })
    .sort((a, b) => {
      const aSel = state.pickedRows.has(a.i) ? 0 : 1;
      const bSel = state.pickedRows.has(b.i) ? 0 : 1;
      if (aSel !== bSel) return aSel - bSel;
      return a.i - b.i;
    });

  visibleEntries.forEach(({ row, i }) => {
    const num = document.createElement("span");
    num.className = "row-num";
    num.textContent = i + 1;

    const preview = document.createElement("span");
    // Show first non-empty field as row label
    const firstVal = state.headers.map(h => row[h]).find(v => v && v !== "") || "";
    preview.textContent = firstVal;

    const div = document.createElement("div");
    div.className = "row-pick-row";

    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = state.pickedRows.has(i);
    chk.addEventListener("change", () => {
      if (chk.checked) state.pickedRows.add(i);
      else state.pickedRows.delete(i);
      scheduleRender();
    });

    div.appendChild(chk);
    div.appendChild(num);
    div.appendChild(preview);
    div.addEventListener("click", e => {
      if (e.target === chk) return;
      chk.checked = !chk.checked;
      chk.dispatchEvent(new Event("change"));
    });
    rowPickTable.appendChild(div);
  });
}

// ── After Excel load ──────────────────────────────────────────

function onExcelLoaded(headers, rows, sheets = [], selectedSheet = null) {
  state.headers = headers;
  state.rows    = rows;
  state.availableSheets = Array.isArray(sheets) ? sheets : [];
  state.sheetName = selectedSheet || null;
  state.barcodeCache = {};
  state.pickedRows = new Set();
  state.rowCopies = new WeakMap();
  rows.forEach(row => setRowCopies(row, state.copiesPerLabel));
  state.rowNumbers = new WeakMap();
  rows.forEach((row, idx) => state.rowNumbers.set(row, idx + 1));

  // Barcode column: auto-detect by header name and data density.
  state.barcodeCol = pickBestBarcodeColumn(headers, rows);
  selBarcodeCol.innerHTML = headers.map(h => `<option value="${escHtml(h)}">${escHtml(h)}</option>`).join("");
  selBarcodeCol.disabled = false;
  selBarcodeCol.value = state.barcodeCol || "";

  if (selSheetName) {
    if (!state.availableSheets.length) {
      selSheetName.innerHTML = '<option value="">- sin hojas detectadas -</option>';
      selSheetName.disabled = true;
    } else {
      selSheetName.innerHTML = state.availableSheets
        .map(name => `<option value="${escHtml(name)}">${escHtml(name)}</option>`)
        .join("");
      selSheetName.disabled = false;
      if (state.sheetName && state.availableSheets.includes(state.sheetName)) {
        selSheetName.value = state.sheetName;
      } else {
        selSheetName.value = state.availableSheets[0];
        state.sheetName = selSheetName.value;
      }
    }
  }

  // Fields list — barcode slot first, then all Excel columns
  state.fields = [
    {
      col: state.barcodeCol,
      label: "Código de Barras",
      enabled: true,
      isBarcodeSlot: true,
      fontSize: 8, bold: false,
      align: "center",
      paddingTop: 0,
      wrap: false,
    },
    ...headers.map((h, i) => ({
      col: h,
      label: h,
      enabled: i < 2,
      isName: i === 1,
      fontSize: i === 1 ? 8 : 7,
      bold:     i === 1,
      align:    "center",
      paddingTop: 0,
      wrap: i === 1,
    }))
  ];
  buildFieldsList();

  // Row counts
  rowCountHint.textContent = `${rows.length} fila(s) encontradas — se imprimirán todas.`;
  rangeTo.value = rows.length;
  state.rangeFrom = 1;
  state.rangeTo   = rows.length;
  state.selectedForPrint = new Set(rows);
  state.previewLimit = 50; // Reset limit on new file
  buildRowPickTable();

  renderPreview();
}

// ── Excel file upload ─────────────────────────────────────────

async function uploadFile(file, options = {}) {
  const allowedTypes = /\.(xlsx|xls|xlsm)$/i;
  if (!allowedTypes.test(file?.name || "")) {
    fileInfo.textContent = "⚠️ Error: tipo de archivo no permitido";
    fileInfo.classList.remove("hidden");
    return;
  }
  if ((file?.size || 0) > FRONTEND_LIMITS.maxUploadBytes) {
    fileInfo.textContent = "⚠️ Error: el archivo supera el límite de 50 MB";
    fileInfo.classList.remove("hidden");
    return;
  }

  const resetSheet = Boolean(options.resetSheet);
  if (resetSheet) {
    state.sheetName = null;
    state.availableSheets = [];
    if (selSheetName) {
      selSheetName.innerHTML = '<option value="">- se detecta al subir el Excel -</option>';
      selSheetName.disabled = true;
    }
  }

  const fd = new FormData();
  fd.append("file", file);
  fd.append("header_row", state.headerRow);
  if (state.sheetName) {
    fd.append("sheet_name", state.sheetName);
  }

  fileInfo.textContent = "Procesando…";
  fileInfo.classList.remove("hidden");

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 sec timeout
    
    const res = await fetch("/upload", {
      method: "POST",
      body: fd,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    
    let data;
    try {
      data = await res.json();
    } catch (parseErr) {
      console.error("JSON parse error:", parseErr, "Response status:", res.status);
      data = { error: `Error del servidor (${res.status}): no se pudo leer la respuesta` };
    }

    if (!res.ok || data.error) {
      const errorMsg = data.error || res.statusText || `Error HTTP ${res.status}`;
      fileInfo.textContent = `⚠️ Error: ${errorMsg}`;
      console.error("Upload failed:", { status: res.status, error: data.error, message: errorMsg });
      return;
    }

    state.currentFile = file;
    const selectedSheet = data.selected_sheet || null;
    fileInfo.textContent = `✅ ${file.name}  —  Hoja: ${selectedSheet || "(predeterminada)"}  —  ${data.rows.length} filas, ${data.headers.length} columnas (encabezado en fila ${state.headerRow})`;
    onExcelLoaded(data.headers, data.rows, data.sheets || [], selectedSheet);
  } catch (e) {
    const errMsg = e.name === "AbortError" ? "Tiempo límite excedido (30s)" : e.message;
    fileInfo.textContent = `⚠️ Error: ${errMsg}`;
    console.error("Upload network error:", { name: e.name, message: e.message });
  }
}

// ── Escape HTML helper ────────────────────────────────────────
function escHtml(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

// ── Show Message helper ───────────────────────────────────────
function showMessage(message, type = "info") {
  // Simple alert for now - can be upgraded to toast notifications
  const emoji = type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️";
  console.log(`${emoji} ${message}`);
  
  // Create temporary toast notification
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = `${emoji} ${message}`;
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === "success" ? "#10b981" : type === "error" ? "#ef4444" : "#3b82f6"};
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    z-index: 10000;
    animation: slideIn 0.3s ease;
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = "slideOut 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function loadPrintHistory() {
  try {
    const raw = localStorage.getItem(PRINT_HISTORY_KEY);
    if (!raw) {
      state.printHistory = [];
      return;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      state.printHistory = [];
      return;
    }
    state.printHistory = parsed.filter(item => item && Array.isArray(item.labels));
  } catch (err) {
    console.warn("No se pudo leer el historial de impresión", err);
    state.printHistory = [];
  }
}

function savePrintHistory() {
  try {
    localStorage.setItem(PRINT_HISTORY_KEY, JSON.stringify(state.printHistory));
  } catch (err) {
    console.warn("No se pudo guardar historial de impresión", err);
  }
}

function formatHistoryDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Fecha desconocida";
  return date.toLocaleString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderPrintHistory() {
  if (!printHistoryList) return;

  if (!state.printHistory.length) {
    printHistoryList.innerHTML = '<p class="placeholder">Todavia no hay impresiones registradas.</p>';
    return;
  }

  printHistoryList.innerHTML = state.printHistory.map(entry => {
    const w = Number(entry.labelW) || 50.8;
    const h = Number(entry.labelH) || 25.4;
    const size = `${w}x${h} mm`;
    const source = entry.sourceFile ? escHtml(entry.sourceFile) : "Trabajo manual";
    const sheet = entry.sheetName ? ` - Hoja: ${escHtml(entry.sheetName)}` : "";
    return `
      <article class="history-item">
        <div class="history-item-head">
          <strong>${formatHistoryDate(entry.createdAt)}</strong>
          <span>${escHtml(size)}</span>
        </div>
        <div class="history-item-meta">${source}${sheet}</div>
        <div class="history-item-meta">${entry.rowsCount || 0} etiqueta(s) base / ${entry.totalCopies || entry.labels.length} copia(s) impresas</div>
        <div class="history-item-actions">
          <button class="btn-pick-action" type="button" data-action="detail" data-id="${escHtml(entry.id)}">Ver detalle</button>
          <button class="btn-pick-action" type="button" data-action="reprint" data-id="${escHtml(entry.id)}">Reimprimir</button>
          <button class="btn-pick-action" type="button" data-action="remove" data-id="${escHtml(entry.id)}">Eliminar</button>
        </div>
      </article>
    `;
  }).join("");
}

function pushPrintHistoryEntry(entry) {
  state.printHistory.unshift(entry);
  if (state.printHistory.length > FRONTEND_LIMITS.maxPrintHistoryEntries) {
    state.printHistory = state.printHistory.slice(0, FRONTEND_LIMITS.maxPrintHistoryEntries);
  }
  savePrintHistory();
  renderPrintHistory();
}

function removePrintHistoryEntry(entryId) {
  state.printHistory = state.printHistory.filter(entry => entry.id !== entryId);
  savePrintHistory();
  renderPrintHistory();
}

function clearPrintHistory() {
  state.printHistory = [];
  savePrintHistory();
  renderPrintHistory();
}

// ── Configuration Persistence ─────────────────────────────────

function saveConfig() {
  try {
    const config = {
      labelW: state.labelW,
      labelH: state.labelH,
      fontFamily: state.fontFamily,
      barcodeType: state.barcodeType,
      rotation: state.rotation,
      labelPadding: state.labelPadding,
      barcodeHeight: state.barcodeHeight,
      barcodeWidth: state.barcodeWidth,
      barcodeAutoFit: state.barcodeAutoFit,
      showBarcodeText: state.showBarcodeText,
    };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn("No se pudo guardar configuración", err);
  }
}

function loadConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return;
    const config = JSON.parse(raw);
    if (config.labelW) state.labelW = config.labelW;
    if (config.labelH) state.labelH = config.labelH;
    if (config.fontFamily) state.fontFamily = config.fontFamily;
    if (config.barcodeType) state.barcodeType = config.barcodeType;
    if (config.rotation !== undefined) state.rotation = config.rotation;
    if (config.labelPadding !== undefined) state.labelPadding = config.labelPadding;
    if (config.barcodeHeight !== undefined) state.barcodeHeight = config.barcodeHeight;
    if (config.barcodeWidth !== undefined) state.barcodeWidth = config.barcodeWidth;
    if (config.barcodeAutoFit !== undefined) state.barcodeAutoFit = config.barcodeAutoFit;
    if (config.showBarcodeText !== undefined) state.showBarcodeText = config.showBarcodeText;
  } catch (err) {
    console.warn("No se pudo cargar configuración", err);
  }
}

// ── Dark Mode ─────────────────────────────────────────────────

function loadDarkMode() {
  try {
    const saved = localStorage.getItem("etiquetar.darkMode");
    state.darkMode = saved === "true";
    applyDarkMode();
  } catch (err) {
    console.warn("No se pudo cargar preferencia de modo oscuro", err);
  }
}

function toggleDarkMode() {
  state.darkMode = !state.darkMode;
  try {
    localStorage.setItem("etiquetar.darkMode", state.darkMode);
  } catch (err) {
    console.warn("No se pudo guardar preferencia de modo oscuro", err);
  }
  applyDarkMode();
}

function applyDarkMode() {
  if (state.darkMode) {
    document.body.classList.add("dark-mode");
    if (btnDarkMode) btnDarkMode.textContent = "☀️ Modo Claro";
  } else {
    document.body.classList.remove("dark-mode");
    if (btnDarkMode) btnDarkMode.textContent = "🌙 Modo Oscuro";
  }
}

// ── Templates ─────────────────────────────────────────────────

function loadTemplates() {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return;
    state.templates = JSON.parse(raw);
  } catch (err) {
    console.warn("No se pudo cargar plantillas", err);
    state.templates = [];
  }
}

function saveTemplates() {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(state.templates));
  } catch (err) {
    console.warn("No se pudo guardar plantillas", err);
  }
}

function saveTemplate() {
  const name = templateName?.value.trim();
  if (!name) {
    alert("Por favor ingrese un nombre para la plantilla");
    return;
  }

  if (state.templates.length >= FRONTEND_LIMITS.maxTemplates) {
    alert(`Máximo ${FRONTEND_LIMITS.maxTemplates} plantillas permitidas`);
    return;
  }

  const template = {
    id: Date.now().toString(),
    name,
    labelW: state.labelW,
    labelH: state.labelH,
    fontFamily: state.fontFamily,
    barcodeType: state.barcodeType,
    rotation: state.rotation,
    labelPadding: state.labelPadding,
    barcodeHeight: state.barcodeHeight,
    barcodeWidth: state.barcodeWidth,
    barcodeAutoFit: state.barcodeAutoFit,
    showBarcode: state.showBarcode,
    showBarcodeText: state.showBarcodeText,
    fields: state.fields.map(f => ({...f})), // deep copy
    barcodeCol: state.barcodeCol,
  };

  state.templates.push(template);
  saveTemplates();
  renderTemplates();
  templateName.value = "";
  showMessage("Plantilla guardada: " + name, "success");
}

function loadTemplate(templateId) {
  const template = state.templates.find(t => t.id === templateId);
  if (!template) return;

  state.labelW = template.labelW;
  state.labelH = template.labelH;
  state.fontFamily = template.fontFamily || "system-ui, sans-serif";
  state.barcodeType = template.barcodeType || "code128";
  state.rotation = template.rotation || 0;
  state.labelPadding = template.labelPadding || 1.5;
  state.barcodeHeight = template.barcodeHeight || 12;
  state.barcodeWidth = template.barcodeWidth || 1.0;
  state.barcodeAutoFit = template.barcodeAutoFit !== false;
  state.showBarcode = template.showBarcode !== false;
  state.showBarcodeText = template.showBarcodeText || false;
  state.fields = template.fields ? template.fields.map(f => ({...f})) : [];
  state.barcodeCol = template.barcodeCol;

  // Update UI
  if (customW) customW.value = state.labelW;
  if (customH) customH.value = state.labelH;
  if (selFontFamily) selFontFamily.value = state.fontFamily;
  if (selBarcodeType) selBarcodeType.value = state.barcodeType;
  if (selRotation) selRotation.value = state.rotation;
  if (inputLabelPadding) inputLabelPadding.value = state.labelPadding;
  if (slBarcodeHeight) slBarcodeHeight.value = state.barcodeHeight;
  if (slBarcodeWidth) slBarcodeWidth.value = state.barcodeWidth;
  if (chkBarcodeAutoFit) chkBarcodeAutoFit.checked = state.barcodeAutoFit;
  if (chkShowBarcode) chkShowBarcode.checked = state.showBarcode;
  if (chkShowBarcodeText) chkShowBarcodeText.checked = state.showBarcodeText;
  if (valBarcodeHeight) valBarcodeHeight.textContent = state.barcodeHeight + " mm";
  if (valBarcodeWidth) valBarcodeWidth.textContent = state.barcodeWidth.toFixed(1) + "×";

  renderFieldsList();
  invalidateBarcodeCache();
  scheduleRender();
  showMessage("Plantilla cargada: " + template.name, "success");
}

function deleteTemplate(templateId) {
  const template = state.templates.find(t => t.id === templateId);
  if (!template) return;
  
  if (!confirm(`¿Eliminar plantilla "${template.name}"?`)) return;

  state.templates = state.templates.filter(t => t.id !== templateId);
  saveTemplates();
  renderTemplates();
  showMessage("Plantilla eliminada", "info");
}

function renderTemplates() {
  if (!templatesList) return;

  if (!state.templates.length) {
    templatesList.innerHTML = '<p class="placeholder">No hay plantillas guardadas</p>';
    return;
  }

  templatesList.innerHTML = state.templates.map(t => {
    const w = Number(t.labelW) || 50.8;
    const h = Number(t.labelH) || 25.4;
    const size = `${w}x${h} mm`;
    return `
      <article class="template-item">
        <div class="template-item-head">
          <strong>${escHtml(t.name)}</strong>
          <span>${escHtml(size)}</span>
        </div>
        <div class="template-item-meta">${escHtml(t.barcodeType || "code128")} | Rotación: ${t.rotation || 0}°</div>
        <div class="template-item-actions">
          <button class="btn-pick-action" type="button" data-action="load-template" data-id="${escHtml(t.id)}">Cargar</button>
          <button class="btn-pick-action" type="button" data-action="delete-template" data-id="${escHtml(t.id)}">Eliminar</button>
        </div>
      </article>
    `;
  }).join("");
}

// ── History Search ────────────────────────────────────────────

function filterPrintHistory(searchTerm) {
  if (!printHistoryList) return;

  const term = searchTerm.toLowerCase().trim();
  
  if (!term) {
    renderPrintHistory();
    return;
  }

  const filtered = state.printHistory.filter(entry => {
    const date = formatHistoryDate(entry.createdAt).toLowerCase();
    const source = (entry.sourceFile || "").toLowerCase();
    const sheet = (entry.sheetName || "").toLowerCase();
    return date.includes(term) || source.includes(term) || sheet.includes(term);
  });

  if (!filtered.length) {
    printHistoryList.innerHTML = '<p class="placeholder">No se encontraron resultados</p>';
    return;
  }

  printHistoryList.innerHTML = filtered.map(entry => {
    const w = Number(entry.labelW) || 50.8;
    const h = Number(entry.labelH) || 25.4;
    const size = `${w}x${h} mm`;
    const source = entry.sourceFile ? escHtml(entry.sourceFile) : "Trabajo manual";
    const sheet = entry.sheetName ? ` - Hoja: ${escHtml(entry.sheetName)}` : "";
    return `
      <article class="history-item">
        <div class="history-item-head">
          <strong>${formatHistoryDate(entry.createdAt)}</strong>
          <span>${escHtml(size)}</span>
        </div>
        <div class="history-item-meta">${source}${sheet}</div>
        <div class="history-item-meta">${entry.rowsCount || 0} etiqueta(s) base / ${entry.totalCopies || entry.labels.length} copia(s) impresas</div>
        <div class="history-item-actions">
          <button class="btn-pick-action" type="button" data-action="detail" data-id="${escHtml(entry.id)}">Ver detalle</button>
          <button class="btn-pick-action" type="button" data-action="reprint" data-id="${escHtml(entry.id)}">Reimprimir</button>
          <button class="btn-pick-action" type="button" data-action="remove" data-id="${escHtml(entry.id)}">Eliminar</button>
        </div>
      </article>
    `;
  }).join("");
}

function ensurePrintPageStyle(labelW, labelH) {
  let pageStyle = document.getElementById("__printPageStyle");
  if (!pageStyle) {
    pageStyle = document.createElement("style");
    pageStyle.id = "__printPageStyle";
    document.head.appendChild(pageStyle);
  }
  pageStyle.textContent = `
    @page { size: ${labelW}mm ${labelH}mm; margin: 0; }
    @media print {
      html, body {
        width: ${labelW}mm;
        min-width: ${labelW}mm;
        max-width: ${labelW}mm;
      }
      #printRoot {
        width: ${labelW}mm;
        min-width: ${labelW}mm;
        max-width: ${labelW}mm;
        margin: 0;
        padding: 0;
      }
      .print-label {
        width: ${labelW}mm !important;
        height: ${labelH}mm !important;
        margin: 0 !important;
      }
    }
  `;
}

function shrinkPrintTexts() {
  const MIN_PT = 1.5;
  printRoot.style.display = "block";
  printRoot.style.position = "absolute";
  printRoot.style.visibility = "hidden";
  printRoot.style.left = "-9999px";
  printRoot.style.top = "0";

  printRoot.querySelectorAll(".print-label").forEach(label => {
    if (!label.getBoundingClientRect().height) return;

    label.querySelectorAll(".label-text-wrap").forEach(el => {
      let size = Number.parseFloat(el.style.fontSize);
      if (!size || size <= MIN_PT) return;

      el.style.overflow = "hidden";
      while (size > MIN_PT && el.scrollHeight > el.clientHeight + 1) {
        size = Math.max(size * 0.88, MIN_PT);
        el.style.fontSize = `${size}pt`;
      }
    });
  });

  printRoot.style.display = "";
  printRoot.style.position = "";
  printRoot.style.visibility = "";
  printRoot.style.left = "";
  printRoot.style.top = "";
}

function printSnapshot(snapshot) {
  const labels = Array.isArray(snapshot?.labels) ? snapshot.labels : [];
  if (!labels.length || state.isPrinting) return;

  const labelW = Number(snapshot.labelW) || state.labelW;
  const labelH = Number(snapshot.labelH) || state.labelH;
  const labelPadding = Number(snapshot.labelPadding);
  const padding = Number.isFinite(labelPadding) ? labelPadding : state.labelPadding;
  const fontFamily = snapshot.fontFamily || "system-ui, sans-serif";
  const rotation = snapshot.rotation !== undefined ? snapshot.rotation : 0;

  state.isPrinting = true;
  btnPrint.disabled = true;

  try {
    ensurePrintPageStyle(labelW, labelH);

    printRoot.innerHTML = "";
    labels.forEach(html => {
      const label = document.createElement("div");
      label.className = "print-label label-card";
      label.style.width = `${labelW}mm`;
      label.style.height = `${labelH}mm`;
      label.style.padding = `${padding}mm`;
      label.style.fontFamily = fontFamily;
      label.style.color = "#111827";
      label.style.gap = "0.5mm";

      if (rotation) {
        label.style.transform = `rotate(${rotation}deg)`;
      }

      label.innerHTML = html;
      printRoot.appendChild(label);
    });

    shrinkPrintTexts();

    window.print();
  } finally {
    state.isPrinting = false;
    updateValidationMessages();
  }
}

function buildPrintSnapshot(rows, labelsHtml) {
  return {
    id: `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    sourceFile: state.currentFile?.name || null,
    sheetName: state.sheetName || null,
    labelW: state.labelW,
    labelH: state.labelH,
    labelPadding: state.labelPadding,
    fontFamily: state.fontFamily,
    rotation: state.rotation,
    barcodeType: state.barcodeType,
    rowsCount: rows.length,
    totalCopies: labelsHtml.length,
    labels: labelsHtml,
  };
}

function reprintHistoryEntry(entryId) {
  const entry = state.printHistory.find(item => item.id === entryId);
  if (!entry) {
    alert("No se encontro el registro en historial.");
    return;
  }
  printSnapshot(entry);
}

function closeHistoryDetail() {
  if (!historyDetailModal) return;
  historyDetailModal.classList.add("hidden");
  state.activeHistoryEntryId = null;
}

function openHistoryDetail(entryId) {
  const entry = state.printHistory.find(item => item.id === entryId);
  if (!entry || !historyDetailModal || !historyDetailBody) {
    alert("No se encontro el detalle solicitado.");
    return;
  }

  const total = Array.isArray(entry.labels) ? entry.labels.length : 0;
  const toShow = Math.min(24, total);
  state.activeHistoryEntryId = entry.id;

  if (historyDetailTitle) {
    historyDetailTitle.textContent = `Detalle de impresion (${formatHistoryDate(entry.createdAt)})`;
  }

  if (historyDetailMeta) {
    const source = entry.sourceFile || "Trabajo manual";
    const sheet = entry.sheetName ? ` | Hoja: ${entry.sheetName}` : "";
    historyDetailMeta.textContent = `${source}${sheet} | ${entry.rowsCount || 0} etiquetas base | ${entry.totalCopies || total} copias`;
  }

  historyDetailBody.innerHTML = "";
  const labelW = Number(entry.labelW) || 50.8;
  const labelH = Number(entry.labelH) || 25.4;
  const aspect = Math.max(0.3, Math.min(3.2, labelH / labelW));

  (entry.labels || []).slice(0, toShow).forEach((html, idx) => {
    const card = document.createElement("article");
    card.className = "history-detail-item";

    const badge = document.createElement("div");
    badge.className = "history-detail-badge";
    badge.textContent = `Etiqueta ${idx + 1}`;

    const preview = document.createElement("div");
    preview.className = "history-detail-preview";
    preview.style.aspectRatio = `1 / ${aspect}`;

    const content = document.createElement("div");
    content.className = "history-detail-preview-content";
    content.innerHTML = html;

    preview.appendChild(content);
    card.appendChild(badge);
    card.appendChild(preview);
    historyDetailBody.appendChild(card);
  });

  if (total > toShow) {
    const more = document.createElement("p");
    more.className = "hint";
    more.textContent = `Mostrando ${toShow} de ${total} etiquetas de este trabajo.`;
    historyDetailBody.appendChild(more);
  }

  historyDetailModal.classList.remove("hidden");
}

// ── EVENT LISTENERS ───────────────────────────────────────────

// Dropzone click
dropzone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (file) uploadFile(file, { resetSheet: true });
});

// Drag & drop file
dropzone.addEventListener("dragover", e => { e.preventDefault(); dropzone.classList.add("dragover"); });
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", e => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  const file = e.dataTransfer.files[0];
  if (file) uploadFile(file, { resetSheet: true });
});

if (selSheetName) {
  selSheetName.addEventListener("change", () => {
    state.sheetName = selSheetName.value || null;
    if (state.currentFile) {
      uploadFile(state.currentFile);
    }
  });
}

// Size preset buttons — presets fill the inputs; inputs are always editable
document.querySelectorAll(".size-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".size-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    // "Personalizado" button — just keep whatever is in the inputs
    if (btn.id === "btnCustomSize") {
      state.labelW = parseFloat(customW.value) || state.labelW;
      state.labelH = parseFloat(customH.value) || state.labelH;
      customW.value = state.labelW;
      customH.value = state.labelH;
      customW.focus();
    } else {
      state.labelW = parseFloat(btn.dataset.w);
      state.labelH = parseFloat(btn.dataset.h);
      customW.value = state.labelW;
      customH.value = state.labelH;
    }

    sizeLabel.textContent = `${state.labelW} × ${state.labelH} mm`;
    invalidateBarcodeCache();
    renderPreview();
  });
});

customW.addEventListener("input", () => {
  state.labelW = clampNumber(customW.value, 10, 300, 50.8);
  customW.value = state.labelW;
  sizeLabel.textContent = `${state.labelW} × ${state.labelH} mm`;
  document.querySelectorAll(".size-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("btnCustomSize").classList.add("active");
  invalidateBarcodeCache();
  renderPreview();
});
customH.addEventListener("input", () => {
  state.labelH = clampNumber(customH.value, 10, 300, 25.4);
  customH.value = state.labelH;
  sizeLabel.textContent = `${state.labelW} × ${state.labelH} mm`;
  document.querySelectorAll(".size-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("btnCustomSize").classList.add("active");
  invalidateBarcodeCache();
  renderPreview();
});

// Barcode column selector
selBarcodeCol.addEventListener("change", () => {
  state.barcodeCol = selBarcodeCol.value;
  const slot = state.fields.find(f => f.isBarcodeSlot);
  if (slot) slot.col = state.barcodeCol;
  invalidateBarcodeCache();
  renderPreview();
});

// Show barcode toggles
chkShowBarcode.addEventListener("change", () => {
  state.showBarcode = chkShowBarcode.checked;
  const slot = state.fields.find(f => f.isBarcodeSlot);
  if (slot) { slot.enabled = chkShowBarcode.checked; buildFieldsList(); }
  renderPreview();
});

chkShowBarcodeText.addEventListener("change", () => {
  state.showBarcodeText = chkShowBarcodeText.checked;
  invalidateBarcodeCache();
  renderPreview();
});

// Barcode auto-fit
chkBarcodeAutoFit.addEventListener("change", () => {
  state.barcodeAutoFit = chkBarcodeAutoFit.checked;
  barcodeSliders.classList.toggle("sliders-disabled", state.barcodeAutoFit);
  renderPreview();
});

// Row mode tabs
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.rowMode = btn.dataset.mode;

    document.getElementById("rowModeAll").classList.toggle("hidden",   state.rowMode !== "all");
    document.getElementById("rowModeRange").classList.toggle("hidden", state.rowMode !== "range");
    document.getElementById("rowModePick").classList.toggle("hidden",  state.rowMode !== "pick");
    renderPreview();
  });
});

rangeFrom.addEventListener("input", () => {
  state.rangeFrom = Math.max(1, parseInt(rangeFrom.value, 10) || 1);
  rangeFrom.value = state.rangeFrom;
  scheduleRender();
});
rangeTo.addEventListener("input", () => {
  state.rangeTo = Math.max(1, parseInt(rangeTo.value, 10) || 1);
  rangeTo.value = state.rangeTo;
  scheduleRender();
});

// Zoom
zoomSlider.addEventListener("input", () => {
  state.zoom = +zoomSlider.value;
  zoomVal.textContent = `${state.zoom}%`;
  scheduleRender();
});

// Print button
btnPrint.addEventListener("click", doPrint);

// Barcode height slider
slBarcodeHeight.addEventListener("input", () => {
  state.barcodeHeight = +slBarcodeHeight.value;
  valBarcodeHeight.textContent = `${state.barcodeHeight} mm`;
  invalidateBarcodeCache();
  scheduleRender();
});

// Barcode width slider
slBarcodeWidth.addEventListener("input", () => {
  state.barcodeWidth = parseFloat(slBarcodeWidth.value);
  valBarcodeWidth.textContent = state.barcodeWidth.toFixed(1);
  invalidateBarcodeCache();
  scheduleRender();
});

// Header row change — re-parse the stored file
headerRowInput.addEventListener("change", () => {
  const val = parseInt(headerRowInput.value) || 1;
  state.headerRow = Math.max(1, val);
  headerRowInput.value = state.headerRow;
  if (state.currentFile) {
    uploadFile(state.currentFile);
  }
});

// Label padding
inputLabelPadding.addEventListener("input", () => {
  state.labelPadding = clampNumber(inputLabelPadding.value, 0, 20, 0);
  inputLabelPadding.value = state.labelPadding;
  scheduleRender();
});

// Font family
selFontFamily.addEventListener("change", () => {
  state.fontFamily = selFontFamily.value;
  scheduleRender();
});

// Copies per label
inputCopiesPerLabel.addEventListener("input", () => {
  let val = parseInt(inputCopiesPerLabel.value) || 1;
  val = Math.max(1, Math.min(99, val)); // Enforce range [1, 99]
  state.copiesPerLabel = val;
  inputCopiesPerLabel.value = val; // Correct the input if needed
  state.rows.forEach(row => setRowCopies(row, state.copiesPerLabel));
  scheduleRender();
});

inputCopiesPerLabel.addEventListener("change", () => {
  let val = parseInt(inputCopiesPerLabel.value) || 1;
  val = Math.max(1, Math.min(99, val)); // Enforce range [1, 99]
  state.copiesPerLabel = val;
  inputCopiesPerLabel.value = val; // Correct the input if needed
  updateValidationMessages();
});
// Menu toggle for mobile
const btnMenuToggle = document.getElementById("btnMenuToggle");
const panel = document.getElementById("panel");

if (btnMenuToggle) {
  btnMenuToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    panel.classList.toggle("menu-open");
  });

  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (window.innerWidth > 768) return;
    if (!panel.classList.contains("menu-open")) return;
    if (e.target.closest("#panel")) return;
    if (e.target.closest("#btnMenuToggle")) return;
    panel.classList.remove("menu-open");
  });
}

// Row pick search filter
if (rowPickSearch) {
  rowPickSearch.addEventListener("input", () => {
    buildRowPickTable();
  });
}

// Row pick all/none buttons
if (btnPickAll) {
  btnPickAll.addEventListener("click", () => {
    state.rows.forEach((_, i) => state.pickedRows.add(i));
    buildRowPickTable();
    scheduleRender();
  });
}

if (btnPickNone) {
  btnPickNone.addEventListener("click", () => {
    state.pickedRows.clear();
    buildRowPickTable();
    scheduleRender();
  });
}

const btnSelAll = document.getElementById("btnSelAll");
const btnSelNone = document.getElementById("btnSelNone");

if (btnSelAll) {
  btnSelAll.addEventListener("click", () => {
    const rows = getSelectedRows();
    state.selectedForPrint = new Set(rows);
    renderPreview();
  });
}

if (btnSelNone) {
  btnSelNone.addEventListener("click", () => {
    state.selectedForPrint = new Set();
    renderPreview();
  });
}

if (printHistoryList) {
  printHistoryList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const entryId = button.dataset.id;
    if (!entryId) return;

    if (action === "detail") {
      openHistoryDetail(entryId);
      return;
    }

    if (action === "reprint") {
      reprintHistoryEntry(entryId);
      return;
    }

    if (action === "remove") {
      removePrintHistoryEntry(entryId);
    }
  });
}

if (btnClearHistory) {
  btnClearHistory.addEventListener("click", () => {
    if (!state.printHistory.length) return;
    if (!confirm("Se eliminara todo el historial de impresion. Deseas continuar?")) return;
    clearPrintHistory();
  });
}

if (btnHistoryDetailClose) {
  btnHistoryDetailClose.addEventListener("click", closeHistoryDetail);
}

if (btnHistoryDetailPrint) {
  btnHistoryDetailPrint.addEventListener("click", () => {
    if (!state.activeHistoryEntryId) return;
    reprintHistoryEntry(state.activeHistoryEntryId);
  });
}

if (historyDetailModal) {
  historyDetailModal.addEventListener("click", event => {
    if (event.target === historyDetailModal) closeHistoryDetail();
  });
}

window.addEventListener("keydown", event => {
  if (event.key === "Escape" && historyDetailModal && !historyDetailModal.classList.contains("hidden")) {
    closeHistoryDetail();
  }
});

// NEW EVENT LISTENERS ──────────────────────────────────────────

// Barcode type selector
if (selBarcodeType) {
  selBarcodeType.addEventListener("change", () => {
    state.barcodeType = selBarcodeType.value;
    invalidateBarcodeCache();
    scheduleRender();
    saveConfig();
  });
}

// Rotation selector
if (selRotation) {
  selRotation.addEventListener("change", () => {
    state.rotation = parseInt(selRotation.value) || 0;
    scheduleRender();
    saveConfig();
  });
}

// Dark mode toggle
if (btnDarkMode) {
  btnDarkMode.addEventListener("click", () => {
    toggleDarkMode();
  });
}

// Template save
if (btnSaveTemplate) {
  btnSaveTemplate.addEventListener("click", () => {
    saveTemplate();
  });
}

// Template name input (Enter key)
if (templateName) {
  templateName.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveTemplate();
    }
  });
}

// Templates list actions
if (templatesList) {
  templatesList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const templateId = button.dataset.id;
    if (!templateId) return;

    if (action === "load-template") {
      loadTemplate(templateId);
    } else if (action === "delete-template") {
      deleteTemplate(templateId);
    }
  });
}

// History search
if (historySearch) {
  historySearch.addEventListener("input", () => {
    filterPrintHistory(historySearch.value);
  });
}

// Keyboard shortcuts
window.addEventListener("keydown", event => {
  // Ctrl+P: Print
  if (event.ctrlKey && event.key === "p") {
    event.preventDefault();
    if (btnPrint && !btnPrint.disabled) {
      doPrint();
    }
  }
  
  // Ctrl+S: Save template
  if (event.ctrlKey && event.key === "s") {
    event.preventDefault();
    if (templateName) {
      templateName.focus();
    }
  }
  
  // Ctrl+F: Focus history search
  if (event.ctrlKey && event.key === "f") {
    if (historySearch && document.activeElement !== historySearch) {
      event.preventDefault();
      historySearch.focus();
      historySearch.select();
    }
  }
});

// Load persisted data on init
loadPrintHistory();
loadConfig();
loadDarkMode();
loadTemplates();

// Apply loaded config to UI
if (customW) customW.value = state.labelW;
if (customH) customH.value = state.labelH;
if (selFontFamily) selFontFamily.value = state.fontFamily;
if (selBarcodeType) selBarcodeType.value = state.barcodeType;
if (selRotation) selRotation.value = state.rotation;
if (inputLabelPadding) inputLabelPadding.value = state.labelPadding;
if (slBarcodeHeight) slBarcodeHeight.value = state.barcodeHeight;
if (slBarcodeWidth) slBarcodeWidth.value = state.barcodeWidth;
if (chkBarcodeAutoFit) chkBarcodeAutoFit.checked = state.barcodeAutoFit;
if (chkShowBarcodeText) chkShowBarcodeText.checked = state.showBarcodeText;
if (valBarcodeHeight) valBarcodeHeight.textContent = state.barcodeHeight + " mm";
if (valBarcodeWidth) valBarcodeWidth.textContent = state.barcodeWidth.toFixed(1) + "×";

renderPrintHistory();
renderTemplates();

if (window.lucide && typeof window.lucide.createIcons === "function") {
  window.lucide.createIcons();
}

window.addEventListener("unhandledrejection", event => {
  console.error("Unhandled promise rejection:", event.reason);
});

window.addEventListener("error", event => {
  console.error("Unhandled UI error:", event.error || event.message);
});