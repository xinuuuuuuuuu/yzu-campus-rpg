// =====================================================
// data.js：遊戲資料（地圖、物件、任務、道具、徽章、身份卡）
// 只放「資料」，不放流程。流程寫在 story.js 和 game.js。
// =====================================================

// ----- 地圖 -----
// 每張地圖上方 5 格是真實照片橫幅（不能走），下方 7 列 × 16 格是地面。
// 地面符號：
//   .  一般地面      :  第二種地面（草地／地毯）
//   #  牆（不能走）  h  樹籬（不能走）
//   T  樹（不能走）  f  花圃（不能走）
const MAPS = {
  gate: {
    name: "校門口",
    band: "images/gate.png",
    floor: "stone",
    tiles: [
      "hh..........hhhh",
      "T...::::::...hTT",
      "....::::::......",
      "....::::::......",
      "....::::::......",
      "T...........ffff",
      "TT..........ffff"
    ],
    exits: [
      { x: 15, y: 2, to: "plaza", tx: 1, ty: 2 },
      { x: 15, y: 3, to: "plaza", tx: 1, ty: 3, label: "→ 五館廣場" },
      { x: 15, y: 4, to: "plaza", tx: 1, ty: 4 }
    ]
  },

  plaza: {
    name: "五館廣場",
    band: "images/plaza.png",
    floor: "grass",
    tiles: [
      "hhhhhhh..hhhhhhh",
      "T.............TT",
      "................",
      "................",
      "................",
      "TT.....ff......T",
      "TTT.TTTTTTTT.TTT"
    ],
    exits: [
      { x: 0, y: 2, to: "gate", tx: 14, ty: 2 },
      { x: 0, y: 3, to: "gate", tx: 14, ty: 3, label: "← 校門口" },
      { x: 0, y: 4, to: "gate", tx: 14, ty: 4 },
      { x: 15, y: 2, to: "cafe", tx: 1, ty: 2 },
      { x: 15, y: 3, to: "cafe", tx: 1, ty: 3, label: "學餐 →" },
      { x: 15, y: 4, to: "cafe", tx: 1, ty: 4 },
      { x: 7, y: 0, to: "hall", tx: 7, ty: 5, need: "handbook", label: "五館入口" },
      { x: 8, y: 0, to: "hall", tx: 8, ty: 5, need: "handbook" },
      { x: 3, y: 6, to: "library", tx: 7, ty: 5, label: "↓ 圖書館" },
      { x: 12, y: 6, to: "b7", tx: 7, ty: 5, label: "↓ 七館・全家" }
    ]
  },

  hall: {
    name: "教學大樓走廊",
    band: "images/hall.png",
    floor: "indoor",
    tiles: [
      "################",
      "................",
      "................",
      "................",
      "................",
      "................",
      "#######..#######"
    ],
    exits: [
      { x: 7, y: 6, to: "plaza", tx: 7, ty: 1, label: "↓ 回廣場" },
      { x: 8, y: 6, to: "plaza", tx: 8, ty: 1 }
    ]
  },

  classroom: {
    name: "A302 教室",
    band: "blackboard",
    floor: "wood",
    tiles: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "#######..#######"
    ],
    exits: [
      { x: 7, y: 6, to: "hall", tx: 9, ty: 1, label: "↓ 走廊" },
      { x: 8, y: 6, to: "hall", tx: 9, ty: 1 }
    ]
  },

  cafe: {
    name: "學餐",
    band: "images/campus.png",
    floor: "tile",
    tiles: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    exits: [
      { x: 0, y: 2, to: "plaza", tx: 14, ty: 2 },
      { x: 0, y: 3, to: "plaza", tx: 14, ty: 3, label: "← 廣場" },
      { x: 0, y: 4, to: "plaza", tx: 14, ty: 4 }
    ]
  },

  library: {
    name: "圖書館",
    band: "images/library.png",
    floor: "carpet",
    tiles: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "#######..#######"
    ],
    exits: [
      { x: 7, y: 6, to: "plaza", tx: 3, ty: 5, label: "↓ 回廣場" },
      { x: 8, y: 6, to: "plaza", tx: 3, ty: 5 }
    ]
  },

  b7: {
    name: "七館：電腦教室・全家",
    band: "split",
    floor: "indoor",
    tiles: [
      "........#.......",
      "........#.......",
      "........#.......",
      "................",
      "................",
      "................",
      "#######..#######"
    ],
    exits: [
      { x: 7, y: 6, to: "plaza", tx: 12, ty: 5, label: "↓ 回廣場" },
      { x: 8, y: 6, to: "plaza", tx: 12, ty: 5 }
    ]
  }
};

