// =====================================================
// story.js：劇情與任務流程
// 每個可以互動的物件，在 EVENTS 物件裡都有一個同名函式
// =====================================================

// 小幫手：建立一句台詞
function L(who, text) {
  return { who: who, text: text };
}

// 小幫手：建立一個有選項的台詞
function ask(who, text, choices) {
  return { who: who, text: text, choices: choices };
}

function stage() {
  return S.mainStoryStage;
}

function flag(name) {
  return S.flags[name] === true;
}

function setFlag(name) {
  S.flags[name] = true;
}

// ---------- 開場 ----------
function startStory() {
  setStage(1, function () {
    unlockQuest("S01");
    say([
      ask("手機", "⏰ 鈴鈴鈴——\n你已經按掉三次鬧鐘了，真的要起床了嗎？", [
        { text: "立刻起床", add: { STUDY: 1 }, tag: "S01" },
        { text: "再睡五分鐘", add: { SLEEP: 2 }, tag: "S01", absent: true },
        { text: "把鬧鐘關掉", add: { SLEEP: 1 }, tag: "S01", absent: true }
      ]),
      L("旁白", "鬧鐘今天也辛苦了。")
    ], function () {
      giveBadge("alarm");
      completeQuest("S01");
      say([
        L("手機", "07:50\n【大學生生態觀察計畫】\n早安，觀察員！今天是你的校園生活體驗日。請前往校園廣場找活動引導員小悠，領取任務手冊。")
      ]);
    });
  });
}

// ---------- 右上角的下一步提示 ----------
function mainHint() {
  const st = stage();
  if (st === 1) {
    if (!hasItem("handbook")) {
      return "往右走到五館廣場，找活動引導員小悠";
    }
    return "從五館廣場上方的「五館入口」進入教學大樓";
  }
  if (st === 2) {
    if (!flag("azheMet")) {
      return "和走廊上的阿哲說話";
    }
    if (!flag("signRead")) {
      return "查看牆上的教室指示牌";
    }
    if (!flag("seat")) {
      return "找到 A302 教室，按 E 進入";
    }
    return "上課中……離開教室就會下課";
  }
  if (st === 3) {
    if (!flag("qingMet") && S.stalls.length < 2) {
      return "到學餐（廣場右邊）找小晴";
    }
    if (S.stalls.length < 2) {
      return `探索攤位並決定午餐（已看 ${S.stalls.length} / 2 個攤位）`;
    }
    return "回到學餐門口和小晴說話";
  }
  if (st === 4) {
    if (!flag("afternoon")) {
      return "自由探索：去圖書館、七館（電腦教室・全家）或廣場社團找人聊聊";
    }
    return "準備放學：前往校門口（校園出口）";
  }
  if (st === 5) {
    return "在校門口和小悠說話";
  }
  return "";
}

// ---------- 物件什麼時候出現 ----------
function isVisible(id) {
  if (id === "you") {
    return stage() < 5;
  }
  if (id === "youEnd") {
    return stage() >= 5;
  }
  if (id === "azheBag") {
    return stage() >= 3;
  }
  if (id === "mysteryBag") {
    return !isDone("E03");
  }
  if (id === "catPlaza" || id === "catCafe" || id === "catLib") {
    return !S.catFound.includes(id);
  }
  return true;
}

// ---------- 主線目標頭上顯示「!」 ----------
function isMainTarget(id) {
  const st = stage();
  if (st === 1) {
    return id === "you" && !hasItem("handbook");
  }
  if (st === 2) {
    if (!flag("azheMet")) {
      return id === "azhe";
    }
    if (!flag("signRead")) {
      return id === "floorSign";
    }
    return id === "doorA302" && !flag("seat");
  }
  if (st === 3) {
    if (!flag("qingMet") || S.stalls.length >= 2) {
      return id === "qing";
    }
    const stallIds = ["stallRice", "stallChicken", "stallDrink"];
    return stallIds.includes(id) && !S.stalls.includes(id);
  }
  if (st === 4) {
    return !flag("afternoon") && ["yian", "akai", "club", "clerk"].includes(id);
  }
  if (st === 5) {
    return id === "youEnd";
  }
  return false;
}

