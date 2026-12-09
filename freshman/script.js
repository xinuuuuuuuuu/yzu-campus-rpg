// ===== 抓出畫面上的元素 =====
let home = document.getElementById("home");
let book = document.getElementById("book");
let toast = document.getElementById("toast");
let toastText = document.getElementById("toastText");

let btnBook = document.getElementById("btnBook");
let btnBack = document.getElementById("btnBack");

let girlWrap = document.getElementById("girlWrap");
let girlImg = document.getElementById("girl");

// 角色待機、走路時用的圖（按「開始遊戲」時設定）
let idleSrc = "images/p-f0.png";
let walkSrc = "images/p-f0.png";
let marker = document.getElementById("marker");

// 主角的大小（CSS 裡設定的寬 110px，圖片高約 220px）
let girlW = 110;
let girlH = 220;

// 主角目前「腳」的位置（按「開始遊戲」、主畫面出現之後才設定）
let girlX = 0;
let girlY = 0;

// 計時器
let walkTimer;
let markerTimer;
let legTimer1;
let legTimer2;

// ===== 顯示一下提示板，1.5 秒後自動收起 =====
function showToast(message) {
  toastText.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(function () {
    toast.classList.add("hidden");
  }, 1500);
}

// ===== YZU 字牌底座在畫面上的位置 =====
// 背景圖原本寬 1086px，底座在圖上 x：165～925、y：1145（後緣）～1255（前緣）
// 背景圖寬度貼齊畫面，所以位置都要乘上縮放比例 scale
function getScale() {
  return home.offsetWidth / 1086;
}

// ===== 走一段路：把腳移到 (x, y)，花 time 秒 =====
function walkTo(x, y, time) {
  let scale = getScale();

  // 往左走就把圖翻過來，往右走就轉回來
  if (x < girlX) {
    girlWrap.classList.add("face-left");
  }
  if (x > girlX) {
    girlWrap.classList.remove("face-left");
  }

  // 腳在底座前緣的後面 → 人在字牌後面，被字牌擋住
  if (y < 1255 * scale) {
    girlWrap.classList.add("behind");
  } else {
    girlWrap.classList.remove("behind");
  }

  girlX = x;
  girlY = y;

  // 讓「腳」對準 (x, y)：圖片左上角 = 腳往左半個寬、往上一整個高
  girlWrap.style.transitionDuration = time + "s";
  girlWrap.style.left = (x - girlW / 2) + "px";
  girlWrap.style.top = (y - girlH) + "px";
}

// ===== 點地圖：主角走過去 =====
home.addEventListener("click", function (event) {
  // 點到木板、按鈕就不走（只有點到地圖本身才走）
  if (event.target !== home) {
    return;
  }

  let scale = getScale();
  let x = event.offsetX;
  let y = event.offsetY;

  // 字牌底座（腳不能踩進去的範圍），左右多留一點給腳的寬度
  let baseLeft = 165 * scale - 20;
  let baseRight = 925 * scale + 20;
  let baseBack = 1145 * scale - 8;
  let baseFront = 1255 * scale + 4;

  // 不要走出畫面
  if (x < 30) {
    x = 30;
  }
  if (x > home.offsetWidth - 30) {
    x = home.offsetWidth - 30;
  }

  // 最遠只能走到樹的前面（也不要讓頭跑出畫面）
  let minY = 470 * scale;
  if (minY < girlH + 10) {
    minY = girlH + 10;
  }
  if (y < minY) {
    y = minY;
  }

  // 不要走進下面的路標
  if (y > home.offsetHeight - 190) {
    y = home.offsetHeight - 190;
  }

  // 點在底座上 → 改成站到底座的前面或後面（看比較靠近哪邊）
  if (x > baseLeft && x < baseRight && y > baseBack && y < baseFront) {
    if (y < (baseBack + baseFront) / 2) {
      y = baseBack;
    } else {
      y = baseFront;
    }
  }

  // 停掉上一次還沒走完的路
  clearTimeout(legTimer1);
  clearTimeout(legTimer2);
  clearTimeout(walkTimer);
  girlWrap.classList.add("walking");
  girlImg.src = walkSrc;          // 換成走路的樣子（貓會變成側面走路）

  // 會不會穿過字牌？（一邊在前面、一邊在後面）
  let startFront = girlY >= baseFront;
  let endFront = y >= baseFront;
  let crossing = startFront !== endFront;

  // 起點和終點都在字牌同一側的外面，就不會撞到
  if (girlX <= baseLeft && x <= baseLeft) {
    crossing = false;
  }
  if (girlX >= baseRight && x >= baseRight) {
    crossing = false;
  }

  let totalTime = 0.9;

  if (crossing) {
    // 要繞路：先走到字牌旁邊，再往前（或往後）走，最後走到目的地
    let leftWay = (girlX - baseLeft) + (x - baseLeft);
    let rightWay = (baseRight - girlX) + (baseRight - x);
    let sideX = baseLeft;
    if (rightWay < leftWay) {
      sideX = baseRight;
    }
    if (sideX < 30) {
      sideX = 30;
    }
    if (sideX > home.offsetWidth - 30) {
      sideX = home.offsetWidth - 30;
    }

    let targetX = x;
    let targetY = y;
    walkTo(sideX, girlY, 0.6);
    legTimer1 = setTimeout(function () {
      walkTo(sideX, targetY, 0.6);
    }, 600);
    legTimer2 = setTimeout(function () {
      walkTo(targetX, targetY, 0.6);
    }, 1200);
    totalTime = 1.8;
  } else {
    walkTo(x, y, 0.9);
  }

  // 走完之後停下走路動畫
  walkTimer = setTimeout(function () {
    girlWrap.classList.remove("walking");
    girlImg.src = idleSrc;        // 停下來換回待機的樣子（貓會坐下）
  }, totalTime * 1000);

  // 在點的地方冒出一個小圈圈
  marker.style.left = x + "px";
  marker.style.top = y + "px";
  marker.classList.remove("hidden");
  clearTimeout(markerTimer);
  markerTimer = setTimeout(function () {
    marker.classList.add("hidden");
  }, 600);
});

// ===== 逛逛校園：遇到角色，問要不要攻略 =====
let meet = document.getElementById("meet");
let cardImg = document.getElementById("cardImg");
let askQ = document.querySelector(".ask-q");
let btnWalk = document.getElementById("btnWalk");
let btnYes = document.getElementById("btnYes");
let btnNo = document.getElementById("btnNo");
let btnMeetBack = document.getElementById("btnMeetBack");

// 現在遇到第幾位（圖片叫 c1-full.jpg ~ c5-full.jpg）
let who = 1;
let totalPeople = 5;

let titleText = document.getElementById("titleText");

// 每一位角色的稱號
function getTitle(n) {
  if (n === 1) {
    return "熱舞社學姊";
  } else if (n === 2) {
    return "健身房學長";
  } else if (n === 3) {
    return "阿吉";
  } else if (n === 4) {
    return "學霸學長";
  } else {
    return "社長";
  }
}

// 換成第 who 位角色，並播放滑進來的動畫
function showPerson() {
  cardImg.src = "images/c" + who + "-full.jpg";
  titleText.textContent = getTitle(who);
  askQ.textContent = "要攻略嗎？";
  cardImg.classList.remove("slide-in");
  setTimeout(function () {
    cardImg.classList.add("slide-in");
  }, 10);
}

// 這位角色能不能遇到？
// 男生玩家：不會遇到學長（第 2、4 位）；女生玩家：不會遇到學姊和社長（第 1、5 位）；其他：全部都會遇到
function canMeet(n) {
  if (playerGroup === "m" && (n === 2 || n === 4)) {
    return false;
  }
  if (playerGroup === "f" && (n === 1 || n === 5)) {
    return false;
  }
  return true;
}

// 換到下一位能遇到的角色（遇不到的就再跳下一位）
function nextPerson() {
  who = who + 1;
  if (who > totalPeople) {
    who = 1;
  }
  if (!canMeet(who)) {
    nextPerson();
  }
}

