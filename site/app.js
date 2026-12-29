"use strict";

const get = selector => document.querySelector(selector);
const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" });
let table;
const emptyGrid = get("#grid").cloneNode(true);
const onlySelected = get("#onlySelected");

const columnButton = get("#columns");
const columnList = get("#columnList");

function expandColumns(open) {
  columnList.hidden = !open;
  columnButton.setAttribute("aria-expanded", String(open));
}

columnButton.onclick = () => expandColumns(columnList.hidden);

function buildColumnList(columns) {
  const master = document.createElement("input");
  master.type = "checkbox";
  master.checked = true;
  const masterLabel = document.createElement("label");
  masterLabel.className = "all-columns";
  masterLabel.append(master, "Todas las columnas");

  function syncVisibility() {
    const visible = inputs.filter(input => input.checked).length;
    master.checked = visible === columns.length;
    master.indeterminate = visible > 0 && !master.checked;
    columnButton.querySelector("span").textContent = master.checked
      ? "Columnas" : `Columnas (${visible}/${columns.length})`;
  }

  function setVisible(field, visible) {
    if (visible) table.showColumn(field);
    else table.hideColumn(field);
  }

  const inputs = columns.map(({field}) => {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = true;
    input.onchange = () => {
      setVisible(field, input.checked);
      syncVisibility();
    };
    return input;
  });
  master.onchange = () => {
    inputs.forEach((input, index) => {
      if (input.checked === master.checked) return;
      input.checked = master.checked;
      setVisible(columns[index].field, input.checked);
    });
    syncVisibility();
  };
  const labels = inputs.map((input, index) => {
    const label = document.createElement("label");
    label.append(input, columns[index].title);
    return label;
  });
  columnList.replaceChildren(masterLabel, ...labels);
  columnButton.disabled = false;
}

function setControls(enabled) {
  expandColumns(false);
  columnList.replaceChildren();
  columnButton.disabled = true;
  columnButton.querySelector("span").textContent = "Columnas";
  onlySelected.checked = false;
  onlySelected.disabled = !enabled;
  get("#clear").disabled = !enabled;
  get("#reset").disabled = !enabled;
}

function filterSelection() {
  if (onlySelected.checked) {
    const ids = new Set(table.getSelectedData().map(row => row.id));
    table.setFilter(row => ids.has(row.id));
  } else {
    table.clearFilter(false);
  }
}

onlySelected.onchange = filterSelection;
get("#reset").onclick = () => {
  table.destroy();
  table = null;
  get("#grid").replaceWith(emptyGrid.cloneNode(true));
  get("#name").textContent = "Sin archivo";
  get("#count").textContent = "0 de 0 registros";
  get("#selected").textContent = "Filas marcadas: 0";
  get("[role=alert]").hidden = true;
  setControls(false);
  get("#upload").focus();
};

function numberOf(value) {
  const text = value.trim();
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return NaN;
  return Number(text.replace(",", "."));
}

function numericColumn(data, index) {
  let found = false;
  for (const row of data) {
    if (!row[index].trim()) continue;
    if (!Number.isFinite(numberOf(row[index]))) return false;
    found = true;
  }
  return found;
}

function numericEditor(title) {
  return (cell, onRendered, success) => {
    const group = document.createElement("div");
    group.className = "range";
    const [query, min, max] = ["Filtrar…", "Mín.", "Máx."].map((placeholder, i) => {
      const input = document.createElement("input");
      input.type = i ? "text" : "search";
      if (i) input.inputMode = "decimal";
      input.placeholder = placeholder;
      input.setAttribute("aria-label", ["Filtrar por ", "Mínimo de ", "Máximo de "][i] + title);
      group.append(input);
      return input;
    });
    group.addEventListener("input", () => {
      const low = min.value.trim() ? numberOf(min.value) : -Infinity;
      const high = max.value.trim() ? numberOf(max.value) : Infinity;
      min.setAttribute("aria-invalid", Number.isNaN(low) || low > high);
      max.setAttribute("aria-invalid", Number.isNaN(high) || low > high);
      success(query.value || min.value.trim() || max.value.trim()
        ? {query: query.value, min: min.value, max: max.value, low, high} : "");
    });
    return group;
  };
}

function inRange(filter, value) {
  if (!value.includes(filter.query)) return false;
  if (!filter.min.trim() && !filter.max.trim()) return true;
  const number = numberOf(value);
  return number >= filter.low && number <= filter.high;
}

function parseWorkbook(buffer) {
  // SheetJS también acepta texto plano. Comprueba la firma ZIP antes de leer un XLSX.
  if (buffer.byteLength < 4 || new DataView(buffer).getUint32(0) !== 0x504b0304) {
    throw new Error("Selecciona un archivo XLSX válido sin contraseña.");
  }

  let sheet;
  try {
    const workbook = XLSX.read(buffer, {sheets: 0, nodim: true, cellDates: true, cellFormula: false});
    sheet = workbook.Sheets[workbook.SheetNames[0]];
  } catch {
    throw new Error("No se pudo leer el libro XLSX. Revisa el formato y la protección del archivo.");
  }
  if (!sheet || !sheet["!ref"] || XLSX.utils.decode_range(sheet["!ref"]).s.r !== 0) {
    throw new Error("La primera hoja debe tener encabezados en la primera fila.");
  }

  // Conserva los números sin formato para ordenar y filtrar, y las fechas como texto.
  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1, raw: false, rawNumbers: true, defval: "", blankrows: false,
  });
  if (!rows.length || !rows[0].some(value => String(value).trim())) {
    throw new Error("La primera hoja no contiene encabezados.");
  }
  return rows.map(row => row.map(value => String(value)));
}