// ---------- 進入地圖時 ----------
function onEnterMap(mapId, from) {
  // 第一章結束：拿著手冊走進教學大樓
  if (mapId === "hall" && stage() === 1 && hasItem("handbook")) {
    completeQuest("M1");
    say([L("手機", "第一階段完成。\n下一站：教學大樓。\n提醒：今天的課程可能比你想像中更有挑戰。")], function () {
      setStage(2, function () {
        say([L("旁白", "你走進教學大樓，看到阿哲正盯著課表發呆。")]);
      });
    });
    return;
  }

  // 第二章：第一次進教室，選座位
  if (mapId === "classroom" && stage() === 2 && !flag("seat")) {
    classStarts();
    return;
  }

  // 第二章結束：上完課離開教室
  if (mapId === "hall" && from === "classroom" && stage() === 2 && flag("seat")) {
    say([
      L("旁白", "♪ 噹——噹——噹——下課鐘響了。"),
      L("阿哲", "太好了！我今天終於找到教室了。雖然我還是不確定下一堂在哪裡。"),
      L("手機", "午餐時間即將開始。請前往學餐完成下一階段觀察。")
    ], function () {
      completeQuest("M2");
      setStage(3);
    });
    return;
  }

  // 圖書館造訪次數（下午才算）
  if (mapId === "library" && stage() >= 4) {
    S.libVisits++;
  }

  // 第五章：下午探索過，走到校門口
  if (mapId === "gate" && stage() === 4 && flag("afternoon")) {
    completeQuest("M4");
    setStage(5, function () {
      say([L("旁白", "夕陽把校門染成了橘色。小悠好像在校門口等你。")]);
    });
  }
}

// ---------- 執行物件的事件 ----------
function runEvent(id) {
  if (EVENTS[id]) {
    EVENTS[id]();
  } else if (id.indexOf("desk") === 0) {
    EVENTS.desk(id);
  } else if (id.indexOf("pc") === 0) {
    say([L("旁白", "電腦桌面上有一個叫「期末報告_最終版_真的最終版(3)」的檔案。")]);
  }
}

// ---------- 手機按鈕（彩蛋 02：班級群組） ----------
function usePhone() {
  if (isDone("E02")) {
    say([L("手機", `【校園觀察手冊】\n下一步：${mainHint()}`)]);
    return;
  }
  unlockQuest("E02");
  say([
    L("手機", "班級群組 99+\n「有人知道今天作業是什麼嗎？」\n「老師有說要交嗎？」"),
    ask("手機", "「誰有上課筆記？」\n「剛剛那個公告有人看懂嗎？」", [
      { text: "分享筆記", add: { SOCIAL: 2 }, tag: "E02" },
      { text: "回覆「我也不知道」", add: { SOCIAL: 1 }, tag: "E02" },
      { text: "已讀不回", tag: "E02" }
    ])
  ], function () {
    completeQuest("E02");
  });
}

// ---------- 第二章：上課 ----------
function classStarts() {
  say([
    L("老師", "同學們，今天我們先確認一下作業。"),
    L("旁白", "你看了一下教室：前排有人認真抄筆記，中間的同學偷偷看手機，後排有人趴著休息。"),
    ask("旁白", "要坐哪裡呢？", [
      { text: "坐前排，認真聽課", add: { STUDY: 3 } },
      { text: "坐中間，邊聽邊整理手機資料", add: { STUDY: 1, EXPLORE: 1 } },
      { text: "坐後排休息一下", add: { SLEEP: 2 }, absent: true }
    ]),
    L("旁白", "（上課中……可以和教室裡的同學互動。離開教室就下課了。）")
  ], function () {
    setFlag("seat");
    updateHud();
  });
}

// ---------- 第三章：午餐完成檢查 ----------
function checkLunchDone() {
  if (stage() !== 3 || S.stalls.length < 2 || !flag("qingMet")) {
    return;
  }
  say([
    L("小晴", "恭喜你完成午餐探索！記得，下午還有很多地方可以去。"),
    L("手機", "下午自由探索時間開始。你可以選擇前往圖書館、電腦教室、校園廣場或便利商店。")
  ], function () {
    completeQuest("M3");
    setStage(4, function () {
      say([L("手機", "下午課程已結束。\n現在進入自由探索時間。\n你可以完成支線、探索校園，或直接前往放學地點。\n今日行為將持續被記錄。")]);
    });
  });
}

// 第一次在攤位做午餐選擇
function stallFirst(id, lines) {
  say(lines, function () {
    if (!S.stalls.includes(id)) {
      S.stalls.push(id);
    }
    save();
    updateHud();
    render();
    if (S.stalls.length >= 2 && !flag("qingMet")) {
      say([L("旁白", "午餐看得差不多了，回學餐門口跟小晴說一聲吧。")]);
    } else {
      checkLunchDone();
    }
  });
}

// ---------- 找小橘（彩蛋 01） ----------
function findCat(id) {
  unlockQuest("E01");
  S.catFound.push(id);
  addScore("EXPLORE", 1, "E01");
  const n = S.catFound.length;
  const lines = ["喵。", "小橘看了你一眼，然後繼續睡覺。", "小橘似乎認得你，願意讓你拍照。"];
  say([L("小橘", lines[n - 1])], function () {
    if (n >= 3) {
      giveItem("catPhoto");
      giveBadge("catWatcher");
      completeQuest("E01");
    } else {
      toast(`找到小橘 ${n} / 3`);
    }
  });
}

