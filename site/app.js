"use strict";

const example = `Fojas;Número;Año;Comuna;Tipo de inscripción;Titular
1254;893;2025;Santiago;Compraventa;Valentina Rojas
982;721;2024;Providencia;Hipoteca;Martín González
3412;2156;2025;Ñuñoa;Compraventa;Camila Silva
765;548;2023;Las Condes;Herencia;Diego Morales
2189;1543;2024;Santiago;Hipoteca;Daniela Torres
1567;1098;2025;La Florida;Compraventa;Felipe Ortiz
432;315;2023;Providencia;Herencia;Isidora Reyes
2876;2014;2024;Ñuñoa;Hipoteca;Joaquín Díaz
1116;812;2025;Santiago;Compraventa;Antonia Muñoz
3590;2341;2024;Las Condes;Compraventa;Nicolás Vega
1643;1150;2023;La Florida;Herencia;Sofía Pérez
2042;1485;2025;Providencia;Compraventa;Tomás Castro`;

const get = selector => document.querySelector(selector);
const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" });
let table;

function showCSV(text, filename, demo = false) {
  const {data, errors} = Papa.parse(text, {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t", "|"],
  });
  if (!data.length || errors.some(error => error.code !== "UndetectableDelimiter")) {
    throw new Error("Revisa el contenido y las comillas del CSV.");
  }
  const headers = data.shift();
  const invalid = data.findIndex(row => row.length !== headers.length);
  if (invalid !== -1) {
    throw new Error("El registro " + (invalid + 1) + " tiene una cantidad de campos distinta al encabezado.");
  }

  // Los nombres internos permiten encabezados repetidos, vacíos o con puntos.
  const columns = headers.map((value, i) => {
    const title = value.trim() || "Columna " + (i + 1);
    return {
      title,
      titleFormatter() {
        const label = document.createElement("span");
        label.textContent = title;
        return label;
      },
      field: "c" + i,
      formatter: "plaintext",
      sorter: collator.compare,
      headerFilter: "input",
      headerFilterFunc: "like",
      headerFilterPlaceholder: "Filtrar…",
      minWidth: Math.max(140, Math.min(320, title.length * 8 + 58)),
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
  get("#demo").hidden = !demo;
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
  table.on("tableBuilt", updateCounts);
  table.on("dataFiltered", () => queueMicrotask(updateCounts));
  table.on("rowSelectionChanged", updateCounts);
  table.on("renderComplete", () => {
    get("#grid").querySelectorAll("input[type=checkbox]").forEach(box =>
      box.setAttribute("aria-label", "Marcar fila"));
    get("#grid").querySelectorAll(".tabulator-header-filter input").forEach((input, i) =>
      input.setAttribute("aria-label", "Filtrar por " + columns[i].title));
  });
}

// Tabulator escucha search y keyup. Incluye pegado con el ratón y teclados móviles.
get("#grid").addEventListener("input", event => {
  if (event.target.closest(".tabulator-header-filter")) {
    event.target.dispatchEvent(new Event("search"));
  }
});

get("#clear").onclick = () => table.clearHeaderFilter();
get("#upload").onclick = () => get("#file").click();
get("#file").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = "";
  const alert = get("[role=alert]");
  alert.hidden = true;
  get("#upload").disabled = true;
  try {
    showCSV(await file.text(), file.name);
  } catch (error) {
    alert.textContent = "No se pudo abrir el archivo. " + error.message;
    alert.hidden = false;
  } finally {
    get("#upload").disabled = false;
  }
};
showCSV(example, "inscripciones.csv", true);
