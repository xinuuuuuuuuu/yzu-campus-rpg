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

  // 多轉 5 圈，再加上 0～359 度的隨機角度
  wheelAngle = wheelAngle + 360 * 5 + Math.floor(Math.random() * 360);
  wheel.style.transform = "rotate(" + wheelAngle + "deg)";

  // 4 秒後轉盤停下來，看指針（正上方）指到哪一格
  setTimeout(function () {
    // 轉盤順時針轉了 wheelAngle 度，正上方對到的就是轉盤上「倒退回去」的那個角度
    let top = (360 - (wheelAngle % 360)) % 360;
    let index = Math.floor(top / 18);   // 每格 18 度
    let shop = document.getElementById("s" + index).textContent;
    foodResult.textContent = "今天就吃：" + shop + "！";
    spinning = false;

  }, 4000);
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
let rightText = document.getElementById("rightText");
let btnQuizStart = document.getElementById("btnQuizStart");

let qNum = 0;          // 現在第幾題
let qTotal = 12;       // 一共幾題
let answer = "";       // 這題的正確答案
let right = 0;         // 答對幾題
let answering = false; // 現在可不可以作答
let quizRun = 0;       // 每次開始或離開就加 1，舊的「等一下換下一題」會作廢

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

// 第 n 題
function showQuestion(n) {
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
    quizHint.textContent = "答錯了，答案是「" + answer + "」";
  }
  markRight(choiceA);
  markRight(choiceB);
  markRight(choiceC);
  let thisRun = quizRun;
  setTimeout(function () {
    if (thisRun === quizRun) {
      nextQuestion();
    }
  }, 900);   // 0.9 秒後換下一題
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

// 全部答完
function endQuiz() {
  choices.classList.add("hidden");
  quizNo.textContent = "作答結束";
  if (right === qTotal) {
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

// 從主畫面點「教學大樓」
document.getElementById("btnClass").addEventListener("click", function () {
  home.classList.add("hidden");
  quiz.classList.remove("hidden");
});

// 返回校園：下次進來重新開始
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
  home.classList.remove("hidden");
});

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
    if (found[i] === "1") {
      item.textContent = landmarkNames[i];
      item.classList.add("found");
      count = count + 1;
    } else {
      item.textContent = "？？？";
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

// 打開找地標
document.getElementById("btnLandmark").addEventListener("click", function () {
  home.classList.add("hidden");
  landmark.classList.remove("hidden");
  loadModel();
});

// 返回校園
document.getElementById("btnLandmarkBack").addEventListener("click", function () {
  landmark.classList.add("hidden");
  home.classList.remove("hidden");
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
    landmarkText.textContent = "找到了！這是「" + name + "」（" + percent + "%）";
    showFound();
  }
}