// =====================================================
// 各物件的事件
// =====================================================
const EVENTS = {};

// ----- 小悠（廣場） -----
EVENTS.you = function () {
  if (stage() === 1 && !hasItem("handbook")) {
    say([
      ask("小悠", "早安！你就是今天的觀察員吧？", [
        { text: "沒錯，我已經準備好了。", add: { STUDY: 1 }, then: [L("小悠", "精神很好！今天應該會很順利。")] },
        { text: "請問有參加獎嗎？", add: { SOCIAL: 1 }, then: [L("小悠", "有喔，最後會得到一張專屬身份卡。")] },
        { text: "我可以先回去睡覺嗎？", add: { SLEEP: 1 }, absent: true, then: [L("小悠", "活動才剛開始耶！至少先拿手冊吧。")] }
      ]),
      L("小悠", "這是你的觀察手冊。今天請自然地度過校園生活，系統會記錄你的選擇。")
    ], function () {
      giveItem("handbook");
      say([
        L("小悠", "對了，你的學生證呢？進入某些教學區域可能會用到喔。"),
        L("我", "……咦？背包裡沒有！"),
        L("小悠", "可能掉在校門口附近了，長椅、公告欄、樹下都找找看吧。先去上課也沒關係喔！")
      ], function () {
        unlockQuest("S02");
      });
    });
    return;
  }
  if (!flag("youChat")) {
    setFlag("youChat");
    say([
      L("小悠", "你就是今天的觀察員嗎？歡迎！"),
      L("我", "這個活動真的會送卡片嗎？"),
      L("小悠", "會喔！而且是依照你的行為生成的專屬卡片。"),
      L("我", "所以我現在的一舉一動都會被記錄？"),
      L("小悠", "放心，我們只記錄遊戲裡的行為。")
    ]);
    return;
  }
  say([L("小悠", `請自然表現，這不是考試……應該啦。\n下一步：${mainHint()}`)]);
};

// ----- 小悠（第五章，校門口） -----
EVENTS.youEnd = function () {
  say([
    L("小悠", "辛苦了！今天的校園生活體驗快要結束了。"),
    L("我", "所以我真的會拿到卡片嗎？"),
    L("小悠", "當然。系統已經記錄你今天的行動了。"),
    ask("小悠", "在結束之前，你還想做什麼？", [
      { text: "去圖書館再讀一下。", add: { STUDY: 2 } },
      { text: "去學餐買晚餐。", add: { FOOD: 2 } },
      { text: "和朋友聊聊天。", add: { SOCIAL: 2 } },
      { text: "回家休息。", add: { SLEEP: 2 }, absent: true },
      { text: "再探索一次校園。", add: { EXPLORE: 2 } }
    ]),
    L("小悠", "好了，資料收集完成！")
  ], function () {
    completeQuest("M5");
    showResult();
  });
};

// ----- 校門口：消失的學生證（支線 02） -----
function studentIdFound() {
  say([L("旁白", "在長椅旁邊找到了學生證！")], function () {
    giveItem("studentId");
    addScore("EXPLORE", 2, "S02");
    completeQuest("S02");
    say([L("我", "還好找到了，不然今天可能連自己是學生都證明不了。")]);
  });
}

EVENTS.bench = function () {
  if (isActive("S02")) {
    studentIdFound();
  } else {
    say([L("旁白", "一張長椅，可以坐下來休息。")]);
  }
};

EVENTS.board = function () {
  if (isActive("S02")) {
    say([L("旁白", "公告欄上貼滿了社團海報……沒有學生證。")]);
  } else {
    say([L("旁白", "公告：「大學生生態觀察計畫」今日開跑！")]);
  }
};

EVENTS.treeSpot = function () {
  if (isActive("S02")) {
    say([L("旁白", "樹下只有落葉，沒有學生證。")]);
  } else {
    say([L("旁白", "樹蔭下很涼快。")]);
  }
};

