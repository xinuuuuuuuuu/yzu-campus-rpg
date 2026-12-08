// =====================================================
// game.js：遊戲引擎
// 狀態與存檔、畫地圖、移動與碰撞、對話框、任務與分數、介面、結算
// =====================================================

const SAVE_KEY = "yzuRpgSave";
const CARD_KEY = "yzuRpgCards";
const BADGE_KEY = "yzuRpgBadges";

// ---------- 1. 玩家資料（每一局） ----------
function newState() {
  return {
    scores: { FOOD: 0, STUDY: 0, SOCIAL: 0, EXPLORE: 0, SAVE: 0, SLEEP: 0 },
    scoreLog: [],          // 每次加分的紀錄，平手時用來比較
    inventory: [],
    badges: [],
    completedQuests: [],
    availableQuests: [],
    discoveredSecrets: [],
    visitedLocations: [],
    mainStoryStage: 1,
    selectedChoices: {},
    flags: {},             // 劇情旗標，例如 flags.azheMet = true
    catFound: [],
    stalls: [],
    absent: 0,             // 休息、提早離開等選擇的次數
    libVisits: 0,
    map: "gate",
    x: 7,
    y: 3,
    dir: "up",
    finished: false
  };
}

let S = newState();        // S = 目前這一局的資料
let busy = false;          // 對話、面板、過場時不能走路
let moving = false;        // 走路的節奏控制
let runnerX = 10;          // 走廊上跑來跑去的同學
let runnerStep = 1;

// ---------- 2. 抓元素 ----------
const $ = function (sel) { return document.querySelector(sel); };
const titleScreen = $("#title-screen");
const gameScreen = $("#game-screen");
const resultScreen = $("#result-screen");
const bandEl = $("#band");
const floorEl = $("#floor");
const layerEl = $("#layer");
const sunsetEl = $("#sunset");
const promptEl = $("#prompt");
const dialogEl = $("#dialog");
const whoEl = $("#who");
const textEl = $("#text");
const choicesEl = $("#choices");
const nextEl = $("#next");
const overlayEl = $("#overlay");

// ---------- 3. 存檔（localStorage） ----------
function save() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(S));
}

function loadSave() {
  const text = localStorage.getItem(SAVE_KEY);
  if (!text) {
    return null;
  }
  const data = JSON.parse(text);
  const base = newState();
  // 舊存檔少了的欄位，用預設值補上
  for (const key in base) {
    if (data[key] === undefined) {
      data[key] = base[key];
    }
  }
  return data;
}

function getList(key) {
  const text = localStorage.getItem(key);
  return text ? JSON.parse(text) : [];
}

function addToList(key, value) {
  const list = getList(key);
  if (!list.includes(value)) {
    list.push(value);
    localStorage.setItem(key, JSON.stringify(list));
  }
}

// ---------- 4. 分數、道具、徽章、任務 ----------
function addScore(type, amount, tag) {
  if (S.scores[type] === undefined) {
    return;
  }
  S.scores[type] += amount;
  S.scoreLog.push({ type: type, amount: amount, tag: tag });
}

function hasItem(id) {
  return S.inventory.includes(id);
}

function giveItem(id) {
  if (hasItem(id)) {
    return;
  }
  S.inventory.push(id);
  toast(`取得道具：${ITEMS[id].icon} ${ITEMS[id].name}`);
  save();
}

function giveBadge(id) {
  if (S.badges.includes(id)) {
    return;
  }
  S.badges.push(id);
  addToList(BADGE_KEY, id);
  toast(`獲得徽章：${BADGES[id].icon} ${BADGES[id].name}`);
  save();
}

function findQuest(id) {
  for (const q of QUESTS) {
    if (q.id === id) {
      return q;
    }
  }
  return null;
}

function isDone(id) {
  return S.completedQuests.includes(id);
}

function isActive(id) {
  return S.availableQuests.includes(id) && !isDone(id);
}

function unlockQuest(id) {
  if (isDone(id) || S.availableQuests.includes(id)) {
    return;
  }
  S.availableQuests.push(id);
  const q = findQuest(id);
  if (q.type !== "main") {
    toast(`${q.type === "egg" ? "發現彩蛋" : "新支線"}：${q.title}`);
  }
  save();
}

