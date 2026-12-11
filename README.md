# 诗卷 · 中文诗词自动考试系统

一个可直接部署到 GitHub Pages 的纯前端中文诗词考试系统。支持随机组卷、自动批改、考试倒计时、成绩统计、错题再练及 JSON 题库导入。无需账号或后端，自定义题目与学习记录保存在当前浏览器的 LocalStorage 中。

## 功能

- 支持单选、多选、填空、判断、连线、线索和默写题
- 按题型自定义题量并随机组卷
- 倒计时、到时自动交卷和逐题自动判分
- 成绩、正确率、用时及历史统计
- 错题自动归集、答案解析与错题重复练习
- JSON 题库导入、格式校验、同 ID 覆盖及题库导出
- 未完成试卷自动保存，刷新页面后可继续作答
- 响应式布局，适配电脑、iPad 和手机
- 原生 HTML、CSS、JavaScript，无框架、无运行时依赖

## 本地运行

需要 Node.js 18+（运行测试）和 Python 3（启动静态服务器）。

```bash
npm test
npm start
```

然后访问 <http://localhost:4173>。也可以使用任意静态文件服务器打开项目根目录；不要直接以 `file://` 打开，因为浏览器会限制 ES Modules。

## 题库导入

系统默认使用《26年秋诗词题型参考（含答案）》的 200 道题，包含 91 道单选、50 道多选、20 道填空、30 道判断、7 道连线和 2 道线索题。题图会随试卷和解析显示。题库保留原参考答案，原件没有解析的题目会明确标注。第 157 题的宫格实际有 12 个字，网站按题图修正了题干数量。

打开新版网站即可使用新题库。旧版默认示例题会被替换，自定义题目、考试记录和进行中的试卷仍可使用。[查看秋季题库 JSON](banks/autumn-2026.json)

在“题库”页面选择“导入题库”，上传 JSON 文件或粘贴 JSON。顶层可直接使用数组，也可使用 `{ "questions": [...] }`。每道题都必须包含唯一 `id`、题型 `type`、题干 `prompt`、答案 `answer` 和解析 `analysis`。

```json
[
  {
    "id": "choice-demo-1",
    "type": "choice",
    "prompt": "“诗仙”指哪位诗人？",
    "options": ["李白", "杜甫", "王维", "白居易"],
    "answer": 0,
    "analysis": "李白被后世誉为“诗仙”。",
    "source": "文学常识"
  },
  {
    "id": "fill-demo-1",
    "type": "fill",
    "prompt": "海内存知己，______。",
    "answer": ["天涯若比邻"],
    "alternatives": [[]],
    "analysis": "出自王勃《送杜少府之任蜀州》。"
  },
  {
    "id": "judge-demo-1",
    "type": "judge",
    "prompt": "《静夜思》的作者是李白。",
    "answer": true,
    "analysis": "判断正确。"
  },
  {
    "id": "recite-demo-1",
    "type": "recite",
    "prompt": "默写《静夜思》后两句。",
    "answer": "举头望明月，低头思故乡。",
    "alternatives": [],
    "analysis": "由望月自然引出思乡。"
  }
]
```

字段说明：

| 字段 | 说明 |
| --- | --- |
| `type` | 单选 `choice`、多选 `multiple`、填空 `fill`、判断 `judge`、连线 `match`、线索 `clue`、默写 `recite` |
| `answer` | 单选用从 `0` 开始的选项序号。多选和连线用选项序号数组。填空用字符串数组，判断用布尔值，线索和默写用字符串。 |
| `options` | 单选、多选及连线题的选项字符串数组 |
| `items` | 连线题左侧的待匹配项字符串数组。`answer` 按这些项目的顺序填写。 |
| `alternatives` | 可选。填空题是每一空对应的可接受答案数组。线索和默写题是其他可接受答案的数组。 |
| `images` | 可选。已部署在 `assets/questions/` 中的 WebP 题图文件名数组。 |
| `source` | 可选，诗词出处或知识来源 |

填空、线索和默写题判分时会忽略空格、常见中英文标点和英文大小写。多选题须选中全部正确选项，顺序不限。连线题须全部配对正确。导入时遇到已有 ID，会使用新题覆盖原题。

## 数据存储

以下数据保存在浏览器 LocalStorage：

- `poetryExam.bank.v1`：自定义题目及对默认题库的覆盖
- `poetryExam.history.v1`：最近 100 次考试记录
- `poetryExam.session.v1`：未完成的考试与当前答案

浏览器清除站点数据后记录会消失。可在题库页面先导出 JSON 备份自定义题库。

## 测试

```bash
npm test
```

测试使用 Node.js 内置测试器，覆盖题库校验、题图完整性、各题型判分、随机组卷、整卷计分、成绩统计、错题归集和本地题库迁移。

## 部署到 GitHub Pages

1. 将代码推送到 GitHub 仓库的默认分支。
2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment** 中选择 **Deploy from a branch**。
4. 选择默认分支和 `/ (root)` 目录后保存。

项目中的路径均为相对路径，可直接部署在 `https://<用户名>.github.io/<仓库名>/` 子路径下，无需修改配置。

## 项目结构

```text
.
├── index.html          # 页面结构
├── css/style.css       # 视觉与响应式样式
├── js/app.js           # 页面交互、考试流程与渲染
├── js/core.js          # 可测试的组卷、判分与统计逻辑
├── js/data.js          # 题库合并与备用示例题
├── banks/              # 秋季题库 JSON
├── assets/questions/   # 秋季题库题图
├── js/storage.js       # LocalStorage 持久化适配层
└── tests/              # Node.js 自动化测试
```

## 浏览器支持

推荐使用最新版 Chrome、Edge、Safari 或 Firefox。应用使用原生 ES Modules、`structuredClone` 和 `<dialog>`，支持现代桌面与移动浏览器。