// 點「逛逛校園」：打開像素校園地圖
let campus = document.getElementById("campus");
let campusFrame = document.getElementById("campusFrame");
let btnCampusBack = document.getElementById("btnCampusBack");

btnWalk.addEventListener("click", function () {
  home.classList.add("hidden");

  // 像素校園地圖先留著，暫時不顯示：
  // campus.classList.remove("hidden");
  // campusFrame.src = "campus/index.html";

  meet.classList.remove("hidden");
  if (!canMeet(who)) {
    nextPerson();
  }
  showPerson();
});

// 從校園地圖返回主畫面
btnCampusBack.addEventListener("click", function () {
  campus.classList.add("hidden");
  home.classList.remove("hidden");
});

// 按了幾次「否」
let noCount = 0;
let picky = document.getElementById("picky");

// 否：換下一位（最後一位之後回到第一位）
btnNo.addEventListener("click", function () {
  nextPerson();
  showPerson();

  // 按到第 5 次：跳出提醒，然後重新計算
  noCount = noCount + 1;
  if (noCount >= 5) {
    noCount = 0;
    picky.classList.remove("hidden");
    setTimeout(function () {
      picky.classList.add("hidden");
    }, 1800);
  }
});

// 是：決定攻略（劇情之後再加）
btnYes.addEventListener("click", function () {
  startDate();
});

// ===== 攻略畫面 =====
let date = document.getElementById("date");
let dateImg = document.getElementById("dateImg");
let meBack = document.getElementById("meBack");
let talkName = document.getElementById("talkName");
let talkText = document.getElementById("talkText");
let loveText = document.getElementById("loveText");
let loveFill = document.getElementById("loveFill");
let sadText = document.getElementById("sadText");
let sadFill = document.getElementById("sadFill");
let btnDateBack = document.getElementById("btnDateBack");

let love = 0;   // 好感度
let sad = 0;    // 受挫度

// 把好感度、受挫度顯示在左上角的條子上
function showBars() {
  loveText.textContent = love;
  loveFill.style.width = love + "%";
  sadText.textContent = sad;
  sadFill.style.width = sad + "%";
}

// 開始攻略：換上角色圖和自己的背影，數值歸零，對話框先空著
function startDate() {
  dateImg.src = "images/s" + who + ".webp";   // 這位角色的場景圖
  // 阿吉（貓）和學霸學長在圖裡的位置比較低：整張再往上移
  dateImg.classList.remove("cat-scene");
  dateImg.classList.remove("nerd-scene");
  if (who === 3) {
    dateImg.classList.add("cat-scene");
  } else if (who === 4) {
    dateImg.classList.add("nerd-scene");
  }
  meBack.src = "images/b-" + playerRole + ".png";
  love = 0;
  sad = 0;
  showBars();
  talkName.textContent = getTitle(who);
  talkText.textContent = "";
  meet.classList.add("hidden");
  home.classList.add("hidden");
  date.classList.remove("hidden");
}

// 返回校園
btnDateBack.addEventListener("click", function () {
  date.classList.add("hidden");
  home.classList.remove("hidden");
});

// 返回主畫面
btnMeetBack.addEventListener("click", function () {
  meet.classList.add("hidden");
  home.classList.remove("hidden");
});

// ===== 課表 =====
let scheduleInput = document.getElementById("scheduleInput");
let scheduleImg = document.getElementById("scheduleImg");
let scheduleTip = document.getElementById("scheduleTip");
let uploadText = document.getElementById("uploadText");

// 把課表圖片顯示出來
function showSchedule(src) {
  scheduleImg.src = src;
  scheduleImg.classList.remove("hidden");
  scheduleTip.classList.add("hidden");
  uploadText.textContent = "換一張課表";
}

// 一打開遊戲：如果之前存過課表，就拿出來
let savedSchedule = localStorage.getItem("schedule");
if (savedSchedule) {
  showSchedule(savedSchedule);
}

// 打開課表
btnBook.addEventListener("click", function () {
  home.classList.add("hidden");
  book.classList.remove("hidden");
});

// 從課表回主畫面
btnBack.addEventListener("click", function () {
  book.classList.add("hidden");
  home.classList.remove("hidden");
});

// 選好課表截圖之後
scheduleInput.addEventListener("change", function () {
  let file = scheduleInput.files[0];
  if (!file) {
    return;   // 取消選圖
  }
  // 【超出 W8】FileReader：把圖片讀成一串文字，才能存進 localStorage
  let reader = new FileReader();
  reader.addEventListener("load", function () {
    showSchedule(reader.result);
    // 存起來，下次打開還在；圖片太大存不下就只顯示這一次
    try {
      localStorage.setItem("schedule", reader.result);
    } catch (e) {
      scheduleTip.textContent = "圖片太大存不下來，重新整理後要再放一次";
      scheduleTip.classList.remove("hidden");
    }
  });
  reader.readAsDataURL(file);
  scheduleInput.value = "";
});

// ===== 學餐：圓盤抽籤 =====
let food = document.getElementById("food");
let wheel = document.getElementById("wheel");
let foodResult = document.getElementById("foodResult");
let btnFood = document.getElementById("btnFood");
let btnSpin = document.getElementById("btnSpin");
let btnFoodBack = document.getElementById("btnFoodBack");

let wheelAngle = 0;     // 轉盤目前一共轉了幾度
let spinning = false;   // 正在轉的時候不能再按

// 點「學餐」：打開轉盤
btnFood.addEventListener("click", function () {
  home.classList.add("hidden");
  food.classList.remove("hidden");
});

// 點「轉！」
btnSpin.addEventListener("click", function () {
  if (spinning) {
    return;
  }
  spinning = true;
  foodResult.textContent = "轉轉轉……";

  // 多轉 3 圈，再加上 0～359 度的隨機角度
  wheelAngle = wheelAngle + 360 * 3 + Math.floor(Math.random() * 360);
  wheel.style.transform = "rotate(" + wheelAngle + "deg)";

  // 2.5 秒後轉盤停下來（跟 CSS 的 transition 一樣長），看指針（正上方）指到哪一格
  setTimeout(function () {
    // 轉盤順時針轉了 wheelAngle 度，正上方對到的就是轉盤上「倒退回去」的那個角度
    let top = (360 - (wheelAngle % 360)) % 360;
    let index = Math.floor(top / 18);   // 每格 18 度
    let shop = document.getElementById("s" + index).textContent;
    foodResult.textContent = "今天就吃：" + shop + "！";
    spinning = false;

  }, 2500);
});

// 返回主畫面
btnFoodBack.addEventListener("click", function () {
  food.classList.add("hidden");
  home.classList.remove("hidden");
});

// ===== 遊戲起始畫面：選角色、取名字 =====
let start = document.getElementById("start");
let nameInput = document.getElementById("nameInput");
let btnStart = document.getElementById("btnStart");
let startTip = document.getElementById("startTip");

let playerRole = "";     // 選到的角色代號，例如 m1、f0、o2
let playerGroup = "";    // 角色是哪一組：m 男生、f 女生、o 其他
let playing = false;     // 是否已經進入遊戲（從設定回來時用）

// 切換「男生／女生／其他」分頁
function showGroup(g) {
  document.getElementById("group-m").classList.add("hidden");
  document.getElementById("group-f").classList.add("hidden");
  document.getElementById("group-o").classList.add("hidden");
  document.getElementById("tab-m").classList.remove("picked");
  document.getElementById("tab-f").classList.remove("picked");
  document.getElementById("tab-o").classList.remove("picked");

  document.getElementById("group-" + g).classList.remove("hidden");
  document.getElementById("tab-" + g).classList.add("picked");
}