function parseCSV(text) {
  const {data, errors} = Papa.parse(text, {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t", "|"],
  });
  if (!data.length || errors.some(error => error.code !== "UndetectableDelimiter")) {
    throw new Error("Revisa el contenido y las comillas del CSV.");
  }
  return data;
}

function showTable(data, filename) {
  const headers = data.shift();
  const invalid = data.findIndex(row => row.length !== headers.length);
  if (invalid !== -1) {
    throw new Error("El registro " + (invalid + 1) + " tiene una cantidad de campos distinta al encabezado.");
  }

  // Los nombres internos permiten encabezados repetidos, vacíos o con puntos.
  const columns = headers.map((value, i) => {
    const title = value.trim() || "Columna " + (i + 1);
    const numeric = numericColumn(data, i);
    return {
      title,
      titleFormatter() {
        const label = document.createElement("span");
        label.textContent = title;
        return label;
      },
      field: "c" + i,
      formatter: "plaintext",
      sorter: numeric ? (a, b) => a.trim() && b.trim()
        ? numberOf(a) - numberOf(b) : collator.compare(a, b) : collator.compare,
      headerFilter: numeric ? numericEditor(title) : "input",
      headerFilterLiveFilter: !numeric,
      headerFilterFunc: numeric ? inRange : "like",
      headerFilterPlaceholder: "Filtrar…",
      minWidth: Math.max(numeric ? 188 : 140, Math.min(320, title.length * 8 + 58)),
      widthGrow: title.length > 6 ? 2 : 1,
    };
  });
  const rows = data.map((values, id) => {
    const row = {id};
    values.forEach((value, i) => row["c" + i] = value);
    return row;
  });

  table?.destroy();
  get("#name").textContent = filename;
  setControls(true);
  get("#grid").replaceChildren();
  table = new Tabulator("#grid", {
    data: rows,
    layout: "fitColumns",
    maxHeight: "max(350px, calc(100vh - 350px))",
    placeholder: "No hay registros para mostrar",
    columnHeaderVertAlign: "middle",
    columns: [
      {title: "", formatter: "rowSelection", headerSort: false, frozen: true,
        width: 54, hozAlign: "center", resizable: false},
      ...columns,
    ],
  });

  function updateCounts() {
    get("#count").textContent = table.getDataCount("active") + " de " + rows.length + " registros";
    get("#selected").textContent = "Filas marcadas: " + table.getSelectedRows().length;
  }
  table.on("tableBuilt", () => {
    buildColumnList(columns);
    updateCounts();
  });
  table.on("dataFiltered", () => queueMicrotask(updateCounts));
  table.on("rowSelectionChanged", () => {
    updateCounts();
    if (onlySelected.checked) filterSelection();
  });
  table.on("renderComplete", () => {
    get("#grid").querySelectorAll("input[type=checkbox]").forEach(box =>
      box.setAttribute("aria-label", "Marcar fila"));
    get("#grid").querySelectorAll(".tabulator-header-filter > input").forEach(input => {
      const field = input.closest(".tabulator-col").getAttribute("tabulator-field");
      input.setAttribute("aria-label", "Filtrar por " + columns[Number(field.slice(1))].title);
    });
  });
}

// Tabulator escucha search y keyup. Incluye pegado con el ratón y teclados móviles.
get("article").addEventListener("input", event => {
  if (event.target.closest(".tabulator-header-filter")) {
    event.target.dispatchEvent(new Event("search"));
  }
});

get("#clear").onclick = () => table.clearHeaderFilter();
get("#upload").onclick = () => get("#file").click();
get("#file").onchange = event => {
  loadFiles(event.target.files);
  event.target.value = "";
};

const dropArea = get("article");
function clearDrag() {
  dropArea.classList.remove("dragging");
}

// Evita que el navegador abra el archivo si se suelta fuera de la tabla.
window.addEventListener("dragover", event => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  const allowed = dropArea.contains(event.target) && !get("#upload").disabled;
  event.dataTransfer.dropEffect = allowed ? "copy" : "none";
  dropArea.classList.toggle("dragging", allowed);
});
dropArea.addEventListener("dragleave", event => {
  if (!dropArea.contains(event.relatedTarget)) clearDrag();
});
window.addEventListener("dragend", clearDrag);
window.addEventListener("drop", event => {
  clearDrag();
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  if (dropArea.contains(event.target)) loadFiles(event.dataTransfer.files);
});

async function loadFiles(files) {
  if (get("#upload").disabled) return;
  const file = files[0];
  if (files.length !== 1 || !/\.(csv|xlsx)$/i.test(file.name)) {
    const alert = get("[role=alert]");
    alert.textContent = "Selecciona un solo archivo con extensión .csv o .xlsx.";
    alert.hidden = false;
    return;
  }
  const alert = get("[role=alert]");
  alert.hidden = true;
  get("#upload").disabled = true;
  try {
    const data = /\.xlsx$/i.test(file.name)
      ? parseWorkbook(await file.arrayBuffer())
      : parseCSV(await file.text());
    showTable(data, file.name);
  } catch (error) {
    alert.textContent = "No se pudo abrir el archivo. " + error.message;
    alert.hidden = false;
  } finally {
    get("#upload").disabled = false;
  }
}
