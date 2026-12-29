const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", console.error);
    page.on("console", msg => console.log(msg.text()));
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL("site/index.html").href);
    const count = n => page.locator("#count").filter({hasText: new RegExp("^"+n+" de ")}).waitFor();
    async function drop(target, ...names) {
      const dataTransfer = await page.evaluateHandle(names => {
        const transfer = new DataTransfer();
        for (const name of names) transfer.items.add(new File(["A,B\n1,2"], name));
        return transfer;
      }, names);
      await page.dispatchEvent(target, "dragover", {dataTransfer});
      assert.equal(await page.locator("article.dragging").count(), 1);
      await page.dispatchEvent(target, "drop", {dataTransfer});
      assert.equal(await page.locator("article.dragging").count(), 0);
      await dataTransfer.dispose();
    }
    await count(0);
    assert.equal(await page.locator(".tabulator-row").count(), 0);
    const download = page.waitForEvent("download");
    await page.click("a[download]");
    const sample = await download;
    await drop(".empty strong", "primero.CSV");
    await count(1);
    await drop(".tabulator-cell", "otro.csv");
    await page.getByText("otro.csv", {exact:true}).waitFor();
    await drop("#grid", "uno.csv", "dos.csv");
    await page.locator("[role=alert]").waitFor();
    await drop("#grid", "texto.txt");
    assert.equal(await page.locator("#name").innerText(), "otro.csv");
    const picker = page.waitForEvent("filechooser");
    await page.click("#upload");
    await (await picker).setFiles({name:sample.suggestedFilename(), mimeType:"text/csv",
      buffer:require("node:fs").readFileSync(await sample.path())});
    await count(12);
    await page.getByLabel("Mínimo de Año").fill("2025");
    await count(5);
    await page.getByLabel("Máximo de Fojas").fill("1254");
    await count(2);
    await page.getByLabel("Filtrar por Titular").fill("Rojas");
    await count(1);
    await page.click("#clear");
    await count(12);
    assert.equal(await page.getByLabel("Mínimo de Año").inputValue(), "");
    const load = csv => page.setInputFiles("#file", {
      name:"datos.csv", mimeType:"text/csv", buffer:Buffer.from(csv)
    });
    await load('Número,Comuna,Nombre\n10,Sur,"Díaz, Luis"\n2,Norte,Ana\n3,Sur,Ana');
    await count(3);
    await page.getByText("Número",{exact:true}).click();
    const rows = page.locator(".tabulator-row");
    assert.match(await rows.first().innerText(), /Norte/);
    await rows.first().locator("input").check();
    await page.getByLabel("Filtrar por Comuna").fill("sur");
    await count(2);
    await page.getByLabel("Filtrar por Nombre").pressSequentially("ana");
    await count(1);
    assert.match(await rows.first().innerText(), /Sur/);
    await page.click("#clear");
    await count(3);
    assert.equal(await page.locator(".tabulator-selected input:checked").count(),1);
    const toggle = page.getByRole("switch", {name:"Solo marcadas"});
    await toggle.check();
    await count(1);
    assert.match(await rows.first().innerText(), /Norte/);
    await page.getByLabel("Filtrar por Comuna").fill("sur");
    await count(0);
    await toggle.uncheck();
    await count(2);
    await page.click("#clear");
    await toggle.check();
    await count(1);
    await rows.first().locator("input").click();
    await count(0);
    await toggle.uncheck();
    await count(3);
    await rows.first().locator("input").check();
    await rows.last().locator("input").check();
    await toggle.check();
    await count(2);
    await page.getByRole("button", {name:"Vaciar tabla"}).click();
    assert.equal(await page.locator("#count").innerText(), "0 de 0 registros");
    assert.equal(await toggle.isChecked(), false);
    assert.equal(await toggle.isDisabled(), true);
    await drop(".empty", "nuevo.csv");
    await count(1);
    assert.equal(await page.locator("#selected").innerText(), "Filas marcadas: 0");
    await load("Importe;Nombre\n-1,5;Uno\n0;Dos\n2.5;Tres\n;Cuatro");
    await count(4);
    await page.getByLabel("Máximo de Importe").fill("0");
    await count(2);
    await page.getByLabel("Mínimo de Importe").fill("-1,4");
    await count(1);
    assert.match(await rows.first().innerText(), /Dos/);
    await load("A,B\n1,2\n3,4,5");
    await page.locator("[role=alert]").waitFor();
    await count(1);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