function completeQuest(id) {
  if (isDone(id)) {
    return;                       // 同一個任務只能完成一次
  }
  if (!S.availableQuests.includes(id)) {
    S.availableQuests.push(id);
  }
  S.completedQuests.push(id);
  if (findQuest(id).type === "egg") {
    S.discoveredSecrets.push(id);
  }
  toast(`✔ 完成：${findQuest(id).title}`);
  save();
}

// 有些選擇一局只能拿一次分數
function once(key) {
  if (S.selectedChoices[key]) {
    return false;
  }
  S.selectedChoices[key] = true;
  return true;
}

// ---------- 5. 小提示與章節標題 ----------
function toast(message) {
  const box = $("#toast-box");
  const div = document.createElement("div");
  div.className = "toast";
  div.textContent = message;
  box.appendChild(div);
  setTimeout(function () {
    div.remove();
  }, 2600);
}

function setStage(n, done) {
  S.mainStoryStage = n;
  unlockQuest("M" + n);
  save();
  updateHud();
  render();
  const card = $("#chapter-card");
  card.textContent = CHAPTERS[n];
  card.classList.remove("hidden");
  busy = true;
  setTimeout(function () {
    card.classList.add("hidden");
    busy = false;
    if (done) {
      done();
    }
  }, 2200);
}

function updateHud() {
  $("#hud-chapter").textContent = CHAPTERS[S.mainStoryStage].split("：")[0];
  $("#hud-place").textContent = MAPS[S.map].name;
  $("#hud-hint").textContent = mainHint();
}

// ---------- 6. 畫地圖 ----------
const TILE_CLASS = { ".": "g0", ":": "g1", "#": "wall", h: "hedge", T: "tree", f: "flower" };

// 把格子座標換成百分比位置（地圖 16 格寬、12 格高，地面從第 5 列開始）
function place(el, x, y, w) {
  el.style.left = (x * 6.25) + "%";
  el.style.top = ((5 + y) * 100 / 12) + "%";
  el.style.width = ((w || 1) * 6.25) + "%";
}

function makeSprite(look) {
  const div = document.createElement("div");
  div.className = "obj " + look;
  div.innerHTML = '<i class="hair"></i><i class="face"></i><i class="body"></i><i class="legs"></i>';
  return div;
}

function render() {
  const m = MAPS[S.map];

  // 上方照片橫幅
  bandEl.className = "band";
  bandEl.style.backgroundImage = "";
  bandEl.innerHTML = "";
  if (m.band === "blackboard") {
    bandEl.classList.add("blackboard");
    bandEl.innerHTML = '<p class="chalk">今日課程：大學生生態學 ✎<br>※ 作業請準時交</p>';
  } else if (m.band === "split") {
    bandEl.classList.add("split");
    bandEl.innerHTML = '<div style="background-image:url(images/b7.png)"></div><div style="background-image:url(images/store.png)"></div>';
  } else {
    bandEl.style.backgroundImage = `url(${m.band})`;
  }

  // 地面格子（用迴圈產生 16 × 7 個格子）
  floorEl.className = "floor floor-" + m.floor;
  floorEl.innerHTML = "";
  for (let y = 0; y < m.tiles.length; y++) {
    for (let x = 0; x < 16; x++) {
      const t = document.createElement("div");
      t.className = "tile " + TILE_CLASS[m.tiles[y][x]];
      floorEl.appendChild(t);
    }
  }

  // 出口的小牌子
  layerEl.innerHTML = "";
  for (const ex of m.exits) {
    if (ex.label) {
      const tag = document.createElement("div");
      tag.className = "exit-tag";
      tag.textContent = ex.label;
      place(tag, ex.x, ex.y);
      layerEl.appendChild(tag);
    }
  }

  // 物件與 NPC
  for (const obj of OBJECTS) {
    if (obj.map !== S.map || !isVisible(obj.id)) {
      continue;
    }
    let el;
    if (obj.look.indexOf("sprite") === 0) {
      el = makeSprite(obj.look);
    } else {
      el = document.createElement("div");
      el.className = "obj " + obj.look;
    }
    el.id = "obj-" + obj.id;
    let x = obj.x;
    if (obj.id === "runner") {
      x = runnerX;
    }
    place(el, x, obj.y, obj.w);
    if (obj.label) {
      el.innerHTML += `<span class="label">${obj.label}</span>`;
    }
    if (isMainTarget(obj.id)) {
      el.innerHTML += '<span class="mark">!</span>';
    }
    layerEl.appendChild(el);
  }

  // 玩家
  const me = makeSprite("sprite c-player");
  me.id = "player";
  layerEl.appendChild(me);
  drawPlayer();

  // 第五章：夕陽
  sunsetEl.classList.toggle("on", S.mainStoryStage >= 5);
  updateHud();
  updatePrompt();
}