// 點一個角色：把它標成黃色，並記住是誰
function pickRole(key) {
  if (playerRole !== "") {
    document.getElementById("pick-" + playerRole).classList.remove("picked");
  }
  playerRole = key;
  playerGroup = key.charAt(0);   // 代號第一個字就是組別
  document.getElementById("pick-" + key).classList.add("picked");
  startTip.classList.add("hidden");
}

// 開始遊戲
btnStart.addEventListener("click", function () {
  if (playerRole === "") {
    startTip.classList.remove("hidden");
    return;
  }

  // 名字沒填就叫「新同學」
  let name = nameInput.value.trim();
  if (name === "") {
    name = "新同學";
  }
  document.getElementById("playerName").textContent = name;

  // 換成選到的角色圖和頭像
  // 一般角色：待機、走路都用同一張；貓：待機坐著、走路換側面站姿
  idleSrc = "images/p-" + playerRole + ".png";
  walkSrc = idleSrc;
  if (playerRole === "o3") {
    idleSrc = "images/p-o3-sit.png";
    walkSrc = "images/p-o3-walk.png";
  }
  girlImg.src = idleSrc;
  document.getElementById("avatarImg").src = "images/a-" + playerRole + ".png";

  start.classList.add("hidden");
  home.classList.remove("hidden");

  // 第一次開始：主畫面出現之後，才量得到畫面大小，讓角色站在中間、路標上方
  // 從設定回來：角色留在原本的位置
  if (playing === false) {
    girlX = home.offsetWidth / 2;
    girlY = home.offsetHeight - 220;
    playing = true;
  }
});

// 設定：回到選角畫面，可以換角色、改名字
let btnSetting = document.getElementById("btnSetting");
btnSetting.addEventListener("click", function () {
  showGroup(playerGroup);       // 打開目前角色所在的分頁
  btnStart.textContent = "確定";
  home.classList.add("hidden");
  start.classList.remove("hidden");
});

// ===== 教學大樓：校園問答 =====
let quiz = document.getElementById("quiz");
let quizNo = document.getElementById("quizNo");
let quizQ = document.getElementById("quizQ");
let quizHint = document.getElementById("quizHint");
let choices = document.getElementById("choices");
let choiceA = document.getElementById("choiceA");
let choiceB = document.getElementById("choiceB");
let choiceC = document.getElementById("choiceC");
let choiceD = document.getElementById("choiceD");   // AI 題目才用到
let rightText = document.getElementById("rightText");
let btnQuizStart = document.getElementById("btnQuizStart");
let btnGoLandmark = document.getElementById("btnGoLandmark");

let qNum = 0;          // 現在第幾題
let qTotal = 12;       // 一共幾題
let answer = "";       // 這題的正確答案
let right = 0;         // 答對幾題
let answering = false; // 現在可不可以作答
let quizRun = 0;       // 每次開始或離開就加 1，舊的「等一下換下一題」會作廢
let quizMode = "campus";   // "campus" 校園問答、"ai" AI 程式設計、"web" Web 新手村

// 把題目和三個選項放上去；選項會隨機轉一圈，每次順序都不一樣
function setQuestion(q, a, b, c, ans) {
  quizQ.textContent = q;
  answer = ans;
  let r = Math.floor(Math.random() * 3);
  if (r === 0) {
    choiceA.textContent = a;
    choiceB.textContent = b;
    choiceC.textContent = c;
  } else if (r === 1) {
    choiceA.textContent = b;
    choiceB.textContent = c;
    choiceC.textContent = a;
  } else {
    choiceA.textContent = c;
    choiceB.textContent = a;
    choiceC.textContent = b;
  }
}

// AI 程式設計：四個選項，一樣隨機轉一圈
function setQuestion4(q, a, b, c, d, ans) {
  quizQ.textContent = q;
  answer = ans;
  let r = Math.floor(Math.random() * 4);
  if (r === 0) {
    choiceA.textContent = a;
    choiceB.textContent = b;
    choiceC.textContent = c;
    choiceD.textContent = d;
  } else if (r === 1) {
    choiceA.textContent = b;
    choiceB.textContent = c;
    choiceC.textContent = d;
    choiceD.textContent = a;
  } else if (r === 2) {
    choiceA.textContent = c;
    choiceB.textContent = d;
    choiceC.textContent = a;
    choiceD.textContent = b;
  } else {
    choiceA.textContent = d;
    choiceB.textContent = a;
    choiceC.textContent = b;
    choiceD.textContent = c;
  }
}

// AI 程式設計第 n 題
function showAIQuestion(n) {
  if (n === 1) {
    setQuestion4("關於「機器學習」的運作方式，下列何者正確？",
      "需要由工程師預先撰寫好所有情況的條件判斷規則",
      "讓電腦從資料中自己學習規律，再利用學到的規律進行預測或分類",
      "只能用於處理圖片與影片等複雜資料",
      "一旦訓練完成後就永遠不需要再輸入新的資料",
      "讓電腦從資料中自己學習規律，再利用學到的規律進行預測或分類");
  } else if (n === 2) {
    setQuestion4("傳統人工智慧建立與應用模型的正確流程順序為何？",
      "資料收集與清理 → 模型訓練 → 特徵工程 → 驗證模型 → 上線部署",
      "資料收集與清理 → 特徵工程 → 模型訓練 → 上線部署 → 驗證模型",
      "資料收集與清理 → 特徵工程 → 模型訓練 → 驗證模型 → 上線部署",
      "特徵工程 → 資料收集與清理 → 模型訓練 → 驗證模型 → 上線部署",
      "資料收集與清理 → 特徵工程 → 模型訓練 → 驗證模型 → 上線部署");
  } else if (n === 3) {
    setQuestion4("系統「分析」郵件特徵後，劃分為「正常」或「垃圾郵件」，這屬於哪種 AI？",
      "分析式 AI", "統計式 AI", "生成式 AI", "鑑別式 AI",
      "鑑別式 AI");
  } else if (n === 4) {
    setQuestion4("老師這學期教的是哪個 AI？",
      "Gemini", "ChatGPT", "Comfy", "Claude",
      "Comfy");
  } else {
    setQuestion4("ComfyUI 的「圖生圖」相比「文生圖」，核心節點與接線主要做了什麼改變？",
      "用 Load Image 載入圖片，經 VAE Encode 轉成 Latent，取代 Empty Latent Image 輸入 KSampler",
      "將 Load Image 直接連接到 KSampler 的 latent_image 輸入端",
      "保留 Empty Latent Image，只要把 Load Image 連到 VAE Decode",
      "不用換節點，只要把 KSampler 的 denoise 設為 1.0",
      "用 Load Image 載入圖片，經 VAE Encode 轉成 Latent，取代 Empty Latent Image 輸入 KSampler");
  }
}

// 第 n 題
function showQuestion(n) {
  if (quizMode === "ai") {
    showAIQuestion(n);
    return;
  }
  if (quizMode === "web") {
    showWebQuestion(n);
    return;
  }
  if (n === 1) {
    setQuestion("哪一隻貓會在全校園跑？", "玳瑁貓", "橘貓", "黑白貓", "橘貓");
  } else if (n === 2) {
    setQuestion("籃球場旁邊的場地是什麼？", "換我上場", "滑板場", "溜冰場", "溜冰場");
  } else if (n === 3) {
    setQuestion("哪裡有免費可食用的冰塊？", "健康中心", "游泳池", "體育館", "游泳池");
  } else if (n === 4) {
    setQuestion("集品王沒有賣什麼？", "耳機", "超便宜哈根達斯", "傳輸線", "傳輸線");
  } else if (n === 5) {
    setQuestion("宿舍底下自助泡麵區，一雙筷子多少錢？", "5 塊", "1 塊", "2 塊", "1 塊");
  } else if (n === 6) {
    setQuestion("哪裡有無限的筷子可以拿？", "丼滋丼", "美而美", "安南屋", "安南屋");
  } else if (n === 7) {
    setQuestion("學校哪裡沒有公車？", "3 館", "5 館", "1 館", "5 館");
  } else if (n === 8) {
    setQuestion("校門左手邊的酒吧叫什麼？", "十圓解憂", "masusu", "一樓邊緣", "一樓邊緣");
  } else if (n === 9) {
    setQuestion("哪裡有賣抹茶棉花糖厚片吐司？", "八國", "冰窖", "美而美", "冰窖");
  } else if (n === 10) {
    setQuestion("校門接駁車要不要錢？", "自行捐款", "要", "不要", "不要");
  } else if (n === 11) {
    setQuestion("校內哪裡沒有提款機？", "一館", "二館", "五館", "二館");
  } else {
    setQuestion("學校的全家打幾折？", "沒折", "9 折", "85 折", "85 折");
  }
}

