import test from "node:test";
import assert from "node:assert/strict";
import { jsPDF } from "jspdf";
import { defaultPdfName, isMenuPdf, maxPdfSize, pdfName, readPublication, validMenuPath } from "../src/lib/pdf-menu.ts";

const path = "menus/" + crypto.randomUUID() + ".pdf";
const row = { version_number: 4, storage_path: path, label: "New Menu.pdf", config_snapshot: { source: "custom" } };

test("only an explicitly published custom version overrides the automatic menu", () => {
  assert.deepEqual(readPublication(), { version: 0, path: null, filename: defaultPdfName });
  assert.deepEqual(readPublication(row), { version: 4, path, filename: row.label });
  for (const source of ["auto", undefined]) {
    assert.equal(readPublication({ ...row, config_snapshot: { source } }).path, null);
  }
});

test("ignore external, malformed and unrelated storage paths", () => {
  for (const bad of ["https://example.com/menu.pdf", "../" + path, "library/photo.jpg", path + "?x", null]) {
    assert.equal(validMenuPath(bad), false);
    assert.equal(readPublication({ ...row, storage_path: bad }).path, null);
  }
});

test("download filenames cannot introduce response headers or paths", () => {
  assert.doesNotMatch(pdfName('"/menu\r\nX-Test: 1.pdf'), /["/\r\n:]/);
  assert.equal(pdfName("not-a-pdf.html"), defaultPdfName);
});

test("accept an actual PDF, reject empty, truncated, oversized and mislabeled files", async () => {
  const pdf = new jsPDF().output("arraybuffer");
  const file = data => new Blob([data], { type: "application/pdf" });
  assert.equal(await isMenuPdf(file(pdf)), true);
  for (const invalid of [file(""), file("hello"), file(pdf.slice(0, -12)),
    file(new Uint8Array(maxPdfSize + 1)), new Blob([pdf], { type: "text/plain" })]) {
    assert.equal(await isMenuPdf(invalid), false);
  }
});