function drawPlayer() {
  const me = $("#player");
  place(me, S.x, S.y);
  me.className = "obj sprite c-player face-" + S.dir;
}

// ---------- 7. 碰撞與移動 ----------
function objectAt(x, y) {
  for (const obj of OBJECTS) {
    if (obj.map !== S.map || !isVisible(obj.id)) {
      continue;
    }
    const ox = obj.id === "runner" ? runnerX : obj.x;
    const w = obj.w || 1;
    if (y === obj.y && x >= ox && x < ox + w) {
      return obj;
    }
  }
  return null;
}

function exitAt(x, y) {
  for (const ex of MAPS[S.map].exits) {
    if (ex.x === x && ex.y === y) {
      return ex;
    }
  }
  return null;
}

function isBlocked(x, y) {
  const tiles = MAPS[S.map].tiles;
  if (x < 0 || x > 15 || y < 0 || y >= tiles.length) {
    return true;
  }
  if (SOLID_TILES.includes(tiles[y][x])) {
    return true;
  }
  return objectAt(x, y) !== null;
}

const DIRS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 }
};

function tryMove(dir) {
  if (busy || moving) {
    return;
  }
  S.dir = dir;
  const nx = S.x + DIRS[dir].dx;
  const ny = S.y + DIRS[dir].dy;

  const ex = exitAt(nx, ny);
  if (ex && ex.need && !hasItem(ex.need)) {
    drawPlayer();
    say([{ who: "旁白", text: "你還沒拿到觀察手冊。先找廣場上的小悠拿手冊吧！" }]);
    return;
  }

  if (!isBlocked(nx, ny)) {
    S.x = nx;
    S.y = ny;
    moving = true;
    setTimeout(function () { moving = false; }, 130);
  }
  drawPlayer();

  if (ex && S.x === nx && S.y === ny) {
    goMap(ex.to, ex.tx, ex.ty);
    return;
  }
  updatePrompt();
  save();
}

function goMap(mapId, x, y) {
  const from = S.map;
  S.map = mapId;
  S.x = x;
  S.y = y;
  if (!S.visitedLocations.includes(mapId)) {
    S.visitedLocations.push(mapId);
  }
  render();
  save();
  onEnterMap(mapId, from);       // 劇情：進入地圖時要發生的事（story.js）
}

// ---------- 8. 互動（E 鍵） ----------
function nearbyObject() {
  // 先看面前那一格，再看旁邊三格
  const order = [S.dir, "up", "down", "left", "right"];
  for (const d of order) {
    const obj = objectAt(S.x + DIRS[d].dx, S.y + DIRS[d].dy);
    if (obj) {
      return obj;
    }
  }
  return null;
}

function updatePrompt() {
  const obj = busy ? null : nearbyObject();
  if (obj) {
    const name = obj.name || obj.label || "這裡";
    promptEl.textContent = obj.name ? `按 E 和${name}說話` : `按 E 調查${name}`;
    promptEl.classList.remove("hidden");
  } else {
    promptEl.classList.add("hidden");
  }
}

function interact() {
  if (busy) {
    return;
  }
  const obj = nearbyObject();
  if (!obj) {
    return;
  }
  // 轉身面向對方
  for (const d in DIRS) {
    const o = objectAt(S.x + DIRS[d].dx, S.y + DIRS[d].dy);
    if (o === obj) {
      S.dir = d;
    }
  }
  drawPlayer();
  runEvent(obj.id);              // story.js
}

