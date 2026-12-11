export const sampleQuestionBank = [
  {
    id: "choice-001", type: "choice", prompt: "“但愿人长久，千里共婵娟”出自哪位词人？",
    options: ["苏轼", "辛弃疾", "李清照", "柳永"], answer: 0,
    analysis: "此句出自北宋苏轼《水调歌头·明月几时有》，“婵娟”在此指明月。", source: "苏轼《水调歌头》"
  },
  {
    id: "choice-002", type: "choice", prompt: "下列诗句中，描写长江景象的是哪一句？",
    options: ["黄河远上白云间", "孤帆远影碧空尽", "大漠孤烟直", "飞流直下三千尺"], answer: 1,
    analysis: "“孤帆远影碧空尽，唯见长江天际流”描绘了长江送别之景。", source: "李白《黄鹤楼送孟浩然之广陵》"
  },
  {
    id: "choice-003", type: "choice", prompt: "《钱塘湖春行》中，“谁家新燕啄春泥”的上一句是？",
    options: ["几处早莺争暖树", "乱花渐欲迷人眼", "浅草才能没马蹄", "绿杨阴里白沙堤"], answer: 0,
    analysis: "原句为“几处早莺争暖树，谁家新燕啄春泥”，写早春莺燕的生机。", source: "白居易《钱塘湖春行》"
  },
  {
    id: "choice-004", type: "choice", prompt: "“会当凌绝顶，一览众山小”中的“会当”意思是？",
    options: ["应当、终当", "相会", "恰好", "领会"], answer: 0,
    analysis: "“会当”是唐人口语，意为终当、定要，表现诗人登临绝顶的决心。", source: "杜甫《望岳》"
  },
  {
    id: "choice-005", type: "choice", prompt: "下列哪位诗人有“诗佛”之称？",
    options: ["李白", "杜甫", "王维", "白居易"], answer: 2,
    analysis: "王维诗画兼擅，作品常含禅意，后世称其为“诗佛”。", source: "文学常识"
  },
  {
    id: "fill-001", type: "fill", prompt: "补全诗句：海内存知己，______。", answer: ["天涯若比邻"],
    analysis: "诗人以开阔胸襟劝慰友人：只要知心，即使远在天涯也如近邻。", source: "王勃《送杜少府之任蜀州》"
  },
  {
    id: "fill-002", type: "fill", prompt: "补全诗句：______，江春入旧年。", answer: ["海日生残夜"],
    alternatives: [["海日生残夜，"]], analysis: "“生”“入”二字赋予自然景物以人的意志，写新旧交替。", source: "王湾《次北固山下》"
  },
  {
    id: "fill-003", type: "fill", prompt: "补全诗句：山重水复疑无路，______。", answer: ["柳暗花明又一村"],
    analysis: "此联既写山西村景色，也常用于比喻困境中出现转机。", source: "陆游《游山西村》"
  },
  {
    id: "fill-004", type: "fill", prompt: "补全诗句：______，西北望，射天狼。", answer: ["会挽雕弓如满月"],
    analysis: "词人借“天狼”代指侵扰边境的敌人，表达报国之志。", source: "苏轼《江城子·密州出猎》"
  },
  {
    id: "fill-005", type: "fill", prompt: "补全两处：______，______，风雨不动安如山。", answer: ["安得广厦千万间", "大庇天下寒士俱欢颜"],
    analysis: "杜甫由个人茅屋被破推己及人，表达忧国忧民的博大情怀。", source: "杜甫《茅屋为秋风所破歌》"
  },
  {
    id: "judge-001", type: "judge", prompt: "“采菊东篱下，悠然见南山”是陶渊明的诗句。", answer: true,
    analysis: "此句出自陶渊明《饮酒（其五）》，表现归隐生活的闲适自然。", source: "陶渊明《饮酒》"
  },
  {
    id: "judge-002", type: "judge", prompt: "《静夜思》中的“疑是地上霜”描写的是冬日清晨。", answer: false,
    analysis: "诗句写夜晚月光洒在床前，诗人一度误以为是地上的霜，并非冬日清晨实景。", source: "李白《静夜思》"
  },
  {
    id: "judge-003", type: "judge", prompt: "“人生自古谁无死，留取丹心照汗青”中的“汗青”指史册。", answer: true,
    analysis: "古代在火上烘烤青竹简使其出汗，便于书写，后以“汗青”代称史册。", source: "文天祥《过零丁洋》"
  },
  {
    id: "judge-004", type: "judge", prompt: "《泊秦淮》的作者是唐代诗人杜牧。", answer: true,
    analysis: "《泊秦淮》是杜牧夜泊秦淮时所作的七言绝句，借古讽今。", source: "杜牧《泊秦淮》"
  },
  {
    id: "judge-005", type: "judge", prompt: "“不畏浮云遮望眼，自缘身在最高层”出自王安石的《登鹳雀楼》。", answer: false,
    analysis: "诗句出自王安石《登飞来峰》；《登鹳雀楼》的作者是王之涣。", source: "王安石《登飞来峰》"
  },
  {
    id: "recite-001", type: "recite", prompt: "请默写李白《静夜思》的后两句。", answer: "举头望明月，低头思故乡。",
    analysis: "由“望”到“思”，动作与情感相接，将思乡之情写得含蓄而深沉。", source: "李白《静夜思》"
  },
  {
    id: "recite-002", type: "recite", prompt: "请默写王之涣《登鹳雀楼》的全诗。", answer: "白日依山尽，黄河入海流。欲穷千里目，更上一层楼。",
    analysis: "全诗将景物、哲理与向上进取的精神融为一体。", source: "王之涣《登鹳雀楼》"
  },
  {
    id: "recite-003", type: "recite", prompt: "请默写《论语》中表达“学与思相结合”的两句。", answer: "学而不思则罔，思而不学则殆。",
    analysis: "只学习而不思考会迷惘，只思考而不学习会疑惑，强调学思并重。", source: "《论语·为政》"
  },
  {
    id: "recite-004", type: "recite", prompt: "请默写刘禹锡《酬乐天扬州初逢席上见赠》中富含新旧事物更替哲理的两句。", answer: "沉舟侧畔千帆过，病树前头万木春。",
    analysis: "诗人以“沉舟”“病树”自比，同时展现新事物蓬勃发展的开阔气象。", source: "刘禹锡《酬乐天扬州初逢席上见赠》"
  },
  {
    id: "recite-005", type: "recite", prompt: "请默写龚自珍《己亥杂诗》中以落花自喻、表达奉献之心的两句。", answer: "落红不是无情物，化作春泥更护花。",
    analysis: "诗人以落花化泥护花作喻，表达离任后仍愿关心国家命运的情怀。", source: "龚自珍《己亥杂诗》"
  }
];

export const defaultQuestionBankURL = new URL("../banks/autumn-2026.json?v=autumn-2026-2", import.meta.url);

export function getCustomQuestions(savedBank, defaultBank) {
  const builtIns = new Map([...sampleQuestionBank, ...defaultBank].map((question) => [question.id, JSON.stringify(question)]));
  return savedBank.filter((question) => builtIns.get(question.id) !== JSON.stringify(question));
}

export function mergeQuestionBanks(defaultBank, customQuestions) {
  const merged = new Map(defaultBank.map((question) => [question.id, question]));
  for (const question of customQuestions) merged.set(question.id, question);
  return [...merged.values()];
}