// 不能走的地面符號
const SOLID_TILES = ["#", "h", "T", "f"];

// ----- 地圖上的物件（NPC、可調查的東西） -----
// look：外觀（CSS class）；w：寬幾格；label：頭上的小牌子
// 物件什麼時候出現由 story.js 的 isVisible() 決定
const OBJECTS = [
  // 校門口
  { id: "bench", map: "gate", x: 3, y: 0, w: 2, look: "t-bench", label: "長椅" },
  { id: "board", map: "gate", x: 9, y: 0, look: "t-board", label: "公告欄" },
  { id: "treeSpot", map: "gate", x: 1, y: 1, look: "t-bush", label: "樹下" },
  { id: "youEnd", map: "gate", x: 10, y: 3, look: "sprite c-you", name: "小悠" },

  // 五館廣場
  { id: "you", map: "plaza", x: 5, y: 2, look: "sprite c-you", name: "小悠" },
  { id: "club", map: "plaza", x: 11, y: 2, look: "sprite c-club", name: "社團學姊" },
  { id: "clubTable", map: "plaza", x: 12, y: 2, look: "t-table", label: "社團攤位" },
  { id: "catPlaza", map: "plaza", x: 13, y: 1, look: "cat", name: "小橘" },

  // 教學大樓走廊
  { id: "floorSign", map: "hall", x: 2, y: 0, look: "t-board", label: "指示牌" },
  { id: "doorA201", map: "hall", x: 5, y: 0, look: "t-door", label: "A201" },
  { id: "doorA302", map: "hall", x: 9, y: 0, look: "t-door", label: "A302" },
  { id: "doorB301", map: "hall", x: 13, y: 0, look: "t-door", label: "B301" },
  { id: "azhe", map: "hall", x: 4, y: 3, look: "sprite c-azhe", name: "阿哲" },
  { id: "azheBag", map: "hall", x: 3, y: 3, look: "t-bag", label: "阿哲的書包" },
  { id: "hallBench", map: "hall", x: 12, y: 5, w: 2, look: "t-bench", label: "走廊長椅" },
  { id: "mysteryBag", map: "hall", x: 14, y: 5, look: "t-bag big", label: "大背包" },
  { id: "runner", map: "hall", x: 10, y: 2, look: "sprite c-runner", name: "趕路同學" },

  // A302 教室
  { id: "teacher", map: "classroom", x: 8, y: 0, look: "sprite c-teacher", name: "老師" },
  { id: "podium", map: "classroom", x: 6, y: 0, look: "t-podium", label: "講桌" },
  { id: "desk1", map: "classroom", x: 2, y: 2, look: "t-desk" },
  { id: "desk2", map: "classroom", x: 4, y: 2, look: "t-desk" },
  { id: "desk3", map: "classroom", x: 6, y: 2, look: "t-desk", label: "課桌" },
  { id: "desk4", map: "classroom", x: 9, y: 2, look: "t-desk" },
  { id: "desk5", map: "classroom", x: 11, y: 2, look: "t-desk" },
  { id: "desk6", map: "classroom", x: 13, y: 2, look: "t-desk" },
  { id: "desk7", map: "classroom", x: 2, y: 4, look: "t-desk" },
  { id: "desk8", map: "classroom", x: 4, y: 4, look: "t-desk", label: "課桌" },
  { id: "desk9", map: "classroom", x: 9, y: 4, look: "t-desk" },
  { id: "desk10", map: "classroom", x: 13, y: 4, look: "t-desk" },
  { id: "frontStudent", map: "classroom", x: 2, y: 1, look: "sprite c-student", name: "前排同學" },
  { id: "phoneStudent", map: "classroom", x: 9, y: 3, look: "sprite c-student2", name: "中間的同學" },
  { id: "sleepy", map: "classroom", x: 13, y: 5, look: "sprite c-sleepy", name: "睡神同學" },
  { id: "worried", map: "classroom", x: 6, y: 5, look: "sprite c-student3", name: "焦急的同學" },
  { id: "classBag", map: "classroom", x: 11, y: 5, look: "t-bag", label: "書包" },

  // 學餐
  { id: "qing", map: "cafe", x: 1, y: 1, look: "sprite c-qing", name: "小晴" },
  { id: "stallRice", map: "cafe", x: 3, y: 1, w: 2, look: "t-tent tent-teal", label: "滷肉飯" },
  { id: "stallChicken", map: "cafe", x: 7, y: 1, w: 2, look: "t-tent tent-orange", label: "雞排" },
  { id: "stallDrink", map: "cafe", x: 11, y: 1, w: 2, look: "t-tent tent-purple", label: "飲料" },
  { id: "seatWindow", map: "cafe", x: 14, y: 3, look: "t-table", label: "靠窗座位" },
  { id: "seatCenter", map: "cafe", x: 7, y: 5, w: 2, look: "t-table long", label: "中央長桌" },
  { id: "seatCorner", map: "cafe", x: 14, y: 6, look: "t-table small", label: "角落小桌" },
  { id: "seatSeeker", map: "cafe", x: 10, y: 4, look: "sprite c-student2", name: "找座位的同學" },
  { id: "catCafe", map: "cafe", x: 1, y: 6, look: "cat", name: "小橘" },

  // 圖書館
  { id: "shelfA", map: "library", x: 2, y: 1, w: 2, look: "t-shelf", label: "A區 文學" },
  { id: "shelfB", map: "library", x: 6, y: 1, w: 2, look: "t-shelf", label: "B區 資訊科技" },
  { id: "shelfC", map: "library", x: 10, y: 1, w: 2, look: "t-shelf", label: "C區 生活管理" },
  { id: "libCounter", map: "library", x: 13, y: 2, w: 2, look: "t-counter", label: "櫃台" },
  { id: "yian", map: "library", x: 13, y: 3, look: "sprite c-yian", name: "以安" },
  { id: "readDesk1", map: "library", x: 3, y: 4, w: 2, look: "t-table long", label: "閱讀桌" },
  { id: "readDesk2", map: "library", x: 9, y: 4, w: 2, look: "t-table long" },
  { id: "catLib", map: "library", x: 1, y: 5, look: "cat", name: "小橘" },

  // 七館
  { id: "pc1", map: "b7", x: 1, y: 1, look: "t-pc" },
  { id: "pc2", map: "b7", x: 3, y: 1, look: "t-pc", label: "電腦教室" },
  { id: "pc3", map: "b7", x: 5, y: 1, look: "t-pc" },
  { id: "akai", map: "b7", x: 4, y: 2, look: "sprite c-akai", name: "阿凱" },
  { id: "shelf1", map: "b7", x: 10, y: 1, look: "t-goods" },
  { id: "shelf2", map: "b7", x: 11, y: 1, look: "t-goods", label: "全家" },
  { id: "storeCounter", map: "b7", x: 13, y: 2, w: 2, look: "t-counter", label: "櫃台" },
  { id: "clerk", map: "b7", x: 14, y: 3, look: "sprite c-clerk", name: "店員" },
  { id: "vending", map: "b7", x: 10, y: 4, look: "t-vending", label: "販賣機" }
];