// ---------- 9. 對話框 ----------
// say(台詞陣列, 結束後要做的事)
// 一句台詞：{ who, text }，有選項時再加 choices: [{ text, add, tag, absent, run, then, next }]
let queue = [];
let current = null;
let onDialogEnd = null;
let typing = false;
let typeTimer = null;

function say(lines, done) {
  queue = lines.slice();
  onDialogEnd = done || null;
  busy = true;
  promptEl.classList.add("hidden");
  dialogEl.classList.remove("hidden");
  nextLine();
}

function nextLine() {
  if (queue.length === 0) {
    dialogEl.classList.add("hidden");
    busy = false;
    current = null;
    const cb = onDialogEnd;
    onDialogEnd = null;
    save();
    render();
    if (cb) {
      cb();
    }
    return;
  }
  current = queue.shift();
  whoEl.textContent = current.who;
  dialogEl.classList.toggle("phone", current.who === "手機");
  choicesEl.innerHTML = "";
  nextEl.classList.add("hidden");
  typeText(current.text);
}

function typeText(text) {
  clearInterval(typeTimer);
  textEl.textContent = "";
  typing = true;
  let i = 0;
  typeTimer = setInterval(function () {
    textEl.textContent += text[i];
    i++;
    if (i >= text.length) {
      finishTyping();
    }
  }, 28);
}

function finishTyping() {
  clearInterval(typeTimer);
  typing = false;
  textEl.textContent = current.text;
  if (current.choices) {
    for (let i = 0; i < current.choices.length; i++) {
      const btn = document.createElement("button");
      btn.textContent = `${i + 1}. ${current.choices[i].text}`;
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        choose(i);
      });
      choicesEl.appendChild(btn);
    }
  } else {
    nextEl.classList.remove("hidden");
  }
}

function advance() {
  if (!current) {
    return;
  }
  if (typing) {
    finishTyping();
    return;
  }
  if (current.choices) {
    return;                      // 一定要選一個選項
  }
  nextLine();
}

function choose(i) {
  if (typing || !current || !current.choices || !current.choices[i]) {
    return;
  }
  const c = current.choices[i];
  // 選擇的當下立刻記分
  if (c.add) {
    for (const type in c.add) {
      addScore(type, c.add[type], c.tag || "main");
    }
  }
  if (c.absent) {
    S.absent++;
  }
  if (c.run) {
    c.run();
  }
  let more = c.then ? c.then.slice() : [];
  if (c.next) {
    more = more.concat(c.next());
  }
  queue = more.concat(queue);
  save();
  nextLine();
}

dialogEl.addEventListener("click", advance);

// ---------- 10. 面板：任務、背包、圖鑑、說明 ----------
let panelOpen = "";

function openPanel(name, title, html, buttons) {
  panelOpen = name;
  busy = true;
  $("#panel-title").textContent = title;
  $("#panel-body").innerHTML = html;
  const box = $("#panel-buttons");
  box.innerHTML = "";
  const list = buttons || [{ text: "關閉", fn: closePanel }];
  for (const b of list) {
    const btn = document.createElement("button");
    btn.textContent = b.text;
    btn.addEventListener("click", b.fn);
    box.appendChild(btn);
  }
  overlayEl.classList.remove("hidden");
}

function closePanel() {
  overlayEl.classList.add("hidden");
  panelOpen = "";
  busy = !dialogEl.classList.contains("hidden");
  updatePrompt();
}

function questHtml(q) {
  return `<li class="q-${q.type}"><b>${q.title}</b><span>${q.desc}</span></li>`;
}

function showQuests() {
  let main = "";
  let side = "";
  let done = "";
  for (const q of QUESTS) {
    if (isDone(q.id)) {
      done += questHtml(q);
    } else if (S.availableQuests.includes(q.id)) {
      if (q.type === "main") {
        main += questHtml(q);
      } else {
        side += questHtml(q);
      }
    }
  }
  const empty = '<li class="empty">（目前沒有）</li>';
  const html = `
    <p class="now">▶ ${mainHint()}</p>
    <h3>主線任務</h3><ul class="quests">${main || empty}</ul>
    <h3>支線任務</h3><ul class="quests">${side || empty}</ul>
    <h3>已完成任務</h3><ul class="quests done">${done || empty}</ul>
    <p class="small">已發現彩蛋：${S.discoveredSecrets.length} / 5</p>`;
  openPanel("quest", "任務手冊", html);
}