// ----- 廣場：社團（第四章場景＋支線 12） -----
EVENTS.club = function () {
  if (stage() < 4) {
    say([L("社團學姊", "不用有經驗！我們可以從零開始！\n社團博覽會下午才開始，到時候再來找我喔！")]);
    return;
  }
  if (!flag("clubMain")) {
    say([
      ask("社團學姊", "同學！要不要了解一下我們社團？", [
        { text: "聽完整介紹", add: { SOCIAL: 2 }, then: [L("社團學姊", "太好了！我們每週三晚上社課，歡迎來玩！")] },
        { text: "幫忙發一張傳單", add: { SOCIAL: 2 }, then: [L("社團學姊", "謝謝你！你發傳單的樣子超專業。")] },
        { text: "禮貌拒絕", then: [L("社團學姊", "沒關係～有興趣隨時再來！")] }
      ])
    ], function () {
      setFlag("clubMain");
      setFlag("afternoon");
      unlockQuest("S12");
    });
    return;
  }
  if (!isDone("S12")) {
    say([
      ask("社團學姊", "同學！要不要加入我們社團？今天剛好有活動！", [
        { text: "聽完整介紹", add: { SOCIAL: 2 }, tag: "S12", run: function () { setFlag("clubJoin"); } },
        { text: "幫忙發傳單", add: { SOCIAL: 3 }, tag: "S12", run: function () { setFlag("clubJoin"); } },
        { text: "禮貌拒絕", tag: "S12" },
        { text: "詢問社團有沒有免費食物", add: { FOOD: 1, SOCIAL: 1 }, tag: "S12", run: function () { setFlag("clubJoin"); } }
      ]),
      L("社團學姊", "謝謝你！希望下次還能在社團活動見到你。")
    ], function () {
      if (flag("clubJoin")) {
        giveItem("clubSticker");
        giveBadge("clubExp");
      }
      completeQuest("S12");
    });
    return;
  }
  say([L("社團學姊", "不用有經驗！我們可以從零開始！")]);
};

EVENTS.clubTable = function () {
  say([L("旁白", "攤位上放著一疊傳單和「免費體驗」的牌子。")]);
};

// ----- 小橘 -----
EVENTS.catPlaza = function () { findCat("catPlaza"); };
EVENTS.catCafe = function () { findCat("catCafe"); };
EVENTS.catLib = function () { findCat("catLib"); };

// ----- 教學大樓走廊 -----
EVENTS.floorSign = function () {
  say([L("指示牌", "【樓層指示】\nA 棟 2 樓：A201–A210\nA 棟 3 樓：A301–A310\nB 棟 3 樓：B301–B310")], function () {
    setFlag("signRead");
    updateHud();
  });
};

function wrongDoor() {
  say([L("旁白", "這裡不是你的教室，再看看指示牌吧。")]);
}
EVENTS.doorA201 = wrongDoor;
EVENTS.doorB301 = wrongDoor;

EVENTS.doorA302 = function () {
  if (stage() === 2 && !flag("azheMet")) {
    say([L("旁白", "先和走廊上的阿哲聊聊吧，他好像也在找這間教室。")]);
    return;
  }
  goMap("classroom", 7, 5);
};

EVENTS.azhe = function () {
  // 主線：第一次見面
  if (stage() === 2 && !flag("azheMet")) {
    say([
      L("阿哲", "同學，請問你知道 A302 在哪裡嗎？"),
      L("我", "你不是就在教學大樓嗎？"),
      L("阿哲", "我知道啊，但我不知道是哪一邊。"),
      L("阿哲", "我知道方向，只是不知道目的地。")
    ], function () {
      setFlag("azheMet");
      unlockQuest("S03");
    });
    return;
  }
  // 支線 03：告訴阿哲 A302 在哪
  if (!isDone("S03")) {
    unlockQuest("S03");
    if (!flag("signRead")) {
      say([L("阿哲", "我已經在這棟樓繞了兩圈，為什麼還是找不到 A302？\n我們先看看牆上的指示牌好不好？")]);
      return;
    }
    say([
      ask("阿哲", "我已經在這棟樓繞了兩圈，為什麼還是找不到 A302？", [
        { text: "A302 在 A 棟三樓！", add: { STUDY: 1, SOCIAL: 1 }, tag: "S03", run: function () { setFlag("s03ok"); },
          then: [L("阿哲", "謝謝你！我終於知道自己在哪裡了……大概。")] },
        { text: "應該在 B 棟吧？", then: [L("阿哲", "我們還是看一下指示牌好了。")] },
        { text: "二樓吧，大概。", then: [L("阿哲", "我們還是看一下指示牌好了。")] }
      ])
    ], function () {
      if (flag("s03ok")) {
        giveBadge("direction");
        completeQuest("S03");
      }
    });
    return;
  }
  // 支線 06：作業去哪了
  if (stage() >= 3 && !isDone("S06")) {
    if (!flag("s06")) {
      setFlag("s06");
      unlockQuest("S06");
      say([L("阿哲", "我記得我有寫作業，但我不記得放在哪裡。\n可能在教室桌面、走廊長椅，還是……我的書包？")]);
    } else if (flag("homework")) {
      addScore("STUDY", 2, "S06");
      completeQuest("S06");
      say([L("我", "（把作業交給阿哲）"), L("阿哲", "原來它一直都在我身上，我到底在找什麼？")]);
    } else {
      say([L("阿哲", "教室桌面、走廊長椅、我的書包……到底在哪裡？")]);
    }
    return;
  }
  say([L("阿哲", "我知道方向，只是不知道目的地。")]);
};

