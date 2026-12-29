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
    await count(0);
    assert.equal(await page.locator(".tabulator-row").count(), 0);
    const download = page.waitForEvent("download");
    await page.click("a[download]");
    await page.setInputFiles("#file", await (await download).path());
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
