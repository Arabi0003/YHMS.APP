import test from "node:test";
import assert from "node:assert/strict";
import { csvCell, toCsv } from "../src/lib/csv.ts";
test("csv quoting and formula-injection protection", () => {
  assert.equal(csvCell("plain"), "plain");
  assert.equal(csvCell('a,b "c"'), '"a,b ""c"""');
  assert.equal(csvCell("=HYPERLINK(\"x\")"), "\"'=HYPERLINK(\"\"x\"\")\"");
  for (const bad of ["+1", "-1", "@SUM(A1)", "\tx"]) assert.ok(csvCell(bad).startsWith("'") || csvCell(bad).startsWith("\"'"), bad);
  assert.equal(csvCell(null), ""); assert.equal(csvCell({ a: 1 }), '"{""a"":1}"');
  assert.equal(toCsv([{ a: 1, b: "x,y" }], ["a", "b"]), 'a,b\r\n1,"x,y"\r\n');
});