EVENTS.azheBag = function () {
  if (isActive("S06") && !flag("homework")) {
    setFlag("homework");
    say([L("旁白", "在阿哲的書包裡找到作業了！拿去給他吧。")]);
  } else {
    say([L("旁白", "阿哲的書包，拉鍊開著。")]);
  }
};

EVENTS.hallBench = function () {
  if (isActive("S06") && !flag("homework")) {
    say([L("旁白", "走廊長椅上沒有作業。")]);
  } else {
    say([L("旁白", "走廊長椅，坐著可以看到人來人往。")]);
  }
};

// 彩蛋 03：神秘背包
EVENTS.mysteryBag = function () {
  unlockQuest("E03");
  say([
    L("旁白", "長椅旁有一個大背包，拉鍊沒拉好，看得到裡面：\n三本沒翻過的課本、半包餅乾、一條充電線，\n還有不知道哪一學期的講義。"),
    ask("旁白", "要怎麼做呢？", [
      { text: "幫忙尋找失主", add: { SOCIAL: 1, EXPLORE: 1 }, tag: "E03" },
      { text: "通知附近的同學", add: { SOCIAL: 1, EXPLORE: 1 }, tag: "E03" }
    ]),
    L("旁白", "失主很快就出現了，開心地把背包背走。")
  ], function () {
    giveItem("bagSticker");
    completeQuest("E03");
  });
};

// 彩蛋 04：永遠趕不上的人
EVENTS.runner = function () {
  if (isDone("E04")) {
    say([L("趕路同學", "謝謝你！我先跑了！")]);
    return;
  }
  unlockQuest("E04");
  say([
    L("趕路同學", "不好意思，請問 A302 在哪裡？"),
    L("我", "你剛剛不是才從 A302 出來嗎？"),
    ask("趕路同學", "對啊，所以我現在要去找下一間。", [
      { text: "提供地圖給他", add: { SOCIAL: 1, EXPLORE: 1 }, tag: "E04" },
      { text: "陪他查看課表", add: { SOCIAL: 1, EXPLORE: 1 }, tag: "E04" }
    ]),
    L("趕路同學", "原來下一堂在隔壁！謝啦！")
  ], function () {
    giveBadge("navigator");
    completeQuest("E04");
  });
};

// ----- A302 教室 -----
EVENTS.teacher = function () {
  if (stage() === 2) {
    say([L("老師", "上課要專心喔。")]);
  } else {
    say([L("老師", "下課了，記得複習。")]);
  }
};

EVENTS.frontStudent = function () {
  say([L("前排同學", "（正在認真抄筆記，沒空理你）")]);
};

EVENTS.phoneStudent = function () {
  say([L("中間的同學", "噓——我在查老師剛剛說的資料啦。")]);
};

// 支線 04：睡神同學
EVENTS.sleepy = function () {
  if (isDone("S04")) {
    say([L("睡神同學", "zzz……（這次是真的睡著了）")]);
    return;
  }
  unlockQuest("S04");
  say([
    L("旁白", "同學趴在桌上，桌上有一本空白筆記。你一靠近，他突然醒來——"),
    ask("睡神同學", "下課了嗎？老師剛剛說什麼？", [
      { text: "分享自己記下的重點", add: { STUDY: 2, SOCIAL: 1 }, tag: "S04" },
      { text: "告訴他課程還沒結束", add: { STUDY: 1 }, tag: "S04" },
      { text: "叫他先清醒一下", add: { SOCIAL: 1 }, tag: "S04" }
    ]),
    L("睡神同學", "謝謝你，我下次一定會認真聽……如果沒有睡著的話。")
  ], function () {
    giveItem("noteSticker");
    completeQuest("S04");
  });
};

// 支線 05：手機不能亡
EVENTS.worried = function () {
  if (isDone("S05")) {
    say([L("焦急的同學", "謝謝你！手機我會好好保管的。")]);
    return;
  }
  if (!flag("s05")) {
    setFlag("s05");
    unlockQuest("S05");
    say([L("焦急的同學", "我的手機不見了！剛剛明明還在桌上！\n桌子底下、講桌旁、書包旁……拜託幫我找找！")]);
    return;
  }
  if (flag("phoneFound")) {
    addScore("SOCIAL", 2, "S05");
    completeQuest("S05");
    say([L("我", "（把手機交還）"), L("焦急的同學", "找到了！我剛剛差點以為要用紙筆生活了。")]);
    return;
  }
  say([L("焦急的同學", "桌子底下、講桌旁、書包旁……拜託幫我找找！")]);
};

EVENTS.podium = function () {
  if (isActive("S05") && !flag("phoneFound")) {
    say([L("旁白", "講桌旁沒有手機。")]);
  } else {
    say([L("旁白", "講桌上放著老師的點名表。")]);
  }
};

