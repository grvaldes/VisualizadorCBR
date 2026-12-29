# Visualizador CBR

Sitio estático en español para revisar archivos CSV. Abre [site/index.html](site/index.html) en un navegador. La tabla inicial contiene datos ficticios. No necesitas servidor ni instalar dependencias para usar el sitio.

## Uso

1. Pulsa **Cargar CSV** y elige un archivo UTF-8 con encabezados en la primera fila. Se admiten coma, punto y coma, tabulación y barra vertical. Cada registro debe tener tantos campos como el encabezado.
2. Pulsa un encabezado para ordenar. La comparación usa el idioma español y reconoce números dentro del texto.
3. Escribe en uno o más filtros. Solo quedan visibles las filas que contienen todos los textos en sus columnas respectivas. **Limpiar filtros** recupera todas las filas.
4. Marca las casillas de la izquierda para resaltar filas. El contador incluye las marcas ocultas por filtros.

El archivo se procesa en memoria en el navegador. Las marcas se pierden al recargar o abrir otro archivo. El CSV original permanece intacto. El tamaño práctico depende de la memoria del dispositivo.

## Desarrollo

- `site/` contiene todo el sitio. Las rutas relativas permiten publicarlo en un subdirectorio.
- `site/vendor/` incluye [Tabulator 6.3.1](https://github.com/olifolkerd/tabulator) y [Papa Parse 5.5.3](https://github.com/mholt/PapaParse) con sus licencias MIT.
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

Para publicar la primera versión después de verificar el despliegue, ejecuta `git push origin v0.1.0`. El flujo de versiones comprueba la etiqueta contra la versión visible y crea un GitHub Release con un ZIP del sitio.

Para cada nueva versión, actualiza el número en site/index.html y [CHANGELOG.md](CHANGELOG.md), confirma los cambios y envíalos a main. Usa una etiqueta como `git tag -a v0.2.0 -m "Segunda etapa"` y envíala con `git push origin v0.2.0`. Incrementa el último número para correcciones y el intermedio para nuevas funciones durante la etapa inicial.