function showBag() {
  let items = "";
  for (const id of S.inventory) {
    items += `<li><span class="icon">${ITEMS[id].icon}</span><b>${ITEMS[id].name}</b><span>${ITEMS[id].desc}</span></li>`;
  }
  let badges = "";
  for (const id of S.badges) {
    badges += `<li><span class="icon">${BADGES[id].icon}</span><b>${BADGES[id].name}</b></li>`;
  }
  const empty = '<li class="empty">（還沒有）</li>';
  openPanel("bag", "背包", `<h3>道具與收藏</h3><ul class="items">${items || empty}</ul><h3>徽章</h3><ul class="items">${badges || empty}</ul>`);
}

function showDex() {
  const got = getList(CARD_KEY);
  let cards = "";
  for (const key of CARD_ORDER) {
    const c = CARDS[key];
    if (got.includes(key)) {
      cards += `<div class="dex-card"><div class="art" style="background-image:url(${c.art})"></div><p class="no">${c.no}</p><b>${c.name}</b><p>${c.desc}</p><p class="small">稱號：${c.title}</p></div>`;
    } else {
      cards += `<div class="dex-card locked"><div class="art"></div><p class="no">${c.no}</p><b>？？？</b><p>尚未解鎖</p></div>`;
    }
  }
  let badges = "";
  const allBadges = getList(BADGE_KEY);
  for (const id in BADGES) {
    const on = allBadges.includes(id);
    badges += `<li class="${on ? "" : "locked"}"><span class="icon">${on ? BADGES[id].icon : "？"}</span><b>${on ? BADGES[id].name : "未取得"}</b></li>`;
  }
  openPanel("dex", "大學生圖鑑", `<div class="dex">${cards}</div><h3>徽章收藏</h3><ul class="items badges">${badges}</ul>`);
}

function showHelp() {
  openPanel("help", "遊戲操作", `
    <ul class="help">
      <li><b>移動</b>WASD 或方向鍵（手機用畫面上的方向鍵）</li>
      <li><b>互動</b>靠近人或東西按 E（手機按 E 按鈕）</li>
      <li><b>對話</b>按 E、Enter 或點對話框繼續；選項可按 1～5</li>
      <li><b>背包</b>I　<b>任務</b>J　<b>關閉視窗</b>Esc</li>
      <li><b>小技巧</b>頭上有「!」的是主線要找的人；右上角永遠會寫下一步。</li>
    </ul>`);
}

function showCredits() {
  let html = '<ul class="help">';
  for (const line of CREDITS) {
    html += `<li>${line}</li>`;
  }
  html += "</ul>";
  openPanel("credits", "照片來源", html);
}

// ---------- 11. 開始、繼續、重新開始 ----------
function showScreen(el) {
  titleScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  el.classList.remove("hidden");
}

function showTitle() {
  closePanel();
  dialogEl.classList.add("hidden");
  busy = false;
  const saved = loadSave();
  $("#btn-continue").classList.toggle("hidden", !saved || saved.finished);
  showScreen(titleScreen);
}

function startNewGame() {
  closePanel();
  S = newState();
  S.visitedLocations.push("gate");
  save();
  showScreen(gameScreen);
  render();
  startStory();                  // story.js：開場
}

function continueGame() {
  S = loadSave();
  showScreen(gameScreen);
  render();
}

function askNewGame() {
  const saved = loadSave();
  if (saved && !saved.finished) {
    openPanel("confirm", "要重新開始嗎？", "<p>目前這一局的進度會被清除（圖鑑和徽章收藏會保留）。</p>", [
      { text: "確定重新開始", fn: startNewGame },
      { text: "取消", fn: closePanel }
    ]);
  } else {
    startNewGame();
  }
}

