import { test } from "node:test";
import assert from "node:assert/strict";
import { draftTitle } from "../src/title.js";

test("başlık antet yerine konudan alınır", () => {
  assert.equal(draftTitle("**T.C.**\n**ATATÜRK ORTAOKULU MÜDÜRLÜĞÜ**\n**Konu:** Veli Bilgilendirme\nSayın veli"), "Veli Bilgilendirme");
  assert.equal(draftTitle("**T.C.**\n# 6. Sınıf Matematik Yazılısı"), "6. Sınıf Matematik Yazılısı");
  assert.equal(draftTitle("", "Belge"), "Belge");
});
