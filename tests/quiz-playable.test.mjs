import assert from "node:assert/strict";
import test from "node:test";
import { loadModule } from "./admin-route-harness.mjs";

const { playable, ROUND } = await loadModule("../lib/quiz-playable.ts");
const good = (id) => ({ id: `g${id}`, question_hi: "गोदान के लेखक कौन हैं?", question_en: "", options: ["प्रेमचंद", "अज्ञेय", "यशपाल", "निराला"] });
const enough = Array.from({ length: ROUND }, (_, i) => good(i));

test("keeps answerable questions and drops broken imports", () => {
  const broken = [
    { ...good("a"), options: ["Option A", "Option B", "Option C", "Option D"] },
    { ...good("b"), question_hi: "सूची-I को सूची-II से सुमेलित करें" },
    { ...good("c"), question_hi: "इनमें से कौन?\nA. आँसू\nB. लहर\nC. झरना" },
    { ...good("d"), options: ["फ्रायड UGC NET Paper 2 Shift 1 01 : 59 : 50", "मार्क्स"] },
  ];
  assert.deepEqual(playable([...broken, ...enough]).map((q) => q.id), enough.map((q) => q.id));
});

test("returns nothing when a full round is impossible", () => {
  assert.deepEqual(playable(enough.slice(1)), []);
});