// ----- 任務清單 -----
// type：main 主線 / side 支線 / egg 彩蛋
const QUESTS = [
  { id: "M1", type: "main", chapter: 1, title: "第一章：早八生存戰", desc: "找到小悠、取得觀察手冊，前往教學大樓。" },
  { id: "M2", type: "main", chapter: 2, title: "第二章：教室裡的生存法則", desc: "和阿哲對話、查看指示牌、找到 A302 並選擇座位。" },
  { id: "M3", type: "main", chapter: 3, title: "第三章：學餐爭奪戰", desc: "和小晴對話，至少探索兩個攤位並決定午餐。" },
  { id: "M4", type: "main", chapter: 4, title: "第四章：下午自由探索", desc: "至少造訪一個下午場景並和 NPC 互動，再前往校門口。" },
  { id: "M5", type: "main", chapter: 5, title: "第五章：放學後的最後選擇", desc: "在校門口和小悠做最後的選擇。" },

  { id: "S01", type: "side", chapter: 1, title: "鬧鐘殺手", desc: "手機鬧鐘響個不停，要起床了嗎？" },
  { id: "S02", type: "side", chapter: 1, title: "消失的學生證", desc: "學生證不見了！在校門口的長椅、公告欄、樹下找找看。" },
  { id: "S03", type: "side", chapter: 2, title: "找錯教室的阿哲", desc: "看完指示牌，告訴阿哲 A302 在哪裡。" },
  { id: "S04", type: "side", chapter: 2, title: "睡神同學", desc: "教室後排的同學好像睡著了。" },
  { id: "S05", type: "side", chapter: 2, title: "手機不能亡", desc: "幫焦急的同學找手機：桌子底下、講桌旁、書包旁。" },
  { id: "S06", type: "side", chapter: 2, title: "作業去哪了？", desc: "幫阿哲找作業：教室桌面、走廊長椅、他的書包。" },
  { id: "S07", type: "side", chapter: 3, title: "最後一塊雞排", desc: "雞排只剩最後一塊了……" },
  { id: "S08", type: "side", chapter: 3, title: "飲料選擇障礙", desc: "今天想喝什麼？" },
  { id: "S09", type: "side", chapter: 3, title: "學餐座位保衛戰", desc: "在靠窗座位、中央長桌、角落小桌找空位。" },
  { id: "S10", type: "side", chapter: 4, title: "圖書館尋書任務", desc: "幫以安找《大學生時間管理入門》。" },
  { id: "S11", type: "side", chapter: 4, title: "報告救援隊", desc: "阿凱的報告好像出問題了。" },
  { id: "S12", type: "side", chapter: 4, title: "社團招生大作戰", desc: "社團學姊正在招生。" },

  { id: "E01", type: "egg", chapter: 1, title: "校園貓咪小橘", desc: "在校園三個地方找到小橘。" },
  { id: "E02", type: "egg", chapter: 1, title: "班級群組 99+", desc: "打開手機看看群組。" },
  { id: "E03", type: "egg", chapter: 2, title: "神秘背包", desc: "走廊長椅旁有個大背包。" },
  { id: "E04", type: "egg", chapter: 2, title: "永遠趕不上的人", desc: "走廊上有人一直跑來跑去。" },
  { id: "E05", type: "egg", chapter: 4, title: "販賣機最後一瓶飲料", desc: "七館的販賣機只剩最後一瓶。" }
];