// ---------- 12. 結算與身份卡 ----------
function decideCard() {
  let max = 0;
  for (const t of SCORE_TYPES) {
    if (S.scores[t] > max) {
      max = S.scores[t];
    }
  }
  if (max === 0) {
    return "ALL";                // 全部 0 分也要有卡
  }
  if (S.absent >= 4) {
    return "SLEEP";              // 休息、提早離開的選擇累積達門檻
  }
  let tops = [];
  for (const t of SCORE_TYPES) {
    if (S.scores[t] === max) {
      tops.push(t);
    }
  }
  // 平手規則 1：比較完成的對應支線數量；規則 2：比較主線選擇次數
  tops = keepBest(tops, function (t) { return countSides(t); });
  tops = keepBest(tops, function (t) { return countMain(t); });
  if (tops.length === 1) {
    return tops[0];
  }
  return "ALL";                  // 規則 3：還是平手就給全能卡（不用亂數）
}

function keepBest(list, scoreFn) {
  if (list.length <= 1) {
    return list;
  }
  let best = -1;
  for (const t of list) {
    best = Math.max(best, scoreFn(t));
  }
  const result = [];
  for (const t of list) {
    if (scoreFn(t) === best) {
      result.push(t);
    }
  }
  return result;
}

function countSides(type) {
  const quests = [];
  for (const log of S.scoreLog) {
    if (log.type === type && log.tag[0] === "S" && isDone(log.tag) && !quests.includes(log.tag)) {
      quests.push(log.tag);
    }
  }
  return quests.length;
}

function countMain(type) {
  let n = 0;
  for (const log of S.scoreLog) {
    if (log.type === type && log.tag === "main") {
      n++;
    }
  }
  return n;
}

function showResult() {
  S.finished = true;
  const key = decideCard();
  addToList(CARD_KEY, key);
  save();
  showScreen(resultScreen);

  const load = $("#phone-load");
  const stats = $("#stats");
  const area = $("#card-area");
  const ending = $("#ending");
  const menu = $("#result-menu");
  stats.classList.add("hidden");
  area.classList.add("hidden");
  ending.classList.add("hidden");
  menu.classList.add("hidden");
  $("#id-card").classList.remove("flip");
  load.innerHTML = "";

  const lines = [
    "小悠：「今天辛苦了！我們已經完成你的校園生活分析。」",
    "📱 正在分析今日校園行為……",
    "📱 正在整理任務紀錄……",
    "📱 正在比對大學生生態資料庫……",
    "📱 正在生成專屬身份卡……",
    "📱 分析完成！"
  ];
  // 用計時器一行一行顯示
  let i = 0;
  const timer = setInterval(function () {
    const p = document.createElement("p");
    p.textContent = lines[i];
    load.appendChild(p);
    i++;
    if (i >= lines.length) {
      clearInterval(timer);
      setTimeout(function () { showStats(key); }, 700);
    }
  }, 700);
}

function showStats(key) {
  let max = 1;
  for (const t of SCORE_TYPES) {
    max = Math.max(max, S.scores[t]);
  }
  let html = "<h3>今日行為統計</h3>";
  for (const t of SCORE_TYPES) {
    const w = Math.round(S.scores[t] / max * 100);
    html += `<div class="stat"><span>${SCORE_NAMES[t]}</span><div class="bar"><div style="width:${w}%"></div></div><b>${S.scores[t]}</b></div>`;
  }
  const top = key === "ALL" ? "各項平均" : SCORE_NAMES[key];
  html += `<p class="top">最高分項目：${top}</p>`;
  const stats = $("#stats");
  stats.innerHTML = html;
  stats.classList.remove("hidden");
  setTimeout(function () { showCard(key); }, 1600);
}

