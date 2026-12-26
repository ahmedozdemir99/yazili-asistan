import test from "node:test";
import assert from "node:assert/strict";
import { tableText } from "../api/_table.js";

test("boş hücreler sütun hizasını korur", () => {
  const text = tableText([["Kazanım", "Senaryo 1", "Senaryo 2"], ["A", "", "2"], ["B", "1", ""]]);
  assert.equal(text, "Kazanım | Senaryo 1 | Senaryo 2\nA | - | 2\nB | 1 | -");
});

test("birleşik başlık yayılır, birleşik sayı çoğaltılmaz", () => {
  const text = tableText(
    [["Ünite", "1. Sınav", ""], ["Sayılar", "3", ""]],
    [{ s: { r: 0, c: 1 }, e: { r: 0, c: 2 } }, { s: { r: 1, c: 1 }, e: { r: 1, c: 2 } }]
  );
  assert.equal(text, "Ünite | 1. Sınav | 1. Sınav\nSayılar | 3 | -");
});