// ----- 道具 -----
const ITEMS = {
  handbook: { name: "校園觀察手冊", icon: "📘", desc: "顯示主線任務。" },
  studentId: { name: "學生證", icon: "🪪", desc: "證明你是學生。" },
  chickenIcon: { name: "雞排收藏圖示", icon: "🍗", desc: "人生有很多選擇，但雞排只有最後一塊。" },
  drinkDex: { name: "飲料圖鑑", icon: "🧋", desc: "完成今日最困難的決定之一。" },
  noteSticker: { name: "筆記貼紙", icon: "📝", desc: "睡神同學的謝禮。" },
  catPhoto: { name: "小橘照片", icon: "🐱", desc: "小橘終於願意讓你拍照。" },
  bagSticker: { name: "神秘背包貼紙", icon: "🎒", desc: "背包裡有不知道哪一學期的講義。" },
  clubSticker: { name: "社團體驗貼紙", icon: "🎪", desc: "希望下次在社團活動見到你。" }
};

// ----- 徽章 -----
const BADGES = {
  alarm: { name: "鬧鐘殺手", icon: "⏰" },
  direction: { name: "方向感大師", icon: "🧭" },
  cafeExplorer: { name: "學餐探索者", icon: "🍱" },
  reportRescue: { name: "報告救援隊", icon: "💾" },
  clubExp: { name: "社團體驗家", icon: "🎪" },
  catWatcher: { name: "校園貓咪觀察員", icon: "🐈" },
  navigator: { name: "校園導航員", icon: "🗺️" },
  patience: { name: "耐心測試", icon: "🥤" }
};

// ----- 六項分數的中文名稱 -----
const SCORE_NAMES = {
  FOOD: "美食力",
  STUDY: "學習力",
  SOCIAL: "社交力",
  EXPLORE: "探索力",
  SAVE: "省錢力",
  SLEEP: "睡眠力"
};
const SCORE_TYPES = ["FOOD", "STUDY", "SOCIAL", "EXPLORE", "SAVE", "SLEEP"];