// 清掉上一題的紅綠顏色
function clearColor() {
  choiceA.classList.remove("right");
  choiceA.classList.remove("wrong");
  choiceB.classList.remove("right");
  choiceB.classList.remove("wrong");
  choiceC.classList.remove("right");
  choiceC.classList.remove("wrong");
  choiceD.classList.remove("right");
  choiceD.classList.remove("wrong");
}

// 下一題；全部答完就結算
function nextQuestion() {
  qNum = qNum + 1;
  if (qNum > qTotal) {
    endQuiz();
    return;
  }
  clearColor();
  quizNo.textContent = "第 " + qNum + " / " + qTotal + " 題";
  quizHint.textContent = "";
  showQuestion(qNum);
  answering = true;
}

// 把正確答案那個按鈕標成綠色
function markRight(btn) {
  if (btn.textContent === answer) {
    btn.classList.add("right");
  }
}

// 選了一個選項
function choose(btn) {
  if (answering === false) {
    return;
  }
  answering = false;
  if (btn.textContent === answer) {
    right = right + 1;
    rightText.textContent = right;
    quizHint.textContent = "答對了！";
  } else {
    btn.classList.add("wrong");
    if (quizMode !== "campus") {
      quizHint.textContent = "答錯了，綠色的才是答案";   // AI、Web 的答案太長，不寫在黑板上
    } else {
      quizHint.textContent = "答錯了，答案是「" + answer + "」";
    }
  }
  markRight(choiceA);
  markRight(choiceB);
  markRight(choiceC);
  markRight(choiceD);
  // 校園問答 0.9 秒換下一題；AI、Web 題目選項很長，停 2.5 秒讓人看清楚紅綠
  let wait = 900;
  if (quizMode !== "campus") {
    wait = 2500;
  }
  let thisRun = quizRun;
  setTimeout(function () {
    if (thisRun === quizRun) {
      nextQuestion();
    }
  }, wait);
}

choiceA.addEventListener("click", function () {
  choose(choiceA);
});
choiceB.addEventListener("click", function () {
  choose(choiceB);
});
choiceC.addEventListener("click", function () {
  choose(choiceC);
});
choiceD.addEventListener("click", function () {
  choose(choiceD);
});

// 全部答完
function endQuiz() {
  choices.classList.add("hidden");
  quizNo.textContent = "作答結束";
  if (quizMode === "web") {
    if (right === qTotal) {
      quizQ.textContent = "全對！第 " + (webWeek + 1) + " 週過關";
    } else if (right >= 3) {
      quizQ.textContent = "答對 " + right + " 題，再複習一下";
    } else {
      quizQ.textContent = "答對 " + right + " 題，回去看第 " + (webWeek + 1) + " 週的講義";
    }
  } else if (quizMode === "ai") {
    if (right === qTotal) {
      quizQ.textContent = "全對！你是 AI 高手";
    } else if (right >= 3) {
      quizQ.textContent = "答對 " + right + " 題，再複習一下";
    } else {
      quizQ.textContent = "答對 " + right + " 題，快去看上課講義";
    }
  } else if (right === qTotal) {
    quizQ.textContent = "全對！你是元智通";
  } else if (right >= 8) {
    quizQ.textContent = "答對 " + right + " 題，很熟校園喔";
  } else if (right >= 4) {
    quizQ.textContent = "答對 " + right + " 題，還要多逛逛";
  } else {
    quizQ.textContent = "答對 " + right + " 題，你真的是元智人嗎";
  }
  quizHint.textContent = "";
  btnQuizStart.textContent = "再玩一次";
  btnQuizStart.classList.remove("hidden");
  saveDone();   // 記下完成了哪一個，經驗條會變長
}

// 開始作答
btnQuizStart.addEventListener("click", function () {
  qNum = 0;
  right = 0;
  quizRun = quizRun + 1;
  rightText.textContent = 0;
  btnQuizStart.classList.add("hidden");
  choices.classList.remove("hidden");
  nextQuestion();
});

// 從主畫面點「教學大樓」：先到選單
let building = document.getElementById("building");
document.getElementById("btnClass").addEventListener("click", function () {
  home.classList.add("hidden");
  building.classList.remove("hidden");
});

// 選單返回主畫面
document.getElementById("btnBuildingBack").addEventListener("click", function () {
  building.classList.add("hidden");
  home.classList.remove("hidden");
});

// 進到教室：mode 是 "campus"、"ai" 或 "web"
function openQuiz(mode) {
  quizMode = mode;
  if (mode === "campus") {
    qTotal = 12;
    quiz.classList.remove("long");
    choiceD.classList.add("hidden");
    quizNo.textContent = "第 1 題";
  } else {
    qTotal = 5;
    quiz.classList.add("long");          // 題目長，字小一點
    choiceD.classList.remove("hidden");
    quizNo.textContent = "第 1 題";
  }
  if (mode === "web") {
    quizNo.textContent = "Web 新手村 第 " + (webWeek + 1) + " 週";
  }
  building.classList.add("hidden");
  quiz.classList.remove("hidden");
}

// 選單點「問答」
document.getElementById("btnGoQuiz").addEventListener("click", function () {
  openQuiz("campus");
});

// 選單點「AI 程式設計」
document.getElementById("btnGoAI").addEventListener("click", function () {
  openQuiz("ai");
});

// 返回教學大樓選單：下次進來重新開始
document.getElementById("btnQuizBack").addEventListener("click", function () {
  answering = false;
  quizRun = quizRun + 1;   // 還在等的下一題不要再跑
  choices.classList.add("hidden");
  quizNo.textContent = "第 1 題";
  quizQ.textContent = "準備好了嗎？";
  quizHint.textContent = "";
  btnQuizStart.textContent = "開始作答";
  btnQuizStart.classList.remove("hidden");
  quiz.classList.add("hidden");
  if (quizMode === "web") {
    weeks.classList.remove("hidden");    // Web 新手村回到選週畫面
  } else {
    building.classList.remove("hidden"); // 其他回到教學大樓選單
  }
});