EVENTS.classBag = function () {
  if (isActive("S05") && !flag("phoneFound")) {
    say([L("旁白", "書包旁只有一把摺疊傘，沒有手機。")]);
  } else {
    say([L("旁白", "某位同學的書包。")]);
  }
};

EVENTS.desk = function (id) {
  // desk8 是「桌子底下」，desk3 是阿哲作業的「教室桌面」
  if (id === "desk8" && isActive("S05") && !flag("phoneFound")) {
    setFlag("phoneFound");
    say([L("旁白", "在桌子底下找到一支手機！拿去還給焦急的同學吧。")]);
    return;
  }
  if (id === "desk3" && isActive("S06") && !flag("homework")) {
    say([L("旁白", "教室桌面上沒有阿哲的作業。")]);
    return;
  }
  if (isActive("S05") && !flag("phoneFound")) {
    say([L("旁白", "這張桌子底下沒有手機。")]);
    return;
  }
  say([L("旁白", "一張普通的課桌，上面刻著「期中加油」。")]);
};

// ----- 學餐 -----
EVENTS.qing = function () {
  if (stage() < 3) {
    say([L("小晴", "你可以不知道今天星期幾，但不能不知道今天吃什麼。\n現在還沒到午餐時間喔，先去上課吧！")]);
    return;
  }
  if (!flag("qingMet")) {
    say([
      L("小晴", "你來得正好！今天學餐有幾個熱門攤位，不過人潮很多。你要不要一起看看？"),
      L("我", "吃飯也算調查內容嗎？"),
      L("小晴", "當然！午餐是大學生生活的重要環節！")
    ], function () {
      setFlag("qingMet");
      updateHud();
      checkLunchDone();
    });
    return;
  }
  // 依完成的學餐任務給不同反應
  if (isDone("S07") && isDone("S08")) {
    say([L("小晴", "雞排和飲料都搞定了？你根本是學餐達人！")]);
  } else if (isDone("S07")) {
    say([L("小晴", "聽說你遇到最後一塊雞排事件？飲料攤也去看看吧！")]);
  } else if (S.stalls.length > 0) {
    say([L("小晴", "雞排攤和飲料攤常常有突發狀況，多去看看喔！")]);
  } else {
    say([L("小晴", "你可以不知道今天星期幾，但不能不知道今天吃什麼。")]);
  }
};

function notOpen() {
  say([L("老闆", "還沒開始營業喔，中午再來！")]);
}

EVENTS.stallRice = function () {
  if (stage() < 3) { notOpen(); return; }
  if (!S.stalls.includes("stallRice")) {
    stallFirst("stallRice", [
      ask("老闆", "今天滷肉飯有套餐，價格實在、份量剛好。", [
        { text: "買一份套餐", add: { FOOD: 2 } },
        { text: "先問有沒有學生優惠", add: { SAVE: 2 } },
        { text: "再看看其他攤位", add: { EXPLORE: 1 } }
      ])
    ]);
    return;
  }
  say([L("老闆", "謝謝光臨！滷肉飯明天也在喔。")]);
};

EVENTS.stallChicken = function () {
  if (stage() < 3) { notOpen(); return; }
  if (!S.stalls.includes("stallChicken")) {
    stallFirst("stallChicken", [
      ask("老闆", "今天雞排剛出爐！", [
        { text: "買雞排", add: { FOOD: 3 } },
        { text: "問有沒有比較便宜的小份", add: { SAVE: 1, FOOD: 1 } },
        { text: "先不買，去別處看看", add: { EXPLORE: 1 } }
      ])
    ]);
    return;
  }
  if (!isDone("S07")) {
    unlockQuest("S07");
    say([
      L("老闆", "同學，現在只剩最後一塊雞排了喔！"),
      ask("旁白", "旁邊另一位同學也正準備購買。", [
        { text: "排隊等待", add: { FOOD: 2 }, tag: "S07" },
        { text: "禮貌讓給對方", add: { SOCIAL: 2 }, tag: "S07" },
        { text: "放棄雞排，改買其他食物", add: { EXPLORE: 1 }, tag: "S07" }
      ]),
      L("旁白", "人生有很多選擇，但雞排只有最後一塊。")
    ], function () {
      giveItem("chickenIcon");
      completeQuest("S07");
    });
    return;
  }
  say([L("老闆", "雞排賣完囉，明天請早！")]);
};

