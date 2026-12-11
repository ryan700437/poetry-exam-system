import {
  QUESTION_TYPES,
  calculateStatistics,
  collectMistakes,
  countByType,
  formatCorrectAnswer,
  formatUserAnswer,
  generatePaper,
  gradePaper,
  isAnswered,
  shuffle,
  validateQuestionBank,
} from "./core.js?v=autumn-2026-2";
import { defaultQuestionBankURL, getCustomQuestions, mergeQuestionBanks, sampleQuestionBank } from "./data.js?v=autumn-2026-2";
import { createStorage } from "./storage.js";

const store = createStorage();
const typeShort = { choice: "单", multiple: "多", fill: "填", judge: "判", match: "连", clue: "猜", recite: "默" };
let defaultQuestionBank = [];
const state = {
  bank: [],
  customQuestions: [],
  history: store.loadHistory(),
  session: store.loadSession(),
  result: null,
  bankFilter: "all",
  counts: {},
  timerId: null,
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const uniqueId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[character]);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}分${rest ? `${rest}秒` : ""}`;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

function setHash(view) {
  if (location.hash.slice(1) === view) showView(view);
  else location.hash = view;
}

function showView(requestedView) {
  let view = requestedView || "home";
  if (view === "exam" && !state.session) view = "setup";
  if (view === "result" && !state.result) view = "history";
  $$(".view").forEach((section) => section.classList.toggle("active", section.dataset.view === view));
  $$("[data-view-link]").forEach((link) => link.classList.toggle("active", link.dataset.viewLink === view));
  $("#main-nav").classList.remove("open");
  $("#nav-toggle").setAttribute("aria-expanded", "false");
  if (view === "exam" && state.session) renderExam();
  if (view === "setup") renderSetup();
  if (view === "bank") renderBank();
  if (view === "mistakes") renderMistakes();
  if (view === "history") renderHistory();
  if (view === "home") renderHome();
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("#app").focus({ preventScroll: true });
}

function renderHome() {
  const stats = calculateStatistics(state.history);
  const bankCounts = countByType(state.bank);
  $("#home-stats").innerHTML = `
    <article class="stat-card"><span>今日可练</span><strong>${state.bank.length}</strong><small>道诗词题目</small></article>
    <article class="stat-card"><span>完成考试</span><strong>${stats.attempts}</strong><small>次记录</small></article>
    <article class="stat-card"><span>平均成绩</span><strong>${stats.average}</strong><small>满分 100</small></article>
    <article class="stat-card"><span>题型覆盖</span><strong>${Object.values(bankCounts).filter(Boolean).length}</strong><small>当前题库</small></article>`;
}

function initializeCounts() {
  const available = countByType(state.bank);
  Object.keys(QUESTION_TYPES).forEach((type) => {
    if (!Number.isInteger(state.counts[type])) state.counts[type] = Math.min(2, available[type]);
    state.counts[type] = Math.min(state.counts[type], available[type]);
  });
}

function renderSetup() {
  initializeCounts();
  const available = countByType(state.bank);
  $("#question-counts").innerHTML = Object.entries(QUESTION_TYPES).map(([type, label]) => `
    <div class="count-control">
      <div class="type-label"><i class="type-icon">${typeShort[type]}</i><span>${label}<small>题库 ${available[type]} 题</small></span></div>
      <div class="stepper">
        <button type="button" data-step="-1" data-type="${type}" aria-label="减少${label}">−</button>
        <input name="${type}" type="number" min="0" max="${available[type]}" value="${state.counts[type]}" aria-label="${label}数量" />
        <button type="button" data-step="1" data-type="${type}" aria-label="增加${label}">＋</button>
      </div>
    </div>`).join("");

  const resume = $("#resume-slot");
  if (state.session) {
    const answered = state.session.questions.filter((question) => isAnswered(question, state.session.answers[question.id])).length;
    resume.innerHTML = `<div class="resume-banner"><div><strong>有一场未完成的考试</strong><p>已作答 ${answered}/${state.session.questions.length} 题，剩余时间仍在继续。</p></div><button type="button" class="button primary" id="resume-exam">继续考试</button></div>`;
    $("#resume-exam").addEventListener("click", () => setHash("exam"));
  } else resume.innerHTML = "";
  updatePaperSummary();
}

function updatePaperSummary() {
  const total = Object.values(state.counts).reduce((sum, count) => sum + count, 0);
  $("#paper-summary").textContent = total ? `共 ${total} 题 · 每题等分 · 满分 100 分` : "请至少选择一道题";
  $("#exam-setup-form button[type='submit']").disabled = total === 0;
}

function startSession(questions, durationMinutes, mode = "random") {
  const startedAt = new Date().toISOString();
  state.session = {
    id: uniqueId(),
    mode,
    questions,
    answers: {},
    durationMinutes,
    startedAt,
    expiresAt: new Date(Date.now() + durationMinutes * 60_000).toISOString(),
  };
  store.saveSession(state.session);
  setHash("exam");
}

function renderQuestionImages(question) {
  if (!question.images?.length) return "";
  return `<div class="question-images">${question.images.map((image, index) => {
    const url = new URL(`../assets/questions/${encodeURIComponent(image)}`, import.meta.url);
    const label = question.images.length > 1 ? `图 ${String.fromCharCode(65 + index)}` : "题图";
    return `<figure><img src="${escapeHTML(url.href)}" alt="${label}" />${question.images.length > 1 ? `<figcaption>${label}</figcaption>` : ""}</figure>`;
  }).join("")}</div>`;
}

function renderQuestion(question, index) {
  let answerArea = "";
  const id = escapeHTML(question.id);
  const saved = state.session.answers[question.id];
  if (question.type === "choice" || question.type === "multiple") {
    const multiple = question.type === "multiple";
    answerArea = `<div class="options">${question.options.map((option, optionIndex) => {
      const checked = multiple ? saved?.includes(optionIndex) : saved != null && Number(saved) === optionIndex;
      return `<label class="option"><input type="${multiple ? "checkbox" : "radio"}" name="answer-${id}" data-question="${id}" value="${optionIndex}" ${checked ? "checked" : ""} /><span>${String.fromCharCode(65 + optionIndex)}. ${escapeHTML(option)}</span></label>`;
    }).join("")}</div>`;
  } else if (question.type === "judge") {
    answerArea = `<div class="options">
      <label class="option"><input type="radio" name="answer-${escapeHTML(question.id)}" data-question="${escapeHTML(question.id)}" value="true" ${saved === true || saved === "true" ? "checked" : ""} /><span>正确</span></label>
      <label class="option"><input type="radio" name="answer-${escapeHTML(question.id)}" data-question="${escapeHTML(question.id)}" value="false" ${saved === false || saved === "false" ? "checked" : ""} /><span>错误</span></label>
    </div>`;
  } else if (question.type === "fill") {
    answerArea = `<div class="blank-inputs">${question.answer.map((_, blankIndex) => `<label class="blank-row"><span>第 ${blankIndex + 1} 空</span><input class="answer-input" type="text" autocomplete="off" data-question="${escapeHTML(question.id)}" data-blank="${blankIndex}" value="${escapeHTML(saved?.[blankIndex] ?? "")}" placeholder="请输入诗句" /></label>`).join("")}</div>`;
  } else if (question.type === "match") {
    answerArea = `<div class="match-options">${question.items.map((item, itemIndex) => `
      <label class="match-row"><span>${itemIndex + 1}. ${escapeHTML(item)}</span>
        <select data-question="${id}" data-match="${itemIndex}">
          <option value="">请选择匹配项</option>
          ${question.options.map((option, optionIndex) => `<option value="${optionIndex}" ${saved?.[itemIndex] === optionIndex ? "selected" : ""}>${String.fromCharCode(65 + optionIndex)}. ${escapeHTML(option)}</option>`).join("")}
        </select>
      </label>`).join("")}</div>`;
  } else if (question.type === "clue") {
    answerArea = `<input class="answer-input" type="text" autocomplete="off" aria-label="线索题答案" data-question="${id}" value="${escapeHTML(saved)}" placeholder="请输入答案" />`;
  } else {
    answerArea = `<textarea class="answer-input" rows="4" data-question="${escapeHTML(question.id)}" placeholder="请在此默写，标点和空格不影响判分">${escapeHTML(saved ?? "")}</textarea>`;
  }
  return `<article class="question-card" id="question-${index + 1}">
    <div class="question-meta"><span class="question-number">第 ${index + 1} 题</span><span class="question-type">${QUESTION_TYPES[question.type]}</span></div>
    <p class="question-prompt">${escapeHTML(question.prompt)}</p>${renderQuestionImages(question)}${answerArea}
  </article>`;
}

function renderExam() {
  if (!state.session) return;
  $("#exam-form").innerHTML = state.session.questions.map(renderQuestion).join("") + `<button class="button primary wide" type="submit">完成并交卷</button>`;
  updateAnswerSheet();
  startTimer();
}

function updateAnswerSheet() {
  if (!state.session) return;
  const answered = state.session.questions.filter((question) => isAnswered(question, state.session.answers[question.id])).length;
  $("#answer-sheet").innerHTML = `<h2>答题卡</h2><div class="answer-progress">已答 ${answered} / ${state.session.questions.length} 题</div>
    <div class="answer-dots">${state.session.questions.map((question, index) => `<button type="button" class="answer-dot ${isAnswered(question, state.session.answers[question.id]) ? "answered" : ""}" data-jump="${index + 1}">${index + 1}</button>`).join("")}</div>
    <button type="button" class="button primary" id="submit-exam">完成并交卷</button>
    <button type="button" class="text-button" id="abandon-exam">暂不作答，退出考试</button>`;
}

function captureAnswer(target) {
  if (!state.session || !target.dataset.question) return;
  const question = state.session.questions.find((item) => item.id === target.dataset.question);
  if (!question) return;
  if (question.type === "choice") state.session.answers[question.id] = Number(target.value);
  else if (question.type === "multiple") {
    const selected = new Set(state.session.answers[question.id]);
    const option = Number(target.value);
    if (target.checked) selected.add(option);
    else selected.delete(option);
    state.session.answers[question.id] = [...selected].sort((a, b) => a - b);
  }
  else if (question.type === "judge") state.session.answers[question.id] = target.value === "true";
  else if (question.type === "fill") {
    const values = state.session.answers[question.id] ?? Array(question.answer.length).fill("");
    values[Number(target.dataset.blank)] = target.value;
    state.session.answers[question.id] = values;
  } else if (question.type === "match") {
    const values = state.session.answers[question.id] ?? Array(question.items.length).fill(null);
    values[Number(target.dataset.match)] = target.value === "" ? null : Number(target.value);
    state.session.answers[question.id] = values;
  } else state.session.answers[question.id] = target.value;
  store.saveSession(state.session);
  updateAnswerSheet();
}

function startTimer() {
  clearInterval(state.timerId);
  const tick = () => {
    if (!state.session) return clearInterval(state.timerId);
    const remaining = Math.max(0, Math.ceil((new Date(state.session.expiresAt).getTime() - Date.now()) / 1000));
    const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
    const seconds = String(remaining % 60).padStart(2, "0");
    $("#timer strong").textContent = `${minutes}:${seconds}`;
    $("#timer").classList.toggle("warning", remaining <= 60);
    if (remaining <= 0) {
      clearInterval(state.timerId);
      submitExam("timeout");
    }
  };
  tick();
  state.timerId = setInterval(tick, 1000);
}

function scoreMessage(score) {
  if (score === 100) return "满卷生辉，诗心通明";
  if (score >= 85) return "学有所成，再读更深";
  if (score >= 60) return "已有根基，温故可进";
  return "诗路漫漫，从错题再出发";
}

function submitExam(reason = "manual") {
  if (!state.session) return;
  if (reason === "manual") {
    const unanswered = state.session.questions.filter((question) => !isAnswered(question, state.session.answers[question.id])).length;
    const message = unanswered ? `还有 ${unanswered} 题未作答，确定交卷吗？` : "确定提交试卷吗？";
    if (!window.confirm(message)) return;
  }
  const session = state.session;
  const graded = gradePaper(session.questions, session.answers);
  const elapsed = Math.max(0, Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000));
  const record = {
    id: session.id,
    mode: session.mode,
    startedAt: session.startedAt,
    submittedAt: new Date().toISOString(),
    durationSeconds: Math.min(elapsed, session.durationMinutes * 60),
    submitReason: reason,
    ...graded,
  };
  state.history = store.addHistory(record);
  store.clearSession();
  state.session = null;
  state.result = record;
  clearInterval(state.timerId);
  renderResult(record);
  renderHome();
  if (reason === "timeout") showToast("考试时间已到，系统已自动交卷");
  setHash("result");
}

function renderResult(record) {
  const correctRate = Math.round((record.correctCount / record.total) * 100);
  $("#result-content").innerHTML = `<div class="result-hero">
    <div class="score-ring"><strong>${record.score}</strong><span>总分 / 100</span></div>
    <h1 id="result-title">${scoreMessage(record.score)}</h1>
    <p>答对 ${record.correctCount} 题，答错 ${record.wrongCount} 题 · 用时 ${formatDuration(record.durationSeconds)}</p>
    <div class="result-actions"><button type="button" class="button primary" data-go="setup">再考一次</button><button type="button" class="button ghost" data-go="mistakes">查看错题本</button></div>
  </div>
  <div class="result-summary">
    <div class="summary-card"><span>本次得分</span><strong>${record.score}</strong></div>
    <div class="summary-card"><span>正确率</span><strong>${correctRate}%</strong></div>
    <div class="summary-card"><span>答对题数</span><strong>${record.correctCount}/${record.total}</strong></div>
    <div class="summary-card"><span>交卷方式</span><strong>${record.submitReason === "timeout" ? "到时" : "主动"}</strong></div>
  </div>
  <div class="section-heading"><p class="eyebrow">答案解析</p><h2>逐题回顾</h2></div>
  <div class="review-list">${record.details.map((detail, index) => `<article class="review-card ${detail.correct ? "" : "wrong"}">
    <div class="review-title"><h3>${index + 1}. ${escapeHTML(detail.question.prompt)}</h3><span class="status-mark">${detail.correct ? "✓ 回答正确" : "× 回答错误"}</span></div>
    ${renderQuestionImages(detail.question)}
    <div class="answer-compare"><div class="answer-box"><span>你的答案</span>${escapeHTML(formatUserAnswer(detail.question, detail.userAnswer))}</div><div class="answer-box"><span>参考答案</span>${escapeHTML(formatCorrectAnswer(detail.question))}</div></div>
    <p class="analysis"><strong>解析：</strong>${escapeHTML(detail.question.analysis)}</p>
  </article>`).join("")}</div>`;
}

function renderBank() {
  const counts = countByType(state.bank);
  $("#bank-overview").innerHTML = `<div class="summary-card"><span>题目总数</span><strong>${state.bank.length}</strong></div>${Object.entries(QUESTION_TYPES).map(([type, label]) => `<div class="summary-card"><span>${label}</span><strong>${counts[type]}</strong></div>`).join("")}`;
  $("#bank-filters").innerHTML = `<button class="filter-chip ${state.bankFilter === "all" ? "active" : ""}" data-filter="all">全部 ${state.bank.length}</button>${Object.entries(QUESTION_TYPES).map(([type, label]) => `<button class="filter-chip ${state.bankFilter === type ? "active" : ""}" data-filter="${type}">${label} ${counts[type]}</button>`).join("")}`;
  const questions = state.bankFilter === "all" ? state.bank : state.bank.filter((question) => question.type === state.bankFilter);
  $("#bank-list").innerHTML = questions.length ? questions.map((question) => `<div class="bank-item"><span class="question-type">${QUESTION_TYPES[question.type]}</span><p title="${escapeHTML(question.prompt)}">${escapeHTML(question.prompt)}</p><small>${escapeHTML(question.source || "自定义题目")}</small></div>`).join("") : `<div class="empty-state"><div class="empty-icon">空</div><p>该分类暂无题目</p></div>`;
}

function renderMistakes() {
  const mistakes = collectMistakes(state.history);
  $("#practice-mistakes").disabled = mistakes.length === 0;
  $("#mistakes-content").innerHTML = mistakes.length ? `<div class="mistake-list">${mistakes.map((item) => `<article class="mistake-card"><div><span class="question-type">${QUESTION_TYPES[item.question.type]}</span><h3>${escapeHTML(item.question.prompt)}</h3><div class="mistake-meta"><span>${escapeHTML(item.question.source || "自定义题目")}</span><span>最近错于 ${formatDate(item.lastWrongAt)}</span></div></div><div class="mistake-count"><strong>${item.count}</strong><span>次答错</span></div></article>`).join("")}</div>` : `<div class="empty-state"><div class="empty-icon">✓</div><h2>这里还没有错题</h2><p>完成一场考试后，答错的题目会自动出现在这里。</p><button class="button primary" type="button" data-go="setup">开始考试</button></div>`;
}

function renderHistory() {
  const stats = calculateStatistics(state.history);
  $("#history-stats").innerHTML = `<div class="history-summary"><div class="summary-card"><span>考试次数</span><strong>${stats.attempts}</strong></div><div class="summary-card"><span>平均分</span><strong>${stats.average}</strong></div><div class="summary-card"><span>最高分</span><strong>${stats.best}</strong></div><div class="summary-card"><span>累计正确率</span><strong>${stats.accuracy}%</strong></div></div>`;
  $("#history-list").innerHTML = state.history.length ? `<div class="history-list">${state.history.map((record, index) => `<article class="history-row"><div><h3>${record.mode === "mistakes" ? "错题巩固练习" : `诗词综合试卷 ${state.history.length - index}`}</h3><small>${formatDate(record.submittedAt)} · 共 ${record.total} 题</small></div><small>答对 ${record.correctCount}/${record.total}</small><strong class="history-score">${record.score} 分</strong><button class="icon-button" type="button" data-history="${escapeHTML(record.id)}" aria-label="查看本次解析">›</button></article>`).join("")}</div>` : `<div class="empty-state"><div class="empty-icon">卷</div><h2>还没有考试记录</h2><p>完成的试卷与成绩会保存在当前浏览器。</p><button class="button primary" type="button" data-go="setup">开始第一场考试</button></div>`;
}

function mergeImportedQuestions(questions) {
  const customQuestions = mergeQuestionBanks(state.customQuestions, questions);
  if (!store.saveBank(customQuestions)) throw new Error("无法保存题库，请检查浏览器存储空间后重试。");
  state.customQuestions = customQuestions;
  state.bank = mergeQuestionBanks(defaultQuestionBank, customQuestions);
  initializeCounts();
  renderBank();
  renderHome();
}

function downloadJSON(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const go = event.target.closest("[data-go], [data-view-link]");
    if (go) {
      event.preventDefault();
      setHash(go.dataset.go || go.dataset.viewLink);
      return;
    }
    const step = event.target.closest("[data-step]");
    if (step) {
      const type = step.dataset.type;
      const max = countByType(state.bank)[type];
      state.counts[type] = Math.max(0, Math.min(max, state.counts[type] + Number(step.dataset.step)));
      $(`#question-counts input[name='${type}']`).value = state.counts[type];
      updatePaperSummary();
      return;
    }
    const jump = event.target.closest("[data-jump]");
    if (jump) $(`#question-${jump.dataset.jump}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    const filter = event.target.closest("[data-filter]");
    if (filter) { state.bankFilter = filter.dataset.filter; renderBank(); }
    const historyButton = event.target.closest("[data-history]");
    if (historyButton) {
      state.result = state.history.find((record) => record.id === historyButton.dataset.history);
      renderResult(state.result);
      setHash("result");
    }
    if (event.target.closest("#submit-exam")) submitExam();
    if (event.target.closest("#abandon-exam") && window.confirm("退出后将清除本场作答，确定退出吗？")) {
      store.clearSession(); state.session = null; clearInterval(state.timerId); setHash("setup");
    }
  });

  $("#nav-toggle").addEventListener("click", () => {
    const open = $("#main-nav").classList.toggle("open");
    $("#nav-toggle").setAttribute("aria-expanded", String(open));
  });

  $("#question-counts").addEventListener("input", (event) => {
    if (!event.target.matches("input[type='number']")) return;
    const max = Number(event.target.max);
    state.counts[event.target.name] = Math.max(0, Math.min(max, Number(event.target.value) || 0));
    event.target.value = state.counts[event.target.name];
    updatePaperSummary();
  });

  $("#exam-setup-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.session && !window.confirm("开始新考试将清除未完成的试卷，是否继续？")) return;
    try {
      const paper = generatePaper(state.bank, state.counts);
      startSession(paper, Number($("#duration").value));
    } catch (error) { showToast(error.message); }
  });

  $("#exam-form").addEventListener("input", (event) => captureAnswer(event.target));
  $("#exam-form").addEventListener("change", (event) => captureAnswer(event.target));
  $("#exam-form").addEventListener("submit", (event) => { event.preventDefault(); submitExam(); });

  $("#practice-mistakes").addEventListener("click", () => {
    const questions = shuffle(collectMistakes(state.history).map((item) => item.question)).slice(0, 10);
    if (!questions.length) return showToast("目前还没有错题");
    startSession(questions, Math.max(5, questions.length * 2), "mistakes");
  });

  const dialog = $("#import-dialog");
  $("#open-import").addEventListener("click", () => { $("#import-message").textContent = ""; dialog.showModal(); });
  $("#bank-file").addEventListener("change", async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    $("#file-name").textContent = file.name;
    $("#bank-json").value = await file.text();
  });
  $("#import-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.submitter?.value === "cancel") return dialog.close();
    const message = $("#import-message");
    try {
      const parsed = JSON.parse($("#bank-json").value);
      const validation = validateQuestionBank(parsed);
      if (!validation.valid) throw new Error(validation.errors.slice(0, 3).join("；"));
      mergeImportedQuestions(validation.questions);
      dialog.close();
      $("#bank-json").value = "";
      $("#bank-file").value = "";
      $("#file-name").textContent = "支持 .json 格式";
      showToast(`成功导入 ${validation.questions.length} 道题`);
    } catch (error) { message.textContent = error instanceof SyntaxError ? "JSON 格式无法解析，请检查逗号和引号。" : error.message; }
  });
  $("#export-bank").addEventListener("click", () => downloadJSON("诗词题库.json", state.bank));
  $("#download-template").addEventListener("click", () => {
    const examples = [...sampleQuestionBank, ...defaultQuestionBank];
    const template = Object.keys(QUESTION_TYPES).map((type) => examples.find((question) => question.type === type)).filter(Boolean);
    downloadJSON("题库导入模板.json", template);
  });

  window.addEventListener("hashchange", () => showView(location.hash.slice(1)));
}

async function init() {
  try {
    const response = await fetch(defaultQuestionBankURL, { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = validateQuestionBank(await response.json());
    if (!result.valid) throw new Error(result.errors[0]);
    defaultQuestionBank = result.questions;
  } catch {
    $("#bank-load-notice").hidden = false;
    $("#retry-bank-load").addEventListener("click", () => location.reload());
  }
  const saved = validateQuestionBank(store.loadBank([]));
  state.customQuestions = saved.valid ? getCustomQuestions(saved.questions, defaultQuestionBank) : [];
  state.bank = mergeQuestionBanks(defaultQuestionBank, state.customQuestions);
  initializeCounts();
  bindEvents();
  renderHome();
  renderSetup();
  renderBank();
  renderMistakes();
  renderHistory();
  if (state.session && new Date(state.session.expiresAt).getTime() <= Date.now()) {
    submitExam("timeout");
  } else {
    showView(location.hash.slice(1) || "home");
  }
}

init();