// ===== Web 新手村：8 週測驗，每週 5 題 =====
// 每週是一個物件：title 週次名稱、list 題目陣列
// 每題是一個物件：q 題目、c 四個選項（陣列）、ans 正確答案是第幾個（0～3）
let webWeeks = [
  {
    title: "開機！我的第一個網頁",
    list: [
      { q: "網頁的三個組成中，負責「按下按鈕會抽籤、卡片會翻面」這類「會做什麼」的是哪一個？",
        c: ["HTML", "CSS", "JavaScript", "Live Server"], ans: 2 },
      { q: "在 <img src=\"cat.jpg\" alt=\"睡午覺的橘貓\"> 裡，alt 的用途是什麼？",
        c: ["設定圖片的寬度", "圖片載入失敗時顯示的替代文字，也是螢幕閱讀器念出來的內容", "指定圖片放在哪個資料夾", "讓圖片點了之後開新分頁"], ans: 1 },
      { q: "下列哪一個巢狀（元素裝在元素裡）寫法是正確的？",
        c: ["<p>我超愛<strong>珍奶</p></strong>", "<strong><p>我超愛珍奶</strong></p>", "<p>我超愛<strong>珍奶</p>", "<p>我超愛<strong>珍奶</strong></p>"], ans: 3 },
      { q: "如果 <head> 裡少了 <meta charset=\"UTF-8\">，最可能出現什麼狀況？",
        c: ["中文變成一堆看不懂的亂碼", "手機把網頁縮成一小團", "瀏覽器分頁上的標題消失", "所有連結都不能點"], ans: 0 },
      { q: "<a href=\"https://ig.com\">我的 IG</a> 裡，href=\"https://ig.com\" 這一段叫什麼？",
        c: ["標籤（tag）", "元素（element）", "屬性（attribute）", "註解（comment）"], ans: 2 }
    ]
  },
  {
    title: "HTML 素材庫",
    list: [
      { q: "哪一個語意標籤代表「這一頁真正的主角內容」，而且一頁只能有一個？",
        c: ["<header>", "<aside>", "<main>", "<footer>"], ans: 2 },
      { q: "要列出「泡麵的步驟：加水 → 等三分鐘 → 開吃」，最適合用哪個標籤當清單外框？",
        c: ["<ul>", "<ol>", "<li>", "<table>"], ans: 1 },
      { q: "從 week2/index.html 要連到隔壁資料夾的 week1/index.html，正確的相對路徑是？",
        c: ["../week1/index.html", "week1/index.html", "/week1/index.html", "C:\\Users\\小新\\Desktop\\week1\\index.html"], ans: 0 },
      { q: "表單裡三個「入坑程度」的單選圓圈（radio）竟然可以同時選起來，最可能的原因是？",
        c: ["三個 radio 都少了 label", "三個 radio 的 name 不一樣", "沒有用 <form> 包起來", "沒有寫 placeholder"], ans: 1 },
      { q: "導覽列的 <a href=\"#rank\">排行榜</a> 點下去會跳到哪裡？",
        c: ["同資料夾裡叫 rank.html 的檔案", "頁面上 class=\"rank\" 的元素", "網頁的最上方", "同一頁裡 id=\"rank\" 的元素"], ans: 3 }
    ]
  },
  {
    title: "CSS 換裝秀",
    list: [
      { q: "在 CSS 規則 .card { background: #ffffff; } 中，.card 是什麼？",
        c: ["class 選擇器，選到所有 class=\"card\" 的元素", "id 選擇器，只選到一個元素", "標籤選擇器，選到所有 <card> 標籤", "屬性，代表要改的樣式"], ans: 0 },
      { q: "三條規則同時想改同一個段落的文字顏色（不算行內 style），哪一條權重最高？",
        c: ["p { color: red; }", ".tag { color: blue; }", "#me { color: green; }", "寫在最後面的 p { color: pink; }"], ans: 2 },
      { q: "盒模型（box model）由內到外的四層順序是？",
        c: ["margin → border → padding → content", "content → border → padding → margin", "padding → content → border → margin", "content → padding → border → margin"], ans: 3 },
      { q: "寬高都是 110px 的正方形頭貼，要變成正圓形，應該加哪一行？",
        c: ["border: 50%;", "border-radius: 50%;", "box-shadow: 50%;", "shape: round;"], ans: 1 },
      { q: ".title { color: tomato font-size: 2rem; } 少了一個分號，畫面會怎樣？",
        c: ["只有 color 有效", "兩行一起失效", "只有 font-size 有效", "瀏覽器會自動補上分號，一切正常"], ans: 1 }
    ]
  },
  {
    title: "排版魔術",
    list: [
      { q: "IG 導覽列「logo 貼最左、選單貼最右、中間留空」，Flexbox 容器要用哪個設定？",
        c: ["justify-content: center;", "justify-content: flex-start;", "align-items: center;", "justify-content: space-between;"], ans: 3 },
      { q: "想讓三個連結橫排，display: flex; 應該寫在哪裡？",
        c: ["包住三個連結的爸爸（容器）身上", "每一個連結 a 身上", "<body> 和每個 a 都要寫", "寫在 @media 裡才會生效"], ans: 0 },
      { q: "grid-template-columns: repeat(3, 1fr); 的意思是？",
        c: ["每欄固定 3px 寬", "分成 1 欄，每欄 3 份寬", "分成 3 欄，每欄平分 1 份寬度", "每排最多 3 個，超過就隱藏"], ans: 2 },
      { q: "用「手機優先」寫相簿：預設 1 欄、600px 以上變 2 欄，哪一種寫法正確？",
        c: ["先寫 @media (min-width: 600px) 的 2 欄，再寫預設的 1 欄", "先寫預設的 1 欄，最後再寫 @media (min-width: 600px) 的 2 欄", "@media min-width:600px { 2 欄 }（不加括號）", ".gallery { grid-template-columns: repeat(2, 1fr) min-width 600px; }"], ans: 1 },
      { q: "相簿裡的照片比例各不相同，要填滿正方形格子又不被壓扁，該用哪一組設定？",
        c: ["width: 1000px; 加上 height: 1000px;", "object-fit: fill;", "aspect-ratio: 1 / 1; 加上 object-fit: cover;", "overflow: hidden; 就夠了"], ans: 2 }
    ]
  },
  {
    title: "動起來！",
    list: [
      { q: "關於 transition，下列哪一個說法正確？",
        c: ["它會讓元素一打開網頁就自己不停地動", "它不會自己讓東西動，而是在屬性值改變時（例如 hover）幫變化加上慢動作", "它只能用來旋轉元素", "它要搭配 @keyframes 才能使用"], ans: 1 },
      { q: "想讓卡片「進入」畫面時一開始快、最後像煞車一樣慢慢停下來，速度曲線應該選？",
        c: ["linear", "ease-in", "ease", "ease-out"], ans: 3 },
      { q: "想讓蛋糕一打開網頁就自己左右搖擺、而且無限循環，應該怎麼做？",
        c: ["先用 @keyframes 畫分鏡，再寫 animation: 名字 1s ease-in-out infinite alternate;", "只寫 transition: all 1s;", "寫 :hover { transform: rotate(10deg); }", "寫 transform-origin: center;"], ans: 0 },
      { q: "已經在 :root 宣告 --main: #ff5c8a;，要讓 h1 使用這個顏色，正確寫法是？",
        c: ["h1 { color: --main; }", "h1 { color: $main; }", "h1 { color: var(--main); }", "h1 { color: var(main); }"], ans: 2 },
      { q: "做 3D 翻牌時，哪一個屬性讓「背對觀眾的那一面就隱形」，正反兩面才不會互相穿透？",
        c: ["backface-visibility: hidden;", "perspective: 1000px;", "transform: rotateY(180deg);", "opacity: 0;"], ans: 0 }
    ]
  },
  {
    title: "JavaScript 覺醒",
    list: [
      { q: "在 JavaScript 中，\"18\" + 1 的結果是什麼？",
        c: ["19", "\"19\"", "\"181\"", "出現錯誤"], ans: 2 },
      { q: "陣列 levels 裡有 6 支籤，要隨機抽出 0～5 其中一個編號，正確公式是？",
        c: ["Math.floor(Math.random() * levels.length)", "Math.random(levels.length)", "Math.floor(Math.random()) * levels.length", "Math.random() * levels.length"], ans: 0 },
      { q: "在 if 判斷裡，要比較「運勢是不是大吉」，下列哪一個寫法正確？",
        c: ["if (result = \"大吉\")", "if (result == 大吉)", "if (result => \"大吉\")", "if (result === \"大吉\")"], ans: 3 },
      { q: "為什麼 <script src=\"script.js\"></script> 建議放在 </body> 的正前方？",
        c: ["這樣 JavaScript 會跑得比較快", "瀏覽器由上往下讀，放最後面時畫面元素都讀好了，JavaScript 才抓得到它們", "放在 head 裡瀏覽器不會執行 JavaScript", "這樣才能省略 </script>"], ans: 1 },
      { q: "籤筒裡「所有籤詩的清單」在程式執行中不會被換掉，最適合用哪個關鍵字宣告？",
        c: ["const", "let", "function", "if"], ans: 0 }
    ]
  },
  {
    title: "操控網頁",
    list: [
      { q: "document.querySelector(\".drink\") 和 querySelectorAll(\".drink\") 的差別是？",
        c: ["兩者完全一樣", "querySelector 只拿到第一個符合的元素；querySelectorAll 拿到所有符合的元素", "querySelector 只能用 id 選擇器", "querySelectorAll 只能用標籤選擇器"], ans: 1 },
      { q: "用 JavaScript 在購物車清單多加一項，正確的步驟順序是？",
        c: ["先 append 放上畫面，再 createElement 做出元素", "直接寫 li.textContent = \"珍奶\"，元素就會自己出現", "先 remove()，再 createElement", "createElement 拿空杯 → 設定 textContent / class 裝料 → append 放上櫃台"], ans: 3 },
      { q: "menu = [{name:\"珍珠奶茶\",price:55}, {name:\"四季春\",price:35}, {name:\"芒果冰沙\",price:70}]，menu[2].name 是？",
        c: ["\"四季春\"", "70", "\"芒果冰沙\"", "undefined"], ans: 2 },
      { q: "表單按下送出後網頁會重新整理，購物車瞬間清空。事件函式裡要先寫哪一行來阻止？",
        c: ["event.preventDefault();", "event.stopTimer();", "location.reload();", "form.remove();"], ans: 0 },
      { q: "用迴圈把每杯的 price 加總時，其中一杯不小心打成 prcie: 35，總金額會變成什麼？",
        c: ["照樣算出正確總額", "自動略過那一杯", "NaN（Not a Number，不是數字）", "出現紅字並停止整個網頁"], ans: 2 }
    ]
  },
  {
    title: "破關！記憶翻牌遊戲",
    list: [
      { q: "Fisher–Yates 洗牌法中，Math.floor(Math.random() * (i + 1)) 為什麼要乘 (i + 1) 而不是 i？",
        c: ["少了 +1 就抽不到第 i 張自己，有些順序永遠洗不出來，結果不公平", "乘 i 會讓程式當掉", "因為陣列編號從 1 開始", "乘 (i + 1) 洗得比較快"], ans: 0 },
      { q: "遊戲裡「每隔 1 秒讓秒數 +1」應該用哪一個計時器？",
        c: ["setTimeout", "clearInterval", "setInterval", "localStorage"], ans: 2 },
      { q: "按「重新開始」時，如果沒有先 clearInterval(timerId) 就又開一個新的計時器，會發生什麼事？",
        c: ["新計時器會自動取代舊的，沒有影響", "好幾個計時器同時在跑，時間越跑越快", "計時器會停止", "瀏覽器會顯示錯誤並重新整理"], ans: 1 },
      { q: "想把最佳紀錄物件 { moves: 12, seconds: 40 } 存進 localStorage，正確寫法是？",
        c: ["localStorage.setItem(\"best\", record);", "localStorage.getItem(\"best\", record);", "localStorage.best = JSON.parse(record);", "localStorage.setItem(\"best\", JSON.stringify(record));"], ans: 3 },
      { q: "第一次玩遊戲還沒有最佳紀錄時，localStorage.getItem(\"memory-best\") 會拿到什麼？",
        c: ["0", "\"\"（空字串）", "null", "undefined 並出現紅字錯誤"], ans: 2 }
    ]
  }
];