function showCard(key) {
  const c = CARDS[key];
  $("#card-front").innerHTML = `
    <p class="no">${c.no}</p>
    <div class="art" style="background-image:url(${c.art})">
      <div class="sprite c-player big"><i class="hair"></i><i class="face"></i><i class="body"></i><i class="legs"></i></div>
    </div>
    <h2>${c.name}</h2>
    <p class="title">稱號：${c.title}</p>
    <p>${c.desc}</p>
    <p class="quote">「${c.quote}」</p>`;
  $("#card-area").classList.remove("hidden");
  setTimeout(function () {
    $("#id-card").classList.add("flip");     // 3D 翻牌（W5）
  }, 300);
  setTimeout(function () {
    const ending = $("#ending");
    ending.innerHTML = `
      <p>小悠：「${c.you}」</p>
      <p>📱 ${c.phone}</p>
      <p class="common">【今日校園生活調查完成】<br>你已獲得專屬大學生身份卡。<br>這就是你的校園生活風格。<br>想知道自己還有多少種可能嗎？<br>再玩一次，探索不同的大學生活吧！</p>
      <p class="small">今日觀察結束。經過完整分析，我們發現：每個人都有自己的校園生存方式。你不需要成為最認真、最活躍或最會探索的人。你的日常，就是你的專屬生態。</p>`;
    ending.classList.remove("hidden");
    $("#result-menu").classList.remove("hidden");
  }, 1800);
}

// ---------- 13. 走廊上跑來跑去的同學（計時器） ----------
setInterval(function () {
  if (S.map !== "hall" || busy || !isVisible("runner")) {
    return;
  }
  const nx = runnerX + runnerStep;
  if (nx < 9 || nx > 14) {
    runnerStep = -runnerStep;
    return;
  }
  if (nx === S.x && S.y === 2) {
    return;                      // 不要撞到玩家
  }
  runnerX = nx;
  const el = $("#obj-runner");
  if (el) {
    place(el, runnerX, 2);
  }
  updatePrompt();
}, 650);

// ---------- 14. 鍵盤與按鈕 ----------
const KEY_DIR = {
  ArrowUp: "up", w: "up", W: "up",
  ArrowDown: "down", s: "down", S: "down",
  ArrowLeft: "left", a: "left", A: "left",
  ArrowRight: "right", d: "right", D: "right"
};

document.addEventListener("keydown", function (event) {
  if (gameScreen.classList.contains("hidden")) {
    if (event.key === "Escape") {
      closePanel();
    }
    return;
  }
  const key = event.key;
  if (KEY_DIR[key] || key === " ") {
    event.preventDefault();        // 不要讓網頁捲動
  }
  if (panelOpen) {
    if (key === "Escape" || (key.toLowerCase() === "i" && panelOpen === "bag") || (key.toLowerCase() === "j" && panelOpen === "quest")) {
      closePanel();
    }
    return;
  }
  if (!dialogEl.classList.contains("hidden")) {
    if (key === "e" || key === "E" || key === "Enter" || key === " ") {
      advance();
    } else if (key >= "1" && key <= "5") {
      choose(Number(key) - 1);
    }
    return;
  }
  if (busy) {
    return;
  }
  if (KEY_DIR[key]) {
    tryMove(KEY_DIR[key]);
  } else if (key === "e" || key === "E") {
    interact();
  } else if (key === "i" || key === "I") {
    showBag();
  } else if (key === "j" || key === "J") {
    showQuests();
  }
});

// 手機方向鍵
const padButtons = document.querySelectorAll(".dpad button");
for (const btn of padButtons) {
  btn.addEventListener("click", function () {
    tryMove(btn.dataset.dir);
  });
}
$("#btn-e").addEventListener("click", function () {
  if (!dialogEl.classList.contains("hidden")) {
    advance();
  } else {
    interact();
  }
});

$("#btn-new").addEventListener("click", askNewGame);
$("#btn-continue").addEventListener("click", continueGame);
$("#btn-help").addEventListener("click", showHelp);
$("#btn-dex-title").addEventListener("click", showDex);
$("#btn-credits").addEventListener("click", showCredits);
$("#btn-bag").addEventListener("click", function () { if (!busy) { showBag(); } });
$("#btn-quest").addEventListener("click", function () { if (!busy) { showQuests(); } });
$("#btn-dex").addEventListener("click", function () { if (!busy) { showDex(); } });
$("#btn-phone").addEventListener("click", function () { if (!busy) { usePhone(); } });
$("#btn-home").addEventListener("click", function () { if (!busy) { save(); showTitle(); } });
$("#btn-again").addEventListener("click", startNewGame);
$("#btn-dex-result").addEventListener("click", showDex);
$("#btn-title").addEventListener("click", showTitle);

showTitle();
