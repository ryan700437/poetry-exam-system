import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  countByType, formatUserAnswer, generatePaper, gradePaper, gradeQuestion, isAnswered, validateQuestionBank,
} from "../js/core.js";
import { defaultQuestionBankURL, getCustomQuestions, mergeQuestionBanks, sampleQuestionBank } from "../js/data.js";

const bank = JSON.parse(readFileSync(defaultQuestionBankURL, "utf8"));
const counts = { choice: 91, multiple: 50, fill: 20, judge: 30, match: 7, clue: 2, recite: 0 };

test("秋季 PDF 的 200 道题按原题号和题型完整收录", () => {
  const validation = validateQuestionBank(bank);
  assert.equal(validation.valid, true, validation.errors.join("；"));
  assert.deepEqual(countByType(bank), counts);
  for (const [index, question] of bank.entries()) {
    assert.equal(question.id, `autumn-2026-${String(index + 1).padStart(3, "0")}`);
  }
});

test("17 张题图可从网站资源目录读取", () => {
  const images = bank.flatMap((question) => question.images ?? []);
  assert.equal(new Set(images).size, 17);
  for (const image of images) {
    const bytes = readFileSync(new URL(`../assets/questions/${image}`, import.meta.url));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", image);
  }
  assert.deepEqual(bank[44].images, ["autumn-2026-045-a.webp", "autumn-2026-045-b.webp"]);
  assert.match(bank[156].prompt, /十二个字/);
});

test("所有参考答案可以经随机组卷与判分取得满分，空白卷得零分", () => {
  const answers = Object.fromEntries(bank.map((question) => [question.id, question.answer]));
  const paper = generatePaper(bank, counts);
  assert.equal(gradePaper(paper, answers).correctCount, 200);
  assert.equal(gradePaper(paper, {}).correctCount, 0);
});

test("多选题校验选项集合，连线题校验配对顺序", () => {
  const multiple = bank[91];
  assert.equal(gradeQuestion(multiple, [3, 1, 2]), true);
  assert.equal(gradeQuestion(multiple, [1, 3]), false);
  assert.equal(gradeQuestion(multiple, [1, 2, 2]), false);
  assert.equal(gradeQuestion(multiple, [0, 1, 2, 3]), false);
  assert.equal(isAnswered(multiple, [0]), true);
  assert.equal(formatUserAnswer(multiple, [0]), "用典巧妙");

  const match = bank[191];
  assert.equal(gradeQuestion(match, [3, 1, 0, 2]), true);
  assert.equal(gradeQuestion(match, [3, 0, 1, 2]), false);
  assert.equal(isAnswered(match, [3, 1, null, 2]), false);
  assert.match(formatUserAnswer(match, [null, null, 0, null]), /梅雪争春未肯降 → 骚人阁笔费评章/);
});

test("导入校验拒绝重复答案、无效配对及外部题图路径", () => {
  assert.equal(validateQuestionBank([{ ...bank[91], answer: [1, 1] }]).valid, false);
  assert.equal(validateQuestionBank([{ ...bank[191], answer: [1, 2] }]).valid, false);
  assert.equal(validateQuestionBank([{ ...bank[191], answer: [1, 2, 3, 10] }]).valid, false);
  assert.equal(validateQuestionBank([{ ...bank[0], images: ["../other.webp"] }]).valid, false);
  assert.equal(validateQuestionBank([{ ...bank[0], images: ["https://example.invalid/image.webp"] }]).valid, false);
});

test("更新默认题库时保留用户新增的题目和手动覆盖", () => {
  const overridden = { ...sampleQuestionBank[0], prompt: "用户改写的题干" };
  const custom = { ...sampleQuestionBank[1], id: "my-custom" };
  const saved = [overridden, ...sampleQuestionBank.slice(1), custom];
  assert.deepEqual(getCustomQuestions(saved, bank), [overridden, custom]);
  assert.deepEqual(mergeQuestionBanks(bank, getCustomQuestions(saved, bank)), [...bank, overridden, custom]);
  assert.deepEqual(mergeQuestionBanks(bank, [{ ...bank[0], prompt: "用户修订的题干" }])[0].prompt, "用户修订的题干");
});