// ----- 身份卡 -----
const CARDS = {
  FOOD: {
    no: "NO.001", name: "來吃學餐型", title: "學餐美食探索家", art: "images/campus.png",
    desc: "上課是過程，吃飯才是人生的重要行程。",
    feature: "熟悉學餐攤位、重視午餐、容易被食物吸引。",
    quote: "上課可以補課，午餐不能不吃。",
    you: "看來你今天最重視的事情，就是探索校園美食！",
    phone: "你的美食雷達非常敏銳，學餐地圖已經深深印在你的腦海。"
  },
  STUDY: {
    no: "NO.002", name: "努力勤學型", title: "知識探索家", art: "images/library.png",
    desc: "別人在找教室，你已經坐在第一排。",
    feature: "準時上課、讀書、找資料、完成作業。",
    quote: "今天的努力，都是明天的底氣。",
    you: "你今天花了不少時間在課堂和圖書館呢！",
    phone: "你的學習力表現突出，知識儲存量持續增加。"
  },
  SLEEP: {
    no: "NO.003", name: "根本不來學校型", title: "神秘失蹤者", art: "images/gate.png",
    desc: "校園傳說中有這個人，但大家不常見到他。",
    feature: "選擇休息、賴床、提早離開等遊戲事件。",
    quote: "你不一定常出現，但傳說一直都在。",
    you: "系統發現你今天有不少時間都在休息或離開校園。",
    phone: "你的校園出現紀錄相當稀有。"
  },
  SOCIAL: {
    no: "NO.004", name: "社交蝴蝶型", title: "人際關係大師", art: "images/plaza.png",
    desc: "走到哪裡都能遇到認識的人。",
    feature: "聊天、幫助同學、參與社團。",
    quote: "校園不大，朋友很多。",
    you: "你今天認識了不少人，也幫助了許多同學！",
    phone: "你的社交網絡正在快速擴張。"
  },
  SAVE: {
    no: "NO.005", name: "省錢生存型", title: "校園經濟管理師", art: "images/store.png",
    desc: "每一塊錢都要花在刀口上。",
    feature: "選擇優惠、比較價格、精打細算。",
    quote: "不是買不起，是我選擇不亂花。",
    you: "你今天每一筆消費都經過仔細考量！",
    phone: "你的資源管理能力令人佩服。"
  },
  EXPLORE: {
    no: "NO.006", name: "校園觀察家", title: "校園探索收藏家", art: "images/b7.png",
    desc: "你不一定知道教室在哪，但你知道校園每個角落。",
    feature: "探索地圖、發現彩蛋、尋找隱藏物品。",
    quote: "別人走去上課，你走出一張地圖。",
    you: "你今天探索了很多平常容易忽略的地方！",
    phone: "校園地圖完成度大幅提升。"
  },
  ALL: {
    no: "NO.SP", name: "全能大學生型", title: "校園全能玩家", art: "images/hall.png",
    desc: "每一種校園生活，你都試了一點。",
    feature: "幾項能力不分上下，什麼都能聊、什麼都能做。",
    quote: "大學生活的每一種可能，我都想試試看。",
    you: "你的表現很平均，系統一時之間分不出你是哪一型！",
    phone: "偵測到稀有的全能型大學生。"
  }
};
const CARD_ORDER = ["FOOD", "STUDY", "SLEEP", "SOCIAL", "SAVE", "EXPLORE", "ALL"];

// ----- 章節名稱 -----
const CHAPTERS = {
  1: "第一章：早八生存戰",
  2: "第二章：教室裡的生存法則",
  3: "第三章：學餐爭奪戰",
  4: "第四章：下午自由探索",
  5: "第五章：放學後的最後選擇"
};

// ----- 照片來源（Wikimedia Commons，依授權標示） -----
const CREDITS = [
  "校門口：〈元智大學美麗的校門〉Emily rao，CC0",
  "五館廣場：使用者提供的元智五館照片",
  "教學大樓：〈Yzu b5 1〉Samhk，CC BY-SA 4.0",
  "學餐外：〈元智大學校園〉Emily rao，CC0",
  "圖書館：〈YuanZeUniversity Library〉Milu1230，CC BY-SA 3.0",
  "七館：〈Yzu b7 2〉Samhk，CC BY-SA 4.0",
  "全家：〈FamilyMart Zhongli Yuanda 2nd Store 20130327〉霧隱虎，CC BY-SA 3.0",
  "以上照片皆經過裁切與像素化處理；改作後的 CC BY-SA 圖片同樣以 CC BY-SA 授權。"
];
