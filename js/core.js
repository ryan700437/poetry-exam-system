export const QUESTION_TYPES = Object.freeze({
  choice: "单选题",
  multiple: "多选题",
  fill: "填空题",
  judge: "判断题",
  match: "连线题",
  clue: "线索题",
  recite: "默写题",
});

const punctuationPattern = /[\s，。！？；：、,.!?;:'"“”‘’（）()《》〈〉【】\[\]—…·-]/g;

export function normalizeAnswer(value) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("zh-CN")
    .replace(punctuationPattern, "");
}

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isOptionIndex(value, options) {
  return Number.isInteger(value) && value >= 0 && value < options.length;
}

function validOptionList(options) {
  return Array.isArray(options) && options.length >= 2 && options.every(hasText);
}

function validSelections(selections, options) {
  return Array.isArray(selections) && selections.length > 0 &&
    selections.every((value) => isOptionIndex(value, options)) &&
    new Set(selections).size === selections.length;
}

function validateQuestion(question, index) {
  const prefix = `第 ${index + 1} 题`;
  if (!question || typeof question !== "object" || Array.isArray(question)) return `${prefix}不是有效对象`;
  if (!hasText(question.id)) return `${prefix}缺少唯一 id`;
  if (!Object.hasOwn(QUESTION_TYPES, question.type)) return `${prefix}的 type 必须是 choice、fill、judge 或 recite`;
  if (!hasText(question.prompt)) return `${prefix}缺少题干 prompt`;
  if (!hasText(question.analysis)) return `${prefix}缺少答案解析 analysis`;
  if (question.images !== undefined && (!Array.isArray(question.images) || question.images.some((image) =>
    typeof image !== "string" || !/^[a-z0-9][a-z0-9-]*\.webp$/.test(image)))) {
    return `${prefix}的 images 必须是本题库中的 WebP 图片文件名数组`;
  }

  if (["choice", "multiple", "match"].includes(question.type) && !validOptionList(question.options)) {
    return `${prefix}的 options 至少需要两个非空选项`;
  }
  if (question.type === "choice" && !isOptionIndex(question.answer, question.options)) {
    return `${prefix}的单选题 answer 必须是从 0 开始的选项序号`;
  }
  if (question.type === "multiple" && !validSelections(question.answer, question.options)) {
    return `${prefix}的多选题 answer 必须是有效且不重复的选项序号数组`;
  }
  if (question.type === "match") {
    if (!validOptionList(question.items)) return `${prefix}的连线题 items 至少需要两个非空待匹配项`;
    if (!validSelections(question.answer, question.options) || question.answer.length !== question.items.length) {
      return `${prefix}的连线题 answer 必须为每个待匹配项指定一个有效且不重复的选项序号`;
    }
  }
  if (question.type === "judge" && typeof question.answer !== "boolean") return `${prefix}的判断题 answer 必须是 true 或 false`;
  if (question.type === "fill") {
    if (!Array.isArray(question.answer) || question.answer.length === 0 || question.answer.some((item) => !hasText(item))) {
      return `${prefix}的填空题 answer 必须是非空字符串数组`;
    }
    if (question.alternatives !== undefined && (!Array.isArray(question.alternatives) || question.alternatives.some((items) => !Array.isArray(items) || items.some((item) => !hasText(item))))) {
      return `${prefix}的 alternatives 必须是与各空对应的字符串数组`;
    }
  }
  if (["clue", "recite"].includes(question.type)) {
    if (!hasText(question.answer)) return `${prefix}的 answer 必须是非空字符串`;
    if (question.alternatives !== undefined && (!Array.isArray(question.alternatives) || !question.alternatives.every(hasText))) {
      return `${prefix}的 alternatives 必须是字符串数组`;
    }
  }
  return null;
}

export function validateQuestionBank(value) {
  const questions = Array.isArray(value) ? value : value?.questions;
  if (!Array.isArray(questions) || questions.length === 0) {
    return { valid: false, errors: ["题库应为非空数组，或包含 questions 数组的对象"], questions: [] };
  }
  const errors = questions.map(validateQuestion).filter(Boolean);
  const ids = new Set();
  questions.forEach((question, index) => {
    if (question?.id && ids.has(question.id)) errors.push(`第 ${index + 1} 题的 id「${question.id}」重复`);
    ids.add(question?.id);
  });
  return { valid: errors.length === 0, errors, questions };
}

export function countByType(bank) {
  return Object.keys(QUESTION_TYPES).reduce((counts, type) => {
    counts[type] = bank.filter((question) => question.type === type).length;
    return counts;
  }, {});
}

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function generatePaper(bank, requestedCounts, random = Math.random) {
  const validation = validateQuestionBank(bank);
  if (!validation.valid) throw new Error(`题库格式错误：${validation.errors[0]}`);
  const questions = [];
  Object.keys(QUESTION_TYPES).forEach((type) => {
    const count = Number(requestedCounts[type] ?? 0);
    if (!Number.isInteger(count) || count < 0) throw new Error(`${QUESTION_TYPES[type]}题量必须是非负整数`);
    const pool = bank.filter((question) => question.type === type);
    if (count > pool.length) throw new Error(`${QUESTION_TYPES[type]}最多可选 ${pool.length} 题`);
    questions.push(...shuffle(pool, random).slice(0, count));
  });
  if (questions.length === 0) throw new Error("请至少选择一道题");
  return shuffle(questions, random).map((question) => structuredClone(question));
}