EVENTS.stallDrink = function () {
  if (stage() < 3) { notOpen(); return; }
  if (!S.stalls.includes("stallDrink")) {
    stallFirst("stallDrink", [
      ask("店員", "今天第二杯有折扣，要不要揪同學一起買？", [
        { text: "自己買一杯", add: { FOOD: 1 } },
        { text: "找朋友一起買", add: { SOCIAL: 2 } },
        { text: "今天先省下來", add: { SAVE: 2 } }
      ])
    ]);
    return;
  }
  if (!isDone("S08")) {
    unlockQuest("S08");
    say([
      ask("店員", "同學，今天想喝什麼？\n（珍珠奶茶、紅茶、綠茶）", [
        { text: "珍珠奶茶", add: { FOOD: 2 }, tag: "S08" },
        { text: "紅茶", add: { FOOD: 1, SAVE: 1 }, tag: "S08" },
        { text: "綠茶", add: { FOOD: 1, SAVE: 1 }, tag: "S08" },
        { text: "先不買", add: { SAVE: 1 }, tag: "S08" }
      ]),
      L("店員", "恭喜你完成今日最困難的決定之一。")
    ], function () {
      giveItem("drinkDex");
      completeQuest("S08");
    });
    return;
  }
  say([L("店員", "歡迎再來！")]);
};

// 支線 09：學餐座位保衛戰
EVENTS.seatSeeker = function () {
  if (stage() < 3) {
    say([L("找座位的同學", "（學餐還沒開，他在練習怎麼搶位子。）")]);
    return;
  }
  if (isDone("S09")) {
    say([L("找座位的同學", "有位子坐真好。")]);
    return;
  }
  if (!flag("s09")) {
    setFlag("s09");
    unlockQuest("S09");
    say([L("找座位的同學", "這裡怎麼每個位置都有人？我只是想吃個飯。")]);
    return;
  }
  if (flag("seatFound")) {
    say([
      ask("我", "角落小桌有空位喔！", [
        { text: "邀請同學一起坐", add: { SOCIAL: 2 }, tag: "S09" },
        { text: "自己坐下吃飯", add: { FOOD: 1 }, tag: "S09" }
      ]),
      L("旁白", "恭喜找到座位，這可能是今天最重要的成就。")
    ], function () {
      giveBadge("cafeExplorer");
      completeQuest("S09");
    });
    return;
  }
  say([L("找座位的同學", "靠窗座位、中央長桌、角落小桌……拜託幫我看看哪裡有空位。")]);
};

function seatFull() {
  if (isActive("S09") && !flag("seatFound")) {
    say([L("旁白", "這裡已經有人坐了。")]);
  } else {
    say([L("旁白", "學餐的座位，飄著飯菜香。")]);
  }
}
EVENTS.seatWindow = seatFull;
EVENTS.seatCenter = seatFull;
EVENTS.seatCorner = function () {
  if (isActive("S09") && !flag("seatFound")) {
    setFlag("seatFound");
    say([L("旁白", "角落小桌是空的！回去告訴找座位的同學吧。")]);
  } else {
    say([L("旁白", "角落的小桌子，很適合一個人安靜吃飯。")]);
  }
};

// ----- 圖書館 -----
EVENTS.yian = function () {
  if (stage() < 4) {
    say([L("以安", "讀書不一定會變快樂，但至少會知道自己不會什麼。\n下午比較有空，到時候再來找我吧。")]);
    return;
  }
  if (!flag("libMain")) {
    say([
      ask("以安", "歡迎來到圖書館。需要找資料嗎？", [
        { text: "想找一本課程參考書", add: { STUDY: 2 }, then: [L("以安", "參考書在 B 區和 C 區，慢慢找。")] },
        { text: "想找個安靜位置休息", add: { SLEEP: 1 }, absent: true, then: [L("以安", "閱讀桌那邊很安靜。不過，別睡到閉館喔。")] },
        { text: "我只是來吹冷氣", then: [L("以安", "冷氣確實很努力，但請不要忘記它的本職是讓大家舒服地讀書。")] }
      ])
    ], function () {
      setFlag("libMain");
      setFlag("afternoon");
      updateHud();
    });
    return;
  }
  if (!isDone("S10")) {
    if (!flag("s10")) {
      setFlag("s10");
      unlockQuest("S10");
      say([L("以安", "可以幫我找一本書嗎？書名是《大學生時間管理入門》。")]);
    } else if (flag("bookFound")) {
      addScore("STUDY", 3, "S10");
      completeQuest("S10");
      say([L("以安", "找到了！希望我們都能學會管理時間。")]);
    } else {
      say([L("以安", "A 區文學、B 區資訊與科技、C 區生活與管理……你覺得會在哪一區？")]);
    }
    return;
  }
  // 常來圖書館會解鎖額外對話
  if (S.libVisits >= 3) {
    say([L("以安", "你今天來圖書館好幾次了耶。\n要不要考慮辦一張「常客卡」？……開玩笑的，我們沒有這種卡。")]);
  } else {
    say([L("以安", "讀書不一定會變快樂，但至少會知道自己不會什麼。")]);
  }
};

