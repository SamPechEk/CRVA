import { it, expect } from "vitest";
import { seedV4 as s } from "../domain/seedV4";
import { draftQuote } from "./quoteService";
import { commercialQuote } from "./commercial";
import { whatsappText } from "./whatsappService";
import { createWorkbook, sheetNames } from "./xlsxService";
import ExcelJS from "exceljs";
it("salidas comerciales excluyen datos internos", () => {
  const q = draftQuote(
    s.models[0],
    s.materials,
    s.settings!,
    1,
    ".3",
    "0",
    null,
    "",
    "",
    "Menudeo",
  );
  for (const content of [JSON.stringify(commercialQuote(q)), whatsappText(q)]) {
    expect(content).not.toMatch(
      /costo|margen|utilidad|INS-03|Parafina|22\.56|9\.67/i,
    );
  }
});
it("xlsx válido con seis hojas y fórmulas vivas", async () => {
  const book = await createWorkbook(s);
  const bytes = await book.xlsx.writeBuffer();
  const loaded = new ExcelJS.Workbook();
  await loaded.xlsx.load(bytes);
  expect(loaded.worksheets.map((s) => s.name)).toEqual(sheetNames);
  const xml = JSON.stringify(loaded.model);
  for (const formula of ["SUM(", "SUMIF(", "INDEX(", "MATCH(", "ROUNDUP("])
    expect(xml).toContain(formula);
  expect(
    (loaded.worksheets[0].getCell("F3").value as { formula: string }).formula,
  ).toContain("INDEX(");
  expect(
    (loaded.worksheets[1].getCell("P2").value as { formula: string }).formula,
  ).toBe("D11");
});
it("el libro redondea la base sin IVA y suma el impuesto encima en sus desgloses", async () => {
  const data = structuredClone(s);
  data.settings!.finalPriceRounding = 10;
  data.models[0] = {
    ...data.models[0],
    priceIsCustom: true,
    customFinalPrice: "25",
  };
  const book = await createWorkbook(data),
    cat = book.worksheets[1],
    quote = book.worksheets[0];
  expect(cat.getCell("N2").value).toBe(25);
  expect(cat.getCell("N3").value).toBe("Automático");
  expect((cat.getCell("J2").value as { formula: string }).formula).toBe(
    "I2*(1+'Parámetros'!B3)",
  );
  expect((cat.getCell("M2").value as { formula: string }).formula).toContain(
    "IF(ISNUMBER(N2),N2,ROUNDUP(I2/",
  );
  const totalRow = data.materials.filter((m) => m.isActive).length + 3;
  expect(
    (quote.getCell("L" + totalRow).value as { formula: string }).formula,
  ).toContain("ISNUMBER(INDEX(");
  expect(
    (quote.getCell("L" + totalRow).value as { formula: string }).formula,
  ).toContain(`ROUNDUP(H${totalRow}/(1-D1)/`);
  const formula = (row: number) =>
    (quote.getCell("H" + row).value as { formula: string }).formula;
  expect(formula(totalRow + 2)).toBe(`L${totalRow}*H1`);
  expect(formula(totalRow + 3)).toBe(`H${totalRow + 2}*F1`);
  expect(
    (quote.getCell("H" + (totalRow + 4)).value as { formula: string }).formula,
  ).toBe(`H${totalRow + 2}+H${totalRow + 3}`);
  expect(
    (quote.getCell("I" + totalRow).value as { formula: string }).formula,
  ).toBe(`L${totalRow}-H${totalRow}`);
  expect(formula(totalRow + 6)).toBe(`L${totalRow}`);
  expect(formula(totalRow + 7)).toBe(`L${totalRow}*F1`);
  expect(formula(totalRow + 8)).toBe(`L${totalRow}*(1+F1)`);
  const wholesale = book.worksheets[2];
  let checked = 0;
  wholesale.eachRow((row) => {
    const value = row.getCell(4).value;
    if (
      value &&
      typeof value === "object" &&
      "formula" in value &&
      typeof value.formula === "string" &&
      value.formula.includes("'Parámetros'!B3")
    ) {
      expect(value.formula).toBe(`C${row.number}*(1+'Parámetros'!B3)`);
      checked++;
    }
  });
  expect(checked).toBe(data.models.length * data.pricingTiers.length);
});