let webWeek = 0;   // 現在選的是第幾週（0 是第 1 週）
let weeks = document.getElementById("weeks");
let weekList = document.getElementById("weekList");

// 用迴圈做出 8 個週次按鈕
for (let i = 0; i < webWeeks.length; i++) {
  let btn = document.createElement("button");
  btn.className = "board week-btn";
  btn.innerHTML = "第 " + (i + 1) + " 週<span class=\"building-sub\">" + webWeeks[i].title + "</span>";
  btn.addEventListener("click", function () {
    webWeek = i;
    weeks.classList.add("hidden");
    openQuiz("web");
  });
  weekList.appendChild(btn);
}

// 教學大樓選單點「Web 新手村」：先到選週畫面（還不換背景）
document.getElementById("btnGoWeb").addEventListener("click", function () {
  building.classList.add("hidden");
  weeks.classList.remove("hidden");
});

// 選週畫面返回教學大樓
document.getElementById("btnWeeksBack").addEventListener("click", function () {
  weeks.classList.add("hidden");
  building.classList.remove("hidden");
});

// 第 n 題（n 從 1 開始）
function showWebQuestion(n) {
  let item = webWeeks[webWeek].list[n - 1];
  setQuestion4(item.q, item.c[0], item.c[1], item.c[2], item.c[3], item.c[item.ans]);
}

// ===== 點名：拍照打卡，記錄時間 =====
let attend = document.getElementById("attend");
let cameraInput = document.getElementById("cameraInput");
let attendList = document.getElementById("attendList");
let attendCount = document.getElementById("attendCount");
let attendTimes = 0;   // 點名幾次了

// 數字補成兩位數：5 → "05"
function two(n) {
  if (n < 10) {
    return "0" + n;
  }
  return "" + n;
}

// 打開點名畫面
document.getElementById("btnAttend").addEventListener("click", function () {
  home.classList.add("hidden");
  attend.classList.remove("hidden");
});

// 返回校園
document.getElementById("btnAttendBack").addEventListener("click", function () {
  attend.classList.add("hidden");
  home.classList.remove("hidden");
});

// 拍好照片（或選好照片）之後
cameraInput.addEventListener("change", function () {
  let file = cameraInput.files[0];
  if (!file) {
    return;   // 取消拍照
  }

  // 【超出 W8】把照片變成可以放進 <img> 的網址
  let photo = URL.createObjectURL(file);

  // 【超出 W8】取得現在的日期和時間
  let now = new Date();
  let time = two(now.getHours()) + ":" + two(now.getMinutes());

  attendTimes = attendTimes + 1;
  attendCount.textContent = "已點名 " + attendTimes + " 次";

  // 新的一筆加在最上面
  attendList.innerHTML =
    '<div class="board attend-item">' +
      '<img src="' + photo + '" alt="點名照片">' +
      '<p class="attend-time">' + time + ' 點名</p>' +
    '</div>' + attendList.innerHTML;

  cameraInput.value = "";   // 清掉，下次拍同一張也會觸發
});

// ===== 找地標：拍照，模型認出是哪一個地標 =====
let landmark = document.getElementById("landmark");
let landmarkInput = document.getElementById("landmarkInput");
let landmarkPhoto = document.getElementById("landmarkPhoto");
let landmarkText = document.getElementById("landmarkText");
let landmarkCount = document.getElementById("landmarkCount");

// 模型的 6 個答案（順序跟訓練時一樣，最後一個是「不是地標」）
let landmarkNames = ["咖啡園", "讀書明理做人石碑", "校犬長毛紀念碑", "有蛇出沒告示牌", "紅色雕塑", "其他"];

// 找到了沒：一個字代表一個地標，"1" 找到、"0" 還沒，例如 "10100"
let found = localStorage.getItem("landmarks");
if (!found) {
  found = "00000";
}

let net = null;         // MobileNet：把照片變成特徵
let landmarkModel = null;   // 我們訓練的分類層：特徵 → 6 個分數
let modelLoading = false;

// 更新五個地標的板子和數量
function showFound() {
  let count = 0;
  for (let i = 0; i < 5; i++) {
    let item = document.getElementById("lm" + i);
    let name = document.getElementById("lmName" + i);
    if (found[i] === "1") {
      name.textContent = landmarkNames[i];
      item.classList.add("found");
      count = count + 1;
    } else {
      name.textContent = "？？？";
      item.classList.remove("found");
    }
  }
  landmarkCount.textContent = "已找到 " + count + " / 5 個";
  if (count === 5) {
    landmarkCount.textContent = "五個地標全部找到了！";
  }
}
showFound();

