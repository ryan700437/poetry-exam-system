import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateStatistics,
  collectMistakes,
  generatePaper,
  gradePaper,
  gradeQuestion,
  normalizeAnswer,
  validateQuestionBank,
} from "../js/core.js";

const bank = [
  { id: "c1", type: "choice", prompt: "作者？", options: ["李白", "杜甫"], answer: 0, analysis: "李白。" },
  { id: "c2", type: "choice", prompt: "朝代？", options: ["唐", "宋"], answer: 0, analysis: "唐。" },
  { id: "f1", type: "fill", prompt: "床前____", answer: ["明月光"], alternatives: [["明月之光"]], analysis: "原句。" },
  { id: "j1", type: "judge", prompt: "李白是唐代诗人。", answer: true, analysis: "正确。" },
  { id: "r1", type: "recite", prompt: "默写。", answer: "举头望明月，低头思故乡。", analysis: "后两句。" },
];

test("答案归一化会忽略空格、标点和大小写", () => {
  assert.equal(normalizeAnswer(" 举头望明月，低头思故乡。 "), "举头望明月低头思故乡");
  assert.equal(normalizeAnswer("ABC！"), "abc");
});

test("题库校验接受四种题型", () => {
  const result = validateQuestionBank(bank);
  assert.equal(result.valid, true);
  assert.equal(result.questions.length, 5);
});

test("题库校验能定位重复 ID 和错误答案", () => {
  const result = validateQuestionBank([bank[0], { ...bank[0], answer: 8 }]);
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /answer/);
  assert.match(result.errors.join(" "), /重复/);
});

test("随机组卷遵守每种题型的指定题量", () => {
  const paper = generatePaper(bank, { choice: 1, fill: 1, judge: 1, recite: 1 }, () => 0.4);
  assert.equal(paper.length, 4);
  assert.deepEqual(new Set(paper.map((item) => item.type)), new Set(["choice", "fill", "judge", "recite"]));
});

test("随机组卷拒绝超过题库容量的题量", () => {
  assert.throws(() => generatePaper(bank, { choice: 3 }), /最多可选 2 题/);
});

test("四种题型均能自动判分", () => {
  assert.equal(gradeQuestion(bank[0], 0), true);
  assert.equal(gradeQuestion(bank[2], ["明月之光"]), true);
  assert.equal(gradeQuestion(bank[3], "true"), true);
  assert.equal(gradeQuestion(bank[4], "举头望明月 低头思故乡"), true);
  assert.equal(gradeQuestion(bank[4], "举头望山河"), false);
});

test("整卷评分按题目等分并保留逐题结果", () => {
  const result = gradePaper([bank[0], bank[2], bank[3], bank[4]], {
    c1: 0,
    f1: ["错答案"],
    j1: true,
    r1: "举头望明月，低头思故乡。",
  });
  assert.equal(result.score, 75);
  assert.equal(result.correctCount, 3);
  assert.equal(result.wrongCount, 1);
  assert.equal(result.details.length, 4);
});

test("成绩统计和错题归集正确", () => {
  const history = [
    { score: 75, correctCount: 3, total: 4, submittedAt: "2026-01-01", details: [{ question: bank[2], correct: false }] },
    { score: 100, correctCount: 4, total: 4, submittedAt: "2026-01-02", details: [{ question: bank[2], correct: false }] },
  ];
  assert.deepEqual(calculateStatistics(history), { attempts: 2, average: 88, best: 100, accuracy: 88, answered: 8 });
  const mistakes = collectMistakes(history);
  assert.equal(mistakes.length, 1);
  assert.equal(mistakes[0].count, 2);
  assert.equal(mistakes[0].lastWrongAt, "2026-01-02");
});