function answerMatches(actual, accepted) {
  const normalized = normalizeAnswer(actual);
  return normalized.length > 0 && accepted.some((item) => normalized === normalizeAnswer(item));
}

export function gradeQuestion(question, userAnswer) {
  if (question.type === "choice") {
    return (typeof userAnswer === "number" || hasText(userAnswer)) && Number(userAnswer) === question.answer;
  }
  if (question.type === "multiple") {
    return validSelections(userAnswer, question.options) && userAnswer.length === question.answer.length &&
      question.answer.every((value) => userAnswer.includes(value));
  }
  if (question.type === "match") {
    return Array.isArray(userAnswer) && userAnswer.length === question.answer.length &&
      question.answer.every((value, index) => userAnswer[index] === value);
  }
  if (question.type === "judge") {
    const parsed = userAnswer === true || userAnswer === "true" ? true : userAnswer === false || userAnswer === "false" ? false : null;
    return parsed !== null && parsed === question.answer;
  }
  if (question.type === "fill") {
    if (!Array.isArray(userAnswer) || userAnswer.length !== question.answer.length) return false;
    return question.answer.every((expected, index) => {
      const accepted = [expected, ...(question.alternatives?.[index] ?? [])];
      return answerMatches(userAnswer[index], accepted);
    });
  }
  if (["clue", "recite"].includes(question.type)) return answerMatches(userAnswer, [question.answer, ...(question.alternatives ?? [])]);
  return false;
}

function formatMatches(question, selections) {
  return question.items.map((item, index) => `${item} → ${question.options[selections[index]] ?? "未配对"}`).join("\n");
}

export function formatCorrectAnswer(question) {
  if (question.type === "choice") return question.options[question.answer];
  if (question.type === "multiple") return question.answer.map((index) => question.options[index]).join(" / ");
  if (question.type === "match") return formatMatches(question, question.answer);
  if (question.type === "judge") return question.answer ? "正确" : "错误";
  if (question.type === "fill") return question.answer.join(" / ");
  return question.answer;
}

export function formatUserAnswer(question, answer) {
  if (question.type === "multiple" || question.type === "match") {
    if (!Array.isArray(answer) || !answer.some((index) => isOptionIndex(index, question.options))) return "未作答";
    if (question.type === "match") return formatMatches(question, answer);
    return answer.map((index) => question.options[index]).filter(Boolean).join(" / ");
  }
  if (answer === undefined || answer === null || answer === "" || (Array.isArray(answer) && answer.every((item) => !item))) return "未作答";
  if (question.type === "choice") return question.options[Number(answer)] ?? "未作答";
  if (question.type === "judge") return answer === true || answer === "true" ? "正确" : "错误";
  if (question.type === "fill") return answer.join(" / ") || "未作答";
  return String(answer);
}

export function isAnswered(question, answer) {
  if (question.type === "multiple") return validSelections(answer, question.options);
  if (question.type === "match") return Array.isArray(answer) && answer.length === question.items.length &&
    question.items.every((_, index) => isOptionIndex(answer[index], question.options));
  if (question.type === "fill") return Array.isArray(answer) && answer.length === question.answer.length &&
    question.answer.every((_, index) => hasText(answer[index]));
  if (question.type === "choice" || question.type === "judge") return answer !== undefined && answer !== null && answer !== "";
  return hasText(answer);
}

export function gradePaper(questions, answers) {
  if (!Array.isArray(questions) || questions.length === 0) throw new Error("试卷不能为空");
  const details = questions.map((question) => {
    const userAnswer = answers?.[question.id];
    return {
      question: structuredClone(question),
      userAnswer: structuredClone(userAnswer),
      correct: gradeQuestion(question, userAnswer),
    };
  });
  const correctCount = details.filter((item) => item.correct).length;
  return {
    score: Math.round((correctCount / questions.length) * 100),
    correctCount,
    wrongCount: questions.length - correctCount,
    total: questions.length,
    details,
  };
}

export function calculateStatistics(history) {
  if (!Array.isArray(history) || history.length === 0) return { attempts: 0, average: 0, best: 0, accuracy: 0, answered: 0 };
  const attempts = history.length;
  const totalScore = history.reduce((sum, record) => sum + Number(record.score || 0), 0);
  const totalCorrect = history.reduce((sum, record) => sum + Number(record.correctCount || 0), 0);
  const answered = history.reduce((sum, record) => sum + Number(record.total || 0), 0);
  return {
    attempts,
    average: Math.round(totalScore / attempts),
    best: Math.max(...history.map((record) => Number(record.score || 0))),
    accuracy: answered ? Math.round((totalCorrect / answered) * 100) : 0,
    answered,
  };
}

export function collectMistakes(history) {
  const mistakes = new Map();
  for (const record of history ?? []) {
    for (const detail of record.details ?? []) {
      if (detail.correct || !detail.question?.id) continue;
      const current = mistakes.get(detail.question.id) ?? {
        question: structuredClone(detail.question),
        count: 0,
        lastWrongAt: record.submittedAt,
      };
      current.count += 1;
      if (new Date(record.submittedAt) > new Date(current.lastWrongAt)) current.lastWrongAt = record.submittedAt;
      mistakes.set(detail.question.id, current);
    }
  }
  return [...mistakes.values()].sort((a, b) => b.count - a.count || new Date(b.lastWrongAt) - new Date(a.lastWrongAt));
}