// 【超出 W8】載入一個 js 檔（用完才載，不拖慢遊戲一開始）
function loadScript(src) {
  return new Promise(function (resolve, reject) {
    let s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

// 【超出 W8】第一次打開時才載入模型（約 16 MB）
async function loadModel() {
  if (net || modelLoading) {
    return;
  }
  modelLoading = true;
  landmarkText.textContent = "模型載入中，請稍等……";
  try {
    await loadScript("models/tf.min.js");
    await loadScript("models/mobilenet.min.js");
    // inputRange 一定要寫，不然結果會錯
    net = await mobilenet.load({ version: 2, alpha: 1.0, modelUrl: "models/mobilenet/model.json", inputRange: [0, 1] });
    landmarkModel = await tf.loadLayersModel("models/landmark.json");
    landmarkText.textContent = "到校園裡找這五個地標，按右上角拍照！";
  } catch (e) {
    landmarkText.textContent = "模型載入失敗，請檢查網路後再打開一次";
  }
  modelLoading = false;
}

// 在教學大樓選單按「遊戲」（拍照找地標）
btnGoLandmark.addEventListener("click", function () {
  building.classList.add("hidden");
  landmark.classList.remove("hidden");
  loadModel();
});

// 返回教學大樓
document.getElementById("btnLandmarkBack").addEventListener("click", function () {
  landmark.classList.add("hidden");
  building.classList.remove("hidden");
});

// 拍好照片之後：等照片讀進來，再交給模型
landmarkInput.addEventListener("change", function () {
  let file = landmarkInput.files[0];
  if (!file) {
    return;
  }
  landmarkPhoto.src = URL.createObjectURL(file);   // 【超出 W8】
  landmarkPhoto.classList.remove("hidden");
  landmarkText.textContent = "辨識中……";
  landmarkInput.value = "";   // 同一張可以再選一次
});

landmarkPhoto.addEventListener("load", function () {
  guessLandmark();
});

// 【超出 W8】用模型猜照片是哪一個地標
async function guessLandmark() {
  if (!net) {
    await loadModel();
    if (!net) {
      return;
    }
  }
  let result = landmarkModel.predict(net.infer(landmarkPhoto, true));
  let scores = await result.data();   // 6 個分數，加起來是 1
  result.dispose();

  // 找最高分的那一個
  let best = 0;
  for (let i = 1; i < 6; i++) {
    if (scores[i] > scores[best]) {
      best = i;
    }
  }
  let percent = Math.round(scores[best] * 100);

  // 最高分是「其他」，或分數不到 70%，就當作沒認出來
  if (best === 5 || scores[best] < 0.7) {
    landmarkText.textContent = "這裡好像不是地標，換個角度再拍一次！";
    return;
  }

  let name = landmarkNames[best];
  if (found[best] === "1") {
    landmarkText.textContent = "這是「" + name + "」（" + percent + "%）\n已經找過囉！";
  } else {
    // 把第 best 個字改成 "1"
    found = found.substring(0, best) + "1" + found.substring(best + 1);
    localStorage.setItem("landmarks", found);
    updateExp();   // 找到新地標，經驗 +1%
    landmarkText.textContent = "找到了！這是「" + name + "」（" + percent + "%）";
    showFound();
  }
}

// ===== 小遊戲 =====
let miniGames = document.getElementById("miniGames");
let tapGame = document.getElementById("tapGame");
let reactGame = document.getElementById("reactGame");

// 打開小遊戲選單
document.getElementById("btnMiniGames").addEventListener("click", function () {
  home.classList.add("hidden");
  miniGames.classList.remove("hidden");
});

// 小遊戲選單返回主畫面
document.getElementById("btnMiniBack").addEventListener("click", function () {
  miniGames.classList.add("hidden");
  home.classList.remove("hidden");
});

// 三個遊戲的「返回」：先把遊戲停掉，再回小遊戲選單
let miniBacks = document.querySelectorAll(".mini-back");
for (let i = 0; i < miniBacks.length; i++) {
  miniBacks[i].addEventListener("click", function () {
    stopTap();
    stopReact();
    stopSnake();
    tapGame.classList.add("hidden");
    snakeGame.classList.add("hidden");
    reactGame.classList.add("hidden");
    miniGames.classList.remove("hidden");
  });
}

// ----- 狂點 10 秒 -----
// 按一下圓圈就開始計時，那一下也算 1 下
let tapInfo = document.getElementById("tapInfo");
let tapBig = document.getElementById("tapBig");
let tapBest = document.getElementById("tapBest");
let tapCount = 0;
let tapLeft = 0;         // 還剩幾秒
let tapTimer = null;     // setInterval 的編號
let tapping = false;     // 正在計時
let tapLock = false;     // 剛結束時鎖 1 秒，免得還在狂點就不小心又開始

let tapRecord = Number(localStorage.getItem("tapBest"));   // 沒有紀錄是 null，Number(null) 是 0
tapBest.textContent = "最高紀錄：" + tapRecord + " 下";

document.getElementById("btnGoTap").addEventListener("click", function () {
  miniGames.classList.add("hidden");
  tapGame.classList.remove("hidden");
});

// 停掉計時器（返回、時間到都會用到）
function stopTap() {
  clearInterval(tapTimer);
  tapping = false;
}

function startTap() {
  clearInterval(tapTimer);   // 先關掉舊的，才不會越跑越快
  tapCount = 0;
  tapLeft = 10;
  tapping = true;
  tapInfo.textContent = "還剩 10 秒";
  tapTimer = setInterval(function () {
    tapLeft = tapLeft - 1;
    tapInfo.textContent = "還剩 " + tapLeft + " 秒";
    if (tapLeft <= 0) {
      stopTap();
      tapInfo.textContent = "時間到！你點了 " + tapCount + " 下";
      if (tapCount > tapRecord) {
        tapRecord = tapCount;
        localStorage.setItem("tapBest", tapRecord);
        tapInfo.textContent = "新紀錄！你點了 " + tapCount + " 下";
      }
      tapBest.textContent = "最高紀錄：" + tapRecord + " 下";
      tapLock = true;
      setTimeout(function () {
        tapLock = false;
        tapBig.textContent = "再玩";
      }, 1000);
    }
  }, 1000);
}

tapBig.addEventListener("click", function () {
  if (tapLock) {
    return;
  }
  if (tapping === false) {
    startTap();
  }
  tapCount = tapCount + 1;
  tapBig.textContent = tapCount;
});

// ----- 貪吃蛇 -----
let snakeGame = document.getElementById("snakeGame");
let snakeBoard = document.getElementById("snakeBoard");
let snakeInfo = document.getElementById("snakeInfo");
let snakeStart = document.getElementById("snakeStart");
let size = 15;           // 15×15 格
let cells = [];          // 所有格子
let snake = [];          // 蛇的身體，每一節是 { x, y }，第 0 節是頭
let dirX = 1;            // 現在往哪走
let dirY = 0;
let nextX = 1;           // 玩家按的下一個方向
let nextY = 0;
let snakeFood = { x: 0, y: 0 };
let snakeScore = 0;
let snakeTimer = null;
let snakeRecord = Number(localStorage.getItem("snakeBest"));

// 用迴圈做出 225 個格子
for (let i = 0; i < size * size; i++) {
  let cell = document.createElement("div");
  cell.className = "cell";
  snakeBoard.appendChild(cell);
  cells.push(cell);
}

function showSnakeScore() {
  snakeInfo.textContent = "分數：" + snakeScore + "　最高：" + snakeRecord;
}
showSnakeScore();

// 把蛇和食物畫到格子上
function drawSnake() {
  for (let i = 0; i < cells.length; i++) {
    cells[i].className = "cell";
  }
  for (let i = 0; i < snake.length; i++) {
    cells[snake[i].y * size + snake[i].x].classList.add("snake");
  }
  cells[snake[0].y * size + snake[0].x].classList.add("head");
  cells[snakeFood.y * size + snakeFood.x].classList.add("apple");
}

// 這一格是不是蛇的身體
function onSnake(x, y) {
  for (let i = 0; i < snake.length; i++) {
    if (snake[i].x === x && snake[i].y === y) {
      return true;
    }
  }
  return false;
}

// 隨機放食物，不能放在蛇身上
function placeFood() {
  let x = Math.floor(Math.random() * size);
  let y = Math.floor(Math.random() * size);
  while (onSnake(x, y)) {
    x = Math.floor(Math.random() * size);
    y = Math.floor(Math.random() * size);
  }
  snakeFood = { x: x, y: y };
}

// 停掉（返回、撞到都會用到）
function stopSnake() {
  clearInterval(snakeTimer);
  snakeTimer = null;
  snakeStart.textContent = "開始";
}

function startSnake() {
  clearInterval(snakeTimer);   // 先關掉舊的，才不會越跑越快
  snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
  dirX = 1;
  dirY = 0;
  nextX = 1;
  nextY = 0;
  snakeScore = 0;
  showSnakeScore();
  placeFood();
  drawSnake();
  snakeStart.textContent = "";
  snakeTimer = setInterval(moveSnake, 180);
}

// 每 0.18 秒走一格
function moveSnake() {
  dirX = nextX;
  dirY = nextY;
  let head = { x: snake[0].x + dirX, y: snake[0].y + dirY };
  let eat = head.x === snakeFood.x && head.y === snakeFood.y;
  if (eat === false) {
    snake.pop();   // 沒吃到：尾巴往前收一格
  }
  // 撞牆或撞到自己就結束
  if (head.x < 0 || head.x >= size || head.y < 0 || head.y >= size || onSnake(head.x, head.y)) {
    stopSnake();
    snakeStart.textContent = "再玩";
    snakeInfo.textContent = "撞到了！得到 " + snakeScore + " 分";
    if (snakeScore > snakeRecord) {
      snakeRecord = snakeScore;
      localStorage.setItem("snakeBest", snakeRecord);
      snakeInfo.textContent = "新紀錄！" + snakeScore + " 分";
    }
    return;
  }
  snake.unshift(head);   // 頭往前一格（unshift 放到陣列最前面）
  if (eat) {
    snakeScore = snakeScore + 1;
    showSnakeScore();
    placeFood();
  }
  drawSnake();
}

// 換方向：不能直接掉頭
function turn(x, y) {
  if (x === -dirX && y === -dirY) {
    return;
  }
  nextX = x;
  nextY = y;
}

document.getElementById("btnGoSnake").addEventListener("click", function () {
  miniGames.classList.add("hidden");
  snakeGame.classList.remove("hidden");
});

snakeStart.addEventListener("click", function () {
  if (snakeTimer === null) {
    startSnake();
  }
});
document.getElementById("padUp").addEventListener("click", function () { turn(0, -1); });
document.getElementById("padDown").addEventListener("click", function () { turn(0, 1); });
document.getElementById("padLeft").addEventListener("click", function () { turn(-1, 0); });
document.getElementById("padRight").addEventListener("click", function () { turn(1, 0); });

// 電腦也可以用鍵盤方向鍵
document.addEventListener("keydown", function (event) {
  if (snakeGame.classList.contains("hidden")) {
    return;
  }
  if (event.key === "ArrowUp") { turn(0, -1); }
  if (event.key === "ArrowDown") { turn(0, 1); }
  if (event.key === "ArrowLeft") { turn(-1, 0); }
  if (event.key === "ArrowRight") { turn(1, 0); }
});

// ----- 反應力測試 -----
let reactInfo = document.getElementById("reactInfo");
let reactBig = document.getElementById("reactBig");
let reactBest = document.getElementById("reactBest");
let reactState = "ready";   // ready 還沒開始、wait 等變綠、go 已經變綠
let reactTimer = null;      // setTimeout 的編號
let goTime = 0;             // 變綠的那一刻

let reactRecord = Number(localStorage.getItem("reactBest"));   // 0 代表還沒有紀錄
if (reactRecord > 0) {
  reactBest.textContent = "最快紀錄：" + reactRecord + " 毫秒";
}

document.getElementById("btnGoReact").addEventListener("click", function () {
  miniGames.classList.add("hidden");
  reactGame.classList.remove("hidden");
});

// 停掉（返回時用）
function stopReact() {
  clearTimeout(reactTimer);
  reactState = "ready";
  reactBig.textContent = "開始";
  reactBig.classList.remove("wait");
  reactBig.classList.remove("go");
}

reactBig.addEventListener("click", function () {
  if (reactState === "ready") {
    // 開始：等 1～4 秒隨機時間才變綠
    reactState = "wait";
    reactBig.textContent = "等一下……";
    reactBig.classList.add("wait");
    reactInfo.textContent = "變綠色就馬上按！";
    let delay = 1000 + Math.floor(Math.random() * 3000);
    reactTimer = setTimeout(function () {
      reactState = "go";
      reactBig.textContent = "按！";
      reactBig.classList.remove("wait");
      reactBig.classList.add("go");
      goTime = Date.now();   // 【超出 W8】現在的時間（毫秒）
    }, delay);
  } else if (reactState === "wait") {
    // 還沒變綠就按了
    clearTimeout(reactTimer);
    reactState = "ready";
    reactBig.textContent = "再試一次";
    reactBig.classList.remove("wait");
    reactInfo.textContent = "太早了！要等變綠色才能按";
  } else {
    // 變綠之後按：算花了幾毫秒
    let ms = Date.now() - goTime;   // 【超出 W8】
    reactState = "ready";
    reactBig.textContent = "再玩一次";
    reactBig.classList.remove("go");
    reactInfo.textContent = "你的反應時間：" + ms + " 毫秒";
    if (reactRecord === 0 || ms < reactRecord) {
      reactRecord = ms;
      localStorage.setItem("reactBest", reactRecord);
      reactInfo.textContent = "新紀錄！" + ms + " 毫秒";
    }
    reactBest.textContent = "最快紀錄：" + reactRecord + " 毫秒";
  }
});

// ===== 經驗條（主畫面左上角） =====
// 問答 15%、AI 程式設計 30%、Web 新手村每完成 1 週 50 ÷ 8 = 6.25%、找地標每找到 1 個 1%（5 個共 5%）
// 作答到最後一題就算完成，存在 localStorage
let fill = document.getElementById("fill");
let expText = document.getElementById("expText");

// 作答結束時呼叫：記下這次完成的是哪一個
function saveDone() {
  if (quizMode === "campus") {
    localStorage.setItem("doneQuiz", "1");
  } else if (quizMode === "ai") {
    localStorage.setItem("doneAI", "1");
  } else {
    // Web 新手村 8 週用 8 個字記錄，像 "10100000" 代表完成第 1、3 週
    let weeksDone = localStorage.getItem("doneWeb");
    if (weeksDone === null) {
      weeksDone = "00000000";
    }
    weeksDone = weeksDone.substring(0, webWeek) + "1" + weeksDone.substring(webWeek + 1);   // 把第 webWeek 個字換成 1（跟找地標一樣的寫法）
    localStorage.setItem("doneWeb", weeksDone);
  }
  updateExp();
}

// 算出經驗百分比，更新經驗條
function updateExp() {
  let exp = 0;
  if (localStorage.getItem("doneQuiz") === "1") {
    exp = exp + 15;
  }
  if (localStorage.getItem("doneAI") === "1") {
    exp = exp + 30;
  }
  let weeksDone = localStorage.getItem("doneWeb");
  if (weeksDone !== null) {
    for (let i = 0; i < weeksDone.length; i++) {
      if (weeksDone[i] === "1") {
        exp = exp + 50 / 8;
      }
    }
  }
  for (let i = 0; i < found.length; i++) {
    if (found[i] === "1") {
      exp = exp + 1;
    }
  }
  exp = Math.round(exp);   // 6.25 這種小數四捨五入
  fill.style.width = exp + "%";
  expText.textContent = exp + "%";
}
updateExp();