function shelf(area, name) {
  if (isActive("S10") && !flag("bookFound")) {
    if (area === "C") {
      setFlag("bookFound");
      say([L("旁白", "找到了！《大學生時間管理入門》就在 C 區。拿去給以安吧。")]);
    } else {
      say([L("旁白", `${area} 區是${name}，好像不是這裡。`)]);
    }
    return;
  }
  say([L("旁白", `${area} 區：${name}。書架排得整整齊齊。`)]);
}
EVENTS.shelfA = function () { shelf("A", "文學"); };
EVENTS.shelfB = function () { shelf("B", "資訊與科技"); };
EVENTS.shelfC = function () { shelf("C", "生活與管理"); };

EVENTS.libCounter = function () {
  say([L("旁白", "圖書館櫃台：「請保持安靜。」")]);
};
EVENTS.readDesk1 = function () {
  say([L("旁白", "有人在認真讀書，也有人在認真睡覺。")]);
};
EVENTS.readDesk2 = EVENTS.readDesk1;

// ----- 七館：電腦教室 -----
EVENTS.akai = function () {
  if (stage() < 4) {
    say([L("阿凱", "我只要再存一次檔就好。\n（他盯著螢幕，完全沒發現你）")]);
    return;
  }
  if (!flag("akaiMain")) {
    say([
      ask("阿凱", "你來得正好！我的報告檔案好像不見了。", [
        { text: "幫忙檢查檔案", add: { STUDY: 2, SOCIAL: 1 }, then: [L("阿凱", "找到了！原來被我拖進資源回收筒……")] },
        { text: "教他定期存檔", add: { STUDY: 1 }, then: [L("阿凱", "Ctrl + S……好，我記住了。")] },
        { text: "先問他有沒有備份", add: { EXPLORE: 1 }, then: [L("阿凱", "備份？那是什麼可以吃的嗎？")] }
      ])
    ], function () {
      setFlag("akaiMain");
      setFlag("afternoon");
      unlockQuest("S11");
      updateHud();
    });
    return;
  }
  if (!isDone("S11")) {
    say([
      ask("阿凱", "我的報告快完成了，但我忘記存檔，而且電腦好像怪怪的！", [
        { text: "先檢查檔案是否有自動備份", add: { STUDY: 2 }, tag: "S11" },
        { text: "幫忙整理報告內容", add: { STUDY: 1, SOCIAL: 1 }, tag: "S11" },
        { text: "提醒他以後要定期存檔", add: { SOCIAL: 1 }, tag: "S11" }
      ]),
      L("阿凱", "太好了！以後我一定會記得存檔。嗯……應該會啦。")
    ], function () {
      giveBadge("reportRescue");
      completeQuest("S11");
    });
    return;
  }
  say([L("阿凱", "我只要再存一次檔就好。")]);
};

// ----- 七館：全家 -----
EVENTS.clerk = function () {
  if (stage() < 4 || flag("storeMain")) {
    say([L("店員", "歡迎光臨！")]);
    return;
  }
  say([
    ask("店員", "歡迎光臨！今天有幾項優惠商品。", [
      { text: "買特價飲料", add: { FOOD: 1, SAVE: 1 } },
      { text: "比較價格後再買", add: { SAVE: 2 } },
      { text: "只逛不買", add: { EXPLORE: 1 } }
    ]),
    L("店員", "謝謝光臨～")
  ], function () {
    setFlag("storeMain");
    setFlag("afternoon");
    updateHud();
  });
};

EVENTS.shelf1 = function () {
  say([L("旁白", "貨架上擺滿了泡麵和零食。")]);
};
EVENTS.shelf2 = EVENTS.shelf1;
EVENTS.storeCounter = function () {
  say([L("旁白", "櫃台旁邊有微波爐和集點貼紙。")]);
};

// 彩蛋 05：販賣機最後一瓶飲料
function vendingAsk() {
  return ask("販賣機", "商品暫時無法取出。", [
    { text: "再按一次", next: function () { return [vendingAsk()]; } },
    { text: "找店員", add: { SOCIAL: 1 }, tag: "E05", then: [L("店員", "抱歉抱歉，我幫你拿出來！")] },
    { text: "放棄購買", add: { SAVE: 1 }, tag: "E05", then: [L("旁白", "你決定把錢留下來。")] }
  ]);
}

EVENTS.vending = function () {
  if (isDone("E05")) {
    say([L("販賣機", "【售完】")]);
    return;
  }
  unlockQuest("E05");
  say([
    L("旁白", "販賣機顯示：最後一瓶飲料。你按下了購買——"),
    vendingAsk()
  ], function () {
    giveBadge("patience");
    completeQuest("E05");
  });
};
