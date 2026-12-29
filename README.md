# Visualizador CBR

Sitio estático en español para revisar archivos CSV y XLSX. Abre [site/index.html](site/index.html) en un navegador. La tabla comienza vacía. Puedes descargar [inscripciones.csv](site/inscripciones.csv) desde la pantalla inicial y cargarlo para probar con 12 registros ficticios. No necesitas servidor ni instalar dependencias para usar el sitio.

## Uso

1. Arrastra un archivo .csv o .xlsx sobre la tabla o pulsa **Cargar archivo**. Carga un archivo a la vez. Si ya hay datos, la nueva carga válida los reemplaza. La primera fila debe contener los encabezados.
   - **XLSX** utiliza la primera hoja del libro. Se omiten filas vacías y se leen los números sin formato y las fechas como texto. Las fórmulas necesitan un resultado guardado en el archivo. El visor no las recalcula. Los archivos protegidos con contraseña y el formato .xls no son compatibles.
   - **CSV** debe estar en UTF-8. Se admiten coma, punto y coma, tabulación y barra vertical. Cada registro debe tener tantos campos como el encabezado.
2. Pulsa un encabezado para ordenar. La comparación usa el idioma español y reconoce números dentro del texto.
3. Escribe en uno o más filtros. Solo quedan visibles las filas que contienen todos los textos en sus columnas respectivas. **Limpiar filtros** recupera todas las filas.
4. En columnas numéricas, usa **Mín.** y **Máx.** juntos o por separado. Ambos límites son inclusivos. Por ejemplo, introduce 2024 y 2025 en Año para ver ambos años. Puedes combinar el rango con el filtro de texto de la misma columna. Los límites inválidos aparecen en rojo.
5. Marca las casillas de la izquierda para resaltar filas. El contador incluye las marcas ocultas por filtros.
6. Activa **Solo marcadas** para ver las filas seleccionadas que cumplen los filtros de columna. Si desmarcas una fila, desaparece de esta vista. Desactiva el interruptor para volver a ver las demás filas sin cambiar los filtros.
7. Abre **Columnas** y desmarca los encabezados que quieras ocultar. Vuelve a marcarlos para mostrarlos. Desmarca **Todas las columnas** para ocultarlas todas y márcala para recuperarlas. Una raya indica que solo algunas están visibles. Los filtros de columnas ocultas siguen activos. **Limpiar filtros** los elimina sin cambiar las columnas visibles. Cada archivo nuevo empieza con todas las columnas visibles.
8. Pulsa **Vaciar tabla** para quitar el archivo, las marcas y los filtros. Puedes arrastrar otro archivo al área vacía.

Una columna se considera numérica si tiene al menos un valor y todos los campos no vacíos son números. Se admiten signos y coma o punto decimal sin separadores de miles. Por ejemplo, 1.250 se interpreta como 1,25. Un rango activo excluye las celdas vacías. Las columnas mixtas conservan el filtro de texto.

El archivo se procesa en memoria en el navegador. Las marcas se pierden al recargar o abrir otro archivo. El archivo original permanece intacto. El tamaño práctico depende de la memoria del dispositivo.

## Desarrollo

- `site/` contiene todo el sitio. Las rutas relativas permiten publicarlo en un subdirectorio.
- `site/vendor/` incluye [Tabulator 6.3.1](https://github.com/olifolkerd/tabulator) y [Papa Parse 5.5.3](https://github.com/mholt/PapaParse) con sus licencias MIT. También incluye [SheetJS CE 0.20.3](https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz) con licencia Apache 2.0.
- `tests/viewer.cjs` verifica la interfaz en Chromium. Para ejecutarlo desde la raíz con Node.js 22 o posterior, usa los siguientes comandos.

```sh
npm install --no-save --no-package-lock playwright@1.66.1
npx playwright install chromium --only-shell
node tests/viewer.cjs
```

## GitHub Pages

Crea un repositorio vacío y selecciona **Settings → Pages → Build and deployment → Source → GitHub Actions**. Sustituye USUARIO por el propietario del repositorio.

```sh
git remote add origin https://github.com/USUARIO/VisualizadorCBR.git
git push -u origin main
```

El flujo de Pages ejecuta las pruebas en cada solicitud de cambios y cada envío a main. Publica únicamente `site/` desde main si pasan las pruebas. También se puede iniciar desde Actions. La URL aparece en el resultado del despliegue.

## Versiones

Para publicar la versión 1.2.0 después de verificar el despliegue, ejecuta `git push origin v1.2.0`. El flujo de versiones comprueba la etiqueta contra la versión visible y crea un GitHub Release con un ZIP del sitio.

Para cada nueva versión, actualiza el número en site/index.html y [CHANGELOG.md](CHANGELOG.md), confirma los cambios y envíalos a main. Usa una etiqueta como `git tag -a v1.3.0 -m "Nuevas funciones"` y envíala con `git push origin v1.3.0`. Incrementa el último número para correcciones y el intermedio para nuevas funciones compatibles.
