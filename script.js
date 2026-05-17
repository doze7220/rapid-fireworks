const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let stars = [];
let milkyWayDots = [];
let skyFlash = 0;

const spriteCache = new Map();

// モバイル端末向けバイブレーション（触覚フィードバック）関数
function triggerVibrate(pattern){
  if(navigator.vibrate){
    try {
      navigator.vibrate(pattern);
    } catch(e) {}
  }
}

function initSprites(){
  const allSymbols = ["*", "+", "･", "◆", "★", "⯍", "✦", "✺", "⬢", "✩", "✹", "✳", "✧", "✿", "❄", "✵", "❈", "❋", "✧", "✸", "✢", "⯄", "𐀏", "🟓", "※", "☻"];
  const allColors = [
    "#ffffff","#ff4d4d","#4da6ff","#ffe066","#66ff99","#ff66cc","#ff944d","#b366ff","#66ffff","#ffd700",
    "#adff2f","#ff1493","#00ffcc","#ff4500","#00bfff","#da70d6","#7fff00","#ff00ff","#33ffaa","#ffcc33"
  ];
  const size = 48;

  allSymbols.forEach(symbol => {
    allColors.forEach(color => {
      const sCanvas = document.createElement("canvas");
      sCanvas.width = size;
      sCanvas.height = size;
      const sCtx = sCanvas.getContext("2d");
      sCtx.fillStyle = color;
      sCtx.font = `bold ${size * 0.8}px serif`;
      sCtx.textAlign = "center";
      sCtx.textBaseline = "middle";
      sCtx.fillText(symbol, size/2, size/2);
      spriteCache.set(`${symbol}-${color}`, sCanvas);
    });
  });
}

function initNightSky(){
  stars = [];
  milkyWayDots = [];

  for(let i=0;i<PARAMS.nightSky.starCount;i++){
    stars.push({
      x:Math.random()*canvas.width,
      y:Math.random()*canvas.height*0.72,
      size:Math.random()*1.5+0.25,
      alpha:Math.random()*0.45+0.16,
      twinkle:Math.random()*Math.PI*2,
      speed:Math.random()*0.04+0.01,
      blinkPower:Math.random()*0.55+0.25
    });
  }

  for(let i=0;i<PARAMS.nightSky.milkyWayDotCount;i++){
    const t = Math.random()*2-1;
    const n = (Math.random()*2-1) * 0.22;
    milkyWayDots.push({
      t,n,
      size:Math.random()*1.6+0.18,
      alpha:Math.random()*0.18+0.025,
      twinkle:Math.random()*Math.PI*2,
      speed:Math.random()*0.02+0.004
    });
  }
}

function resize(){
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  initNightSky();
}
addEventListener("resize", resize);
resize();

const screens = {
  title: document.getElementById("title"),
  select: document.getElementById("select"),
  preparation: document.getElementById("preparation"),
  show: document.getElementById("show"),
  result: document.getElementById("result")
};

function showScreen(name){
  Object.values(screens).forEach(s => s.classList.remove("active"));
  screens[name].classList.add("active");
  
  // デバッグメニューの表示制御
  const mainRows = document.querySelectorAll(".db-row-main");
  const globalRow = document.querySelector(".db-row-global");
  if(name === "title"){
    mainRows.forEach(r => r.style.display = "flex");
    globalRow.style.display = "none";
  } else {
    mainRows.forEach(r => r.style.display = "none");
    globalRow.style.display = "flex";
  }
}

const levels = { color:1, spread:1, amount:1 };
const upgrades = { click:1, autoClick:0, time:1 };

let upgradePoints = 0;
let particles = [];
let rockets = [];
let launchQueue = [];
let launchTimer = 0;
let isPushingTime = false;
let countdownInterval = null;
let playTimerInterval = null;
let resultLoopInterval = null;
let resultReactionInterval = null;
let autoClickInterval = null;
let lastAudienceWords = [];
let frameCount = 0;

let isMainShowPlaying = false;
let mainShowEndStarted = false;
let mainShowCanEndAt = 0;

const startBtn = document.getElementById("startBtn");
const colorBtn = document.getElementById("colorBtn");
const spreadBtn = document.getElementById("spreadBtn");
const amountBtn = document.getElementById("amountBtn");
const againBtn = document.getElementById("againBtn");

const colorLv = document.getElementById("colorLv");
const spreadLv = document.getElementById("spreadLv");
const amountLv = document.getElementById("amountLv");

const countdownLabel = document.getElementById("countdownLabel");
const countdownText = document.getElementById("countdownText");
const timerLabel = document.getElementById("timerLabel");
const timerText = document.getElementById("timerText");
const levelButtons = document.getElementById("levelButtons");
const showMessage = document.getElementById("showMessage");
const curtain = document.getElementById("curtain");
const curtainText = document.getElementById("curtainText");

const upgradePointView = document.getElementById("upgradePointView");
const upgradeClickBtn = document.getElementById("upgradeClickBtn");
const upgradeAutoClickBtn = document.getElementById("upgradeAutoClickBtn");
const upgradeTimeBtn = document.getElementById("upgradeTimeBtn");
const craftDescription = document.getElementById("craftDescription");
const upgradeDescription = document.getElementById("upgradeDescription");

const gameSubtitle = document.getElementById("gameSubtitle");
const countdownTip = document.getElementById("countdownTip");
const craftingTip = document.getElementById("craftingTip");
const balanceTip = document.getElementById("balanceTip");

function initTexts(){
  document.title = "RAPID FIREWORKS";
  startBtn.textContent = TEXTS.buttons.start;
  againBtn.textContent = TEXTS.buttons.again;
  gameSubtitle.textContent = TEXTS.subtitle;
  countdownTip.textContent = TEXTS.annotations.countdownTip;
  craftingTip.textContent = TEXTS.annotations.craftingTip;
  balanceTip.textContent = TEXTS.annotations.balanceTip;
  document.getElementById("colorButtonLabel").textContent = TEXTS.buttons.color;
  document.getElementById("spreadButtonLabel").textContent = TEXTS.buttons.spread;
  document.getElementById("amountButtonLabel").textContent = TEXTS.buttons.amount;
  document.getElementById("resultColorLabel").textContent = TEXTS.labels.result.color;
  document.getElementById("resultSpreadLabel").textContent = TEXTS.labels.result.spread;
  document.getElementById("resultAmountLabel").textContent = TEXTS.labels.result.amount;
  document.getElementById("resultFireworkLabel").textContent = TEXTS.labels.result.firework;
  document.getElementById("resultAudienceLabel").textContent = TEXTS.labels.result.audience;
  document.getElementById("upgradePointLabel").textContent = TEXTS.labels.upgradePoints;
  curtainText.textContent = TEXTS.labels.showEnd;
}

function randomColor(){
  const colors = ["#fff","#ff4d4d","#4da6ff","#ffe066","#66ff99","#ff66cc","#ff944d","#b366ff","#66ffff","#ffd700"];
  return colors[Math.floor(Math.random() * colors.length)];
}

function spawnMiniFirework(x, y, big){
  const count = big ? 10 : 5;
  const scale = big ? 1.8 : 1;
  const chars = ["*","+","･","✦","★"];

  for(let i=0;i<count;i++){
    const angle = Math.random() * Math.PI * 2;
    const dist = (22 + Math.random() * 22) * scale;
    const p = document.createElement("span");
    p.className = "mini-particle";
    p.textContent = chars[Math.floor(Math.random() * chars.length)];
    p.style.left = x + "px";
    p.style.top = y + "px";
    p.style.color = randomColor();
    p.style.fontSize = (big ? 18 : 13) + Math.random() * 8 + "px";
    p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    p.style.setProperty("--dy", Math.sin(angle) * dist + "px");
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 650);
  }
}

function playButtonEffect(button, big){
  if(!button || button.disabled) return;

  const rect = button.getBoundingClientRect();
  spawnMiniFirework(rect.left + rect.width / 2, rect.top + rect.height / 2, big);

  button.classList.remove("pop");
  button.classList.add("pressing");

  setTimeout(() => {
    button.classList.remove("pressing");
    button.classList.add("pop");
    setTimeout(() => button.classList.remove("pop"), 240);
  }, 70);
}

document.addEventListener("pointerdown", e => {
  const button = e.target.closest("button");
  if(!button || button.disabled) return;
  playButtonEffect(button, button.classList.contains("big-effect-btn"));
});

function resetLevels(){
  levels.color = 1;
  levels.spread = 1;
  levels.amount = 1;
  updateLevelView();
}

function updateLevelView(){
  colorLv.textContent = levels.color;
  spreadLv.textContent = levels.spread;
  amountLv.textContent = levels.amount;
}

function levelUp(key){
  if(!isPushingTime) return;
  levels[key] = Math.min(PARAMS.maxLevel, levels[key] + upgrades.click);
  updateLevelView();
  triggerVibrate(8);
}

function autoLevelUp(key, button){
  if(!isPushingTime) return;
  levels[key] = Math.min(PARAMS.maxLevel, levels[key] + upgrades.autoClick);
  updateLevelView();
  playButtonEffect(button, false);
  triggerVibrate(8);
}

function restartGame(){
  resetLevels();
  clearResultLoop();
  clearInterval(resultReactionInterval);
  document.querySelectorAll(".result-reaction, .reaction").forEach(el => el.remove());
  clearAutoClick();
  particles = [];
  rockets = [];
  launchQueue = [];
  isMainShowPlaying = false;
  mainShowEndStarted = false;
  showScreen("select");
  startCountdown();
}

startBtn.addEventListener("click", restartGame);

document.querySelectorAll(".db-start-lv").forEach(btn => {
  btn.addEventListener("click", () => {
    const lv = parseInt(btn.getAttribute("data-lv"));
    levels.amount = lv;
    levels.spread = lv;
    levels.color = lv;
    updateLevelView();
    startMainShow();
  });
});

document.getElementById("dbSceneResult").addEventListener("click", () => {
  levels.amount = 1000;
  levels.spread = 1000;
  levels.color = 1000;
  upgradePoints += 10000;
  renderResult();
  showScreen("result");
  startResultBackgroundLoop();
});

function gotoTitle(){
  clearResultLoop();
  clearInterval(resultReactionInterval);
  clearInterval(playTimerInterval);
  clearInterval(countdownInterval);
  clearAutoClick();
  document.querySelectorAll(".result-reaction, .reaction").forEach(el => el.remove());
  particles = [];
  rockets = [];
  launchQueue = [];
  turnQueue = [];
  isMainShowPlaying = false;
  mainShowEndStarted = false;
  showScreen("title");
}

document.getElementById("dbGotoTitle").addEventListener("click", gotoTitle);

document.querySelectorAll(".db-fire").forEach(btn => {
  btn.addEventListener("click", () => {
    const type = btn.getAttribute("data-type");
    levels.color = 500;
    levels.spread = 500;
    levels.amount = 500;
    fireRocket({
      finale: type === "finale",
      type: type === "finale" ? "normal" : type,
      silent: false,
      style: createFireworkStyle(type === "finale")
    });
  });
});

colorBtn.addEventListener("click", () => levelUp("color"));
spreadBtn.addEventListener("click", () => levelUp("spread"));
amountBtn.addEventListener("click", () => levelUp("amount"));

setupHoldAutoClick(colorBtn, "color");
setupHoldAutoClick(spreadBtn, "spread");
setupHoldAutoClick(amountBtn, "amount");

againBtn.addEventListener("click", restartGame);

upgradeClickBtn.addEventListener("click", () => buyUpgrade("click"));
upgradeAutoClickBtn.addEventListener("click", () => buyUpgrade("autoClick"));
upgradeTimeBtn.addEventListener("click", () => buyUpgrade("time"));

function setupHoldAutoClick(button, key){
  button.addEventListener("mousedown", () => startAutoClick(key, button));
  button.addEventListener("touchstart", (e) => {
    e.preventDefault();
    startAutoClick(key, button);
  }, {passive:false});
  button.addEventListener("mouseup", clearAutoClick);
  button.addEventListener("mouseleave", clearAutoClick);
  button.addEventListener("touchend", clearAutoClick);
  button.addEventListener("touchcancel", clearAutoClick);
}

function setupDescription(button, text, areaId){
  const area = document.getElementById(areaId);
  button.addEventListener("mouseenter", () => {
    area.textContent = text;
  });
  button.addEventListener("mouseleave", () => {
    area.textContent = "";
  });
}

setupDescription(amountBtn, TEXTS.descriptions.crafting.amount, "craftDescription");
setupDescription(spreadBtn, TEXTS.descriptions.crafting.spread, "craftDescription");
setupDescription(colorBtn, TEXTS.descriptions.crafting.color, "craftDescription");

setupDescription(upgradeClickBtn, TEXTS.descriptions.upgrades.click, "upgradeDescription");
setupDescription(upgradeAutoClickBtn, TEXTS.descriptions.upgrades.autoClick, "upgradeDescription");
setupDescription(upgradeTimeBtn, TEXTS.descriptions.upgrades.time, "upgradeDescription");

function startAutoClick(key, button){
  clearAutoClick();
  if(!isPushingTime || upgrades.autoClick === 0) return;
  autoClickInterval = setInterval(() => {
    autoLevelUp(key, button);
  }, getAutoClickInterval());
}

function clearAutoClick(){
  clearInterval(autoClickInterval);
  autoClickInterval = null;
}

function getAutoClickInterval(){
  if(upgrades.autoClick === 0) return 1000;
  // Lv1 = 174ms, Lv10 = 174 - (9 * 14) = 48ms
  return Math.max(PARAMS.autoClickMinInterval, 174 - (upgrades.autoClick - 1) * PARAMS.autoClickIntervalDecrease);
}

function getCraftTime(){
  return PARAMS.craftBaseTime + (upgrades.time - 1) * PARAMS.craftTimePerUpgrade;
}

function getUpgradeCost(type){
  return Math.ceil(Math.max(1, upgrades[type]) * PARAMS.upgradeCosts[type]);
}

function buyUpgrade(type){
  if(type === "autoClick" && upgrades.autoClick >= PARAMS.autoClickMaxLevel) return;
  const cost = getUpgradeCost(type);
  if(upgradePoints < cost) return;
  upgradePoints -= cost;
  upgrades[type]++;
  renderUpgradeButtons();
}

function renderUpgradeButtons(){
  upgradePointView.textContent = upgradePoints;
  const clickCost = getUpgradeCost("click");
  const autoCost = getUpgradeCost("autoClick");
  const timeCost = getUpgradeCost("time");

  const isAutoMax = upgrades.autoClick >= PARAMS.autoClickMaxLevel;

  upgradeClickBtn.innerHTML =
    TEXTS.labels.upgrades.click + "<br>" +
    '<span class="upgrade-small">' + TEXTS.labels.level + upgrades.click + "</span><br>" +
    '<span class="upgrade-small">' + TEXTS.labels.cost + clickCost + "</span>";
    
  upgradeAutoClickBtn.innerHTML =
    TEXTS.labels.upgrades.autoClick + "<br>" +
    '<span class="upgrade-small">' + (isAutoMax ? "Lv.MAX" : TEXTS.labels.level + upgrades.autoClick) + "</span><br>" +
    '<span class="upgrade-small">' + TEXTS.labels.cost + (isAutoMax ? "---" : autoCost) + "</span>";
    
  upgradeTimeBtn.innerHTML =
    TEXTS.labels.upgrades.time + "<br>" +
    '<span class="upgrade-small">' + TEXTS.labels.level + upgrades.time + "</span><br>" +
    '<span class="upgrade-small">' + TEXTS.labels.cost + timeCost + "</span>";

  upgradeClickBtn.disabled = upgradePoints < clickCost;
  upgradeAutoClickBtn.disabled = isAutoMax || upgradePoints < autoCost;
  upgradeTimeBtn.disabled = upgradePoints < timeCost;
}

function startCountdown(){
  clearInterval(countdownInterval);
  clearInterval(playTimerInterval);
  isPushingTime = false;
  levelButtons.style.display = "none";
  timerLabel.textContent = "";
  timerText.textContent = "";
  countdownLabel.textContent = TEXTS.labels.countdown;
  countdownTip.style.display = "block";
  craftingTip.style.display = "none";
  balanceTip.style.display = "none";

  let count = 3;
  countdownText.textContent = count;

  countdownInterval = setInterval(() => {
    count--;
    if(count > 0) countdownText.textContent = count;
    else if(count === 0) countdownText.textContent = "START!";
    else{
      clearInterval(countdownInterval);
      countdownLabel.textContent = "";
      countdownText.textContent = "";
      countdownTip.style.display = "none";
      startPushingTime();
    }
  }, 1000);
}

function startPushingTime(){
  isPushingTime = true;
  levelButtons.style.display = "flex";
  craftingTip.style.display = "block";
  balanceTip.style.display = "block";

  let timeLeft = getCraftTime();
  timerLabel.textContent = TEXTS.labels.crafting;
  timerText.textContent = timeLeft + " 秒";

  playTimerInterval = setInterval(() => {
    timeLeft--;
    timerText.textContent = timeLeft + " 秒";
    if(timeLeft <= 0){
      clearInterval(playTimerInterval);
      endPushingTime();
    }
  }, 1000);
}

function showCenterMessage(text){
  showMessage.textContent = text;
  showMessage.classList.remove("active");
  void showMessage.offsetWidth;
  showMessage.classList.add("active");
  setTimeout(() => showMessage.classList.remove("active"), 1600);
}

function showEndCurtain(callback){
  curtain.classList.remove("active");
  void curtain.offsetWidth;
  curtain.classList.add("active");
  setTimeout(() => {
    curtain.classList.remove("active");
    if(callback) callback();
  }, PARAMS.curtainDuration);
}

function startMainShow(){
  showScreen("show");
  showCenterMessage(TEXTS.labels.launchStart);
  setTimeout(() => {
    startFireworkShow(false);
    isMainShowPlaying = true;
    mainShowEndStarted = false;
    mainShowCanEndAt = performance.now() + PARAMS.showEndMinWait;
  }, 1500);
}

function endPushingTime(){
  isPushingTime = false;
  clearAutoClick();
  levelButtons.style.display = "none";
  craftingTip.style.display = "none";
  balanceTip.style.display = "none";
  timerLabel.textContent = "";
  timerText.textContent = "";

  if(PARAMS.showPrepEffect === 0){
    // 演出をスキップして即座にショーを開始
    startMainShow();
  } else {
    showCenterMessage(TEXTS.labels.preparing);
    setTimeout(() => {
      startPreparationSequence();
    }, 1800);
  }
}

function startPreparationSequence(){
  if(PARAMS.showPrepEffect === 0){
    startMainShow();
    return;
  }

  showScreen("preparation");
  const items = [
    { id: "Amount", val: levels.amount, label: TEXTS.labels.result.amount },
    { id: "Spread", val: levels.spread, label: TEXTS.labels.result.spread },
    { id: "Color", val: levels.color, label: TEXTS.labels.result.color }
  ];

  items.forEach(item => {
    const el = document.getElementById("prepItem" + item.id);
    el.classList.remove("active");
    document.getElementById("prepVal" + item.id).textContent = "1";
    document.getElementById("prepLabel" + item.id).textContent = item.label;
  });

  let finishedCount = 0;

  items.forEach((item, i) => {
    setTimeout(() => {
      const el = document.getElementById("prepItem" + item.id);
      const valEl = document.getElementById("prepVal" + item.id);
      el.classList.add("active");
      
      // カウントアップ演出
      let cur = 1;
      const target = item.val;
      const rank = getRank(target);
      valEl.parentElement.className = "prep-lv " + rankClass(rank);
      
      const duration = 800; // 0.8秒でカウントアップ
      const startTime = performance.now();
      
      let lastRank = getRank(1);
      function update(now){
        const progress = Math.min(1, (now - startTime) / duration);
        const currentVal = Math.floor(1 + (target - 1) * progress);
        valEl.textContent = currentVal;
        
        const currentRank = getRank(currentVal);
        if(currentRank !== lastRank){
          // ランクが変わった瞬間にミニ花火でお祝い
          const rect = valEl.getBoundingClientRect();
          spawnMiniFirework(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
          lastRank = currentRank;
        }
        valEl.parentElement.className = "prep-lv " + rankClass(currentRank);
        
        if(progress < 1){
          requestAnimationFrame(update);
        } else {
          finishedCount++;
          if(finishedCount === 3){
            setTimeout(() => {
              // 遷移時は「演目終了」の文字を出さない
              curtainText.textContent = "";
              showEndCurtain(() => {
                // 終了後は元の「演目終了」に戻しておく
                curtainText.textContent = TEXTS.labels.showEnd;
                items.forEach(it => document.getElementById("prepItem" + it.id).classList.remove("active"));
              });
              
              setTimeout(() => {
                startMainShow();
              }, 1000);
            }, 1200);
          }
        }
      }
      requestAnimationFrame(update);
    }, i * 1000 + 400);
  });
}

function checkMainShowEnd(){
  if(!isMainShowPlaying || mainShowEndStarted || !screens.show.classList.contains("active")) return;
  if(performance.now() < mainShowCanEndAt) return;

  const allFireworksFinished =
    launchQueue.length === 0 &&
    rockets.length === 0 &&
    particles.length < PARAMS.finishParticleThreshold;

  if(!allFireworksFinished) return;

  mainShowEndStarted = true;
  isMainShowPlaying = false;
  showEndCurtain(() => {
    renderResult();
    showScreen("result");
    startResultBackgroundLoop();
  });
}

function getRank(score){
  const th = PARAMS.rankThresholds;
  if(score >= th.S) return "S";
  if(score >= th.A) return "A";
  if(score >= th.B) return "B";
  if(score >= th.C) return "C";
  if(score >= th.D) return "D";
  return "E";
}

function rankClass(rank){
  return "rank-" + rank.toLowerCase();
}

function setRankText(id, rank){
  const el = document.getElementById(id);
  el.innerHTML = '<span class="rank-letter">' + rank + '</span>' + TEXTS.labels.rankSuffix;
  el.className = "result-rank " + rankClass(rank);
}

function getRankComment(rank){
  const list = TEXTS.rankComments[rank] || TEXTS.rankComments.E;
  return list[Math.floor(Math.random() * list.length)];
}

function calcResult(){
  const colorScore = levels.color;
  const spreadScore = levels.spread;
  const amountScore = levels.amount;
  const avg = (colorScore + spreadScore + amountScore) / 3;
  const diff = Math.abs(colorScore - avg) + Math.abs(spreadScore - avg) + Math.abs(amountScore - avg);
  const balanceRate = Math.max(0, 1 - diff / Math.max(1, avg * 2.2));
  const balanceBonus = Math.floor(avg * balanceRate * PARAMS.balanceBonusRate);
  const fireworkScore = Math.floor(avg + balanceBonus);
  const randomBonus = Math.floor(Math.random() * PARAMS.audienceRandomRange) + PARAMS.audienceRandomOffset;
  const audienceScore = Math.max(0, Math.floor(fireworkScore * 0.75 + randomBonus));
  const w = PARAMS.resultWeights;
  const totalScore = Math.floor(colorScore*w.color + spreadScore*w.spread + amountScore*w.amount + fireworkScore*w.firework + audienceScore*w.audience);
  return {
    colorScore, spreadScore, amountScore, fireworkScore, audienceScore, totalScore,
    colorRank:getRank(colorScore), spreadRank:getRank(spreadScore), amountRank:getRank(amountScore),
    fireworkRank:getRank(fireworkScore), audienceRank:getRank(audienceScore), finalRank:getRank(totalScore)
  };
}

function renderResult(){
  const r = calcResult();
  upgradePoints += r.totalScore;
  document.getElementById("resultColorScore").textContent = r.colorScore;
  document.getElementById("resultSpreadScore").textContent = r.spreadScore;
  document.getElementById("resultAmountScore").textContent = r.amountScore;
  document.getElementById("resultFireworkScore").textContent = r.fireworkScore;
  document.getElementById("resultAudienceScore").textContent = r.audienceScore;
  setRankText("resultColorRank", r.colorRank);
  setRankText("resultSpreadRank", r.spreadRank);
  setRankText("resultAmountRank", r.amountRank);
  setRankText("resultFireworkRank", r.fireworkRank);
  setRankText("resultAudienceRank", r.audienceRank);
  document.getElementById("resultTotalScore").textContent = TEXTS.labels.totalScore + "　" + r.totalScore;
  const finalRank = document.getElementById("resultFinalRank");
  finalRank.textContent = r.finalRank;
  finalRank.className = "final-rank " + rankClass(r.finalRank);
  document.getElementById("rankComment").textContent = getRankComment(r.finalRank);
  lastAudienceWords = makeAudienceWords(r);
  startResultReactionLoop();
  renderUpgradeButtons();
}

function makeAudienceWords(r){
  if(r.finalRank === "S") return TEXTS.audience.scroll.S;
  if(r.finalRank === "A") return TEXTS.audience.scroll.A;
  if(r.finalRank === "B") return TEXTS.audience.scroll.B;
  if(r.finalRank === "C") return TEXTS.audience.scroll.C;
  return TEXTS.audience.scroll.E;
}

function startResultReactionLoop(){
  clearInterval(resultReactionInterval);
  resultReactionInterval = setInterval(() => {
    if(!screens.result.classList.contains("active")){
      clearInterval(resultReactionInterval);
      return;
    }
    spawnResultReaction();
  }, 1800);
}

function spawnResultReaction(){
  if(!lastAudienceWords.length) return;
  const text = lastAudienceWords[Math.floor(Math.random() * lastAudienceWords.length)];
  const div = document.createElement("div");
  div.className = "result-reaction";
  div.textContent = text;
  
  const side = Math.random() < 0.5 ? "left" : "right";
  let leftVal;
  if(side === "left") leftVal = 5 + Math.random() * 20;
  else leftVal = 75 + Math.random() * 20;
  
  div.style.left = leftVal + "%";
  div.style.top = (10 + Math.random() * 75) + "%";
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 6000);
}

function startResultBackgroundLoop(){
  clearResultLoop();
  particles = [];
  rockets = [];
  launchQueue = [];
  startFireworkShow(true);
  resultLoopInterval = setInterval(() => {
    if(screens.result.classList.contains("active")) startFireworkShow(true);
  }, 7200);
}

function clearResultLoop(){
  clearInterval(resultLoopInterval);
  resultLoopInterval = null;
}

function getColorThemes(){
  const lv = levels.color;
  const pool = [
    "#ffffff", // 0: White
    "#ff4d4d", // 1: Red
    "#4da6ff", // 2: Blue
    "#ffe066", // 3: Yellow
    "#66ff99", // 4: Green
    "#ff66cc", // 5: Pink
    "#ff944d", // 6: Orange
    "#b366ff", // 7: Purple
    "#66ffff", // 8: Cyan
    "#ffd700", // 9: Gold
    "#adff2f", // 10: Lime
    "#ff1493", // 11: Deep Pink
    "#00ffcc", // 12: Spring Green
    "#ff4500", // 13: Orange Red
    "#00bfff", // 14: Deep Sky Blue
    "#da70d6", // 15: Orchid
    "#7fff00", // 16: Chartreuse
    "#ff00ff", // 17: Magenta
    "#33ffaa", // 18: Aquamarine
    "#ffcc33"  // 19: Amber
  ];

  // 花火1発あたりの色数（最大3色に制限）
  let colorCount = 2;
  if(lv < 50) colorCount = 2;
  else colorCount = 3;
  colorCount = Math.min(3, Math.max(1, colorCount));

  // 使用可能な色のプールの範囲
  let poolLimit = Math.min(20, 3 + Math.floor(lv / 8));
  if(lv >= 100) poolLimit = 20;

  const themes = [];
  for(let i=0; i<10; i++){
    // 10%の確率で純白（White-only）のテーマを追加
    if(i === 0){
      themes.push(["#ffffff"]);
      continue;
    }

    const theme = [];
    let available = pool.slice(0, poolLimit);
    
    // 40%の確率で必ず「白」をテーマに含める
    if(i < 5){
      theme.push("#ffffff");
      available = available.filter(c => c !== "#ffffff");
    }

    const count = Math.min(available.length, colorCount - theme.length);
    for(let j=0; j<count; j++){
      const idx = Math.floor(Math.random() * available.length);
      theme.push(available.splice(idx, 1)[0]);
    }
    themes.push(theme);
  }
  return themes;
}

function createFireworkStyle(finale){
  const themes = getColorThemes();
  const colors = themes[Math.floor(Math.random() * themes.length)].slice();
  
  // 指定された全26種類の記号プール（下に行くほどレベルが高い）
  const allSymbols = [
    "*", "+", "･", "◆", "★", "⯍", "✦", "✺", "⬢", "✩", 
    "✹", "✳", "✧", "✿", "❄", "✵", "❈", "❋", "✧", "✸", 
    "✢", "⯄", "𐀏", "🟓", "☻", "❤"
  ];
  
  // 拡散レベルに応じて使用可能な記号の範囲を広げる（最大26種）
  let availableRange = Math.min(26, 6 + Math.floor(levels.spread / 12));
  if(levels.spread >= 250) availableRange = 26;
  
  const pool = allSymbols.slice(0, availableRange);
  const symbols = [];
  // 1つの花火で最大4種類のパーティクルを使用
  for(let i=0; i<4; i++){
    if(pool.length === 0) break;
    const idx = Math.floor(Math.random() * pool.length);
    symbols.push(pool.splice(idx, 1)[0]);
  }
  
  if(finale){ colors.push("#ffd700"); symbols[0] = "★"; }
  return { colors, symbols };
}

function chooseStyleColor(style){
  if(style.colors.length === 1) return style.colors[0];
  const lv = levels.color;
  if(Math.random() < 0.15) return "#ffffff";
  return style.colors[Math.floor(Math.random() * style.colors.length)];
}

let finaleWaiting = false;

function getSpreadPower(){
  const lv = levels.spread;
  const base = Math.min(canvas.width, canvas.height);
  if(lv < 10) return base / 50;
  if(lv < 50) return base / 30;
  if(lv < 100) return base / 10;
  return base / 5 + Math.min(180, (lv - 100) * 0.18);
}

function getFireworkCount(){
  const lv = levels.amount;
  if(lv < 10) return 1;
  if(lv < 50) return 3;
  if(lv < 100) return 10;
  return 20 + Math.floor((lv - 100) / 80);
}

let turnQueue = [];
let lastTurnExplosionFrame = 0;
let lastTurnExplosionLife = 0;

function startFireworkShow(isResultLoop){
  rockets = [];
  launchQueue = [];
  turnQueue = [];
  finaleWaiting = false;
  const count = isResultLoop ? Math.min(PARAMS.fireworks.maxResultLoopCount, getFireworkCount()) : Math.min(PARAMS.fireworks.maxMainCount, getFireworkCount());
  const turns = Math.min(PARAMS.fireworks.maxTurns, Math.max(1, Math.ceil(count / 4)));
  let remaining = count;
  for(let t=0; t<turns; t++){
    const perTurn = Math.ceil(remaining / (turns - t));
    remaining -= perTurn;
    const turnRockets = [];
    let clusterInTurn = false;
    for(let i=0; i<perTurn; i++){
      const type = chooseFireworkType(clusterInTurn);
      if(type.startsWith("cluster")) clusterInTurn = true;
      turnRockets.push({
        time: 400 + i * 260 + Math.random() * 260,
        finale: false,
        type: type,
        silent: isResultLoop,
        style: createFireworkStyle(false)
      });
    }
    turnQueue.push(turnRockets);
  }
  if(levels.amount >= 100 && !isResultLoop) finaleWaiting = true;
  
  // 最初のターンを開始
  if(turnQueue.length > 0){
    launchQueue = turnQueue.shift();
    launchTimer = 0;
  }
}

function checkFinaleTrigger(){
  if(!finaleWaiting || launchQueue.length > 0 || rockets.length > 0) return;
  if(particles.length < 50){
    finaleWaiting = false;
    fireRocket({
      finale: true,
      type: "normal",
      silent: false,
      style: createFireworkStyle(true)
    });
    showFinaleAnticipation();
  }
}

function showFinaleAnticipation(){
  const words = TEXTS.audience.anticipation;
  const count = 3 + Math.floor(Math.random() * 2);
  for(let i=0; i<count; i++){
    setTimeout(() => {
      const div = document.createElement("div");
      div.className = "reaction";
      div.textContent = words[Math.floor(Math.random() * words.length)];
      div.style.left = (20 + Math.random() * 60) + "%";
      div.style.bottom = (25 + Math.random() * 50) + "px";
      div.style.fontSize = (20 + Math.random() * 10) + "px";
      document.body.appendChild(div);
      setTimeout(() => div.remove(), 2500);
    }, i * 350 + Math.random() * 200);
  }
}

function chooseFireworkType(alreadyHasCluster = false){
  const lv = levels.amount;
  const ul = PARAMS.fireworks.unlockLevels;
  const cParams = PARAMS.fireworks.cluster;
  const candidates = ["normal"];
  
  if(lv >= ul.ring) candidates.push("ring");
  if(!alreadyHasCluster && lv >= ul.clusterRing) candidates.push("clusterRing");
  if(lv >= ul.willow) candidates.push("willow");
  if(!alreadyHasCluster && lv >= ul.cluster) candidates.push("cluster");
  if(lv >= ul.ring2) candidates.push("ring2");
  if(!alreadyHasCluster && lv >= ul.clusterRing2) candidates.push("clusterRing2");
  if(lv >= ul.willowLine) candidates.push("willowLine");
  if(lv >= ul.strobe) candidates.push("strobe");
  if(!alreadyHasCluster && lv >= ul.clusterStrobe) candidates.push("clusterStrobe");
  if(lv >= ul.ring3) candidates.push("ring3");
  if(!alreadyHasCluster && lv >= ul.clusterRing3) candidates.push("clusterRing3");
  if(lv >= ul.heart) candidates.push("heart");
  if(!alreadyHasCluster && lv >= ul.clusterHeart) candidates.push("clusterHeart");
  
  const weighted = [];
  candidates.forEach(t => {
    const weight = t.startsWith("cluster") ? cParams.weightCluster : cParams.weightNonCluster;
    for(let i=0; i<weight; i++) weighted.push(t);
  });
  
  return weighted[Math.floor(Math.random() * weighted.length)];
}

function fireRocket(data){
  const x = data.finale ? canvas.width / 2 : canvas.width * (0.18 + Math.random() * 0.64);
  const targetY = data.finale ? canvas.height * 0.28 : canvas.height * (0.18 + Math.random() * 0.32);
  rockets.push({
    x,y: canvas.height + 24,
    vx: data.finale ? 0 : (Math.random() - 0.5) * 0.65,
    vy: -6.2 - Math.random() * 1.3,
    targetY,
    finale: data.finale,
    type: data.type,
    silent:data.silent,
    style:data.style,
    trail:[]
  });
}

function explode(x, y, finale, type, silent, style, lifeOverride, sizeScale = 1.0){
  const spread = getSpreadPower() * (finale ? 1.85 : 1) * sizeScale;
  const totalCount = Math.max(4, Math.min(PARAMS.fireworks.particleCap, (PARAMS.fireworks.baseParticles + levels.spread * PARAMS.fireworks.spreadParticleFactor + (finale ? PARAMS.fireworks.finaleExtraParticles : 0)) * sizeScale));
  skyFlash = Math.min(0.38, skyFlash + (finale ? PARAMS.fireworks.skyFlashFinale : PARAMS.fireworks.skyFlashNormal));
  if(!silent) {
    showAudienceReaction(finale);
    triggerVibrate(finale ? [60, 40, 60] : 25);
  }

  let explosionLife = 120;

  if(finale){
    const layers = 3;
    const particlesPerLayer = Math.floor(totalCount / layers);
    for(let l=0; l<layers; l++){
      const layerSymbol = style.symbols[l % style.symbols.length];
      const layerSpeedBase = (spread / 34) * (1.0 - l * 0.25);
      const spokes = Math.max(6, Math.floor(particlesPerLayer / 1.5));
      const particlesPerSpoke = Math.ceil(particlesPerLayer / spokes);
      const angleOffset = Math.random() * Math.PI * 2;
      for(let s=0; s<spokes; s++){
        const angle = angleOffset + (s / spokes) * Math.PI * 2;
        const currentSpokeParticles = (s === spokes - 1) ? (particlesPerLayer - (particlesPerSpoke * s)) : particlesPerSpoke;
        for(let p=0; p<Math.max(1, currentSpokeParticles); p++){
          const speed = layerSpeedBase * (0.85 + Math.random() * 0.3) + 0.35;
          particles.push({
            x,y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            life: 180, maxLife: 180, text: layerSymbol, color: chooseStyleColor(style),
            size: Math.min(34, 18 + levels.spread / 20),
            gravity: PARAMS.fireworks.gravityBase + Math.random() * PARAMS.fireworks.gravityRandom, drag: 0.988, glow: 18,
            isWillow: true, history: []
          });
        }
      }
      explosionLife = 180;
    }

    for(let i=0; i<40; i++){
      const speed = Math.random() * 0.15;
      const angle = Math.random() * Math.PI * 2;
      particles.push({
        x,y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
        life: 280, maxLife: 280, text: "✦", color: "white", size: 18,
        gravity: 0.003, drag: 0.999, glow: 35
      });
    }
    for(let i=0; i<30; i++){
      const angle = (i / 30) * Math.PI * 2;
      const speed = 1.0;
      particles.push({
        x,y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
        life: 220, maxLife: 220, text: "✺", color: "#ffd700", size: 12,
        gravity: 0.018, drag: 0.992, glow: 15,
        isWillow: true, history: [], trailSizeScale: 1.0
      });
    }
    for(let i=0; i<20; i++){
      const angle = (i / 20) * Math.PI * 2 + 0.2;
      const speed = 2.2;
      particles.push({
        x,y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
        life: 190, maxLife: 190, text: "✧", color: "#66ffff", size: 14,
        gravity: 0.025, drag: 0.985, glow: 20,
        isWillow: true, history: [], trailSizeScale: 1.0
      });
    }
    for(let i=0; i<25; i++){
      const speed = Math.random() * 4 + 1;
      const angle = Math.random() * Math.PI * 2;
      particles.push({
        x,y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
        life: 100+Math.random()*60, maxLife: 160, text: "✱", color: "white", size: 8,
        gravity: 0.04, drag: 0.97, glow: 25
      });
    }
    explode(x, y, false, "strobe", silent, createFireworkStyle(false), 180);
  } else {
    for(let i=0; i<totalCount; i++){
      let vx, vy, life, drag, gravity, strobe;
      let isWillow = false, isWillowLine = false, isClusterParent = false, history = null;
      let childType = "normal";
      let pSize = Math.min(34, 9 + levels.spread / 22) * sizeScale;
      const color = chooseStyleColor(style);
      const symbol = style.symbols[i % style.symbols.length];
      const baseSpeed = spread / 34;
      
      let currentTotalCount = totalCount;
      if(type.startsWith("cluster")){
        currentTotalCount = Math.floor(PARAMS.fireworks.cluster.count + levels.spread / 160);
        if(i >= currentTotalCount) break;
      }

      if(type.startsWith("cluster")){
        const c = PARAMS.fireworks.cluster;
        const angle = Math.PI + Math.random() * Math.PI;
        const s = Math.random() * baseSpeed * c.parentSpeedRandom + (baseSpeed * c.parentSpeedBase);
        vx = Math.cos(angle) * s; vy = Math.sin(angle) * s;
        life = 100 + Math.random() * 40; drag = 0.985; gravity = PARAMS.fireworks.gravityBase;
        isClusterParent = true;
        
        if(type === "clusterRing") childType = "ring";
        else if(type === "clusterRing2") childType = "ring2";
        else if(type === "clusterRing3") childType = "ring3";
        else if(type === "clusterStrobe") childType = "strobe";
        else if(type === "clusterHeart") childType = "heart";
      } else if(type === "heart"){
        const t = (i / totalCount) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
        const s = baseSpeed * 0.09;
        vx = hx * s; vy = hy * s;
        life = 140; drag = 0.985; gravity = (PARAMS.fireworks.gravityBase * 0.85) + Math.random() * PARAMS.fireworks.gravityRandom;
        isWillow = true; history = [];
      } else if(type === "ring" || type === "ring2" || type === "ring3"){
        const ringTotal = type === "ring3" ? 3 : (type === "ring2" ? 2 : 1);
        const weights = PARAMS.fireworks.ringLayerWeights; 
        let sumW = 0;
        for(let r=0; r<ringTotal; r++) sumW += weights[r];

        let ringIdx = 0;
        let cumW = 0;
        let prevCumW = 0;
        for(let r=0; r<ringTotal; r++){
          const threshold = ((cumW + weights[r]) / sumW) * totalCount;
          if(i < threshold){
            ringIdx = r;
            prevCumW = cumW;
            break;
          }
          cumW += weights[r];
        }
        
        const countThisRing = (weights[ringIdx] / sumW) * totalCount;
        const indexInRing = i - (prevCumW / sumW) * totalCount;
        const baseAngle = (indexInRing / countThisRing) * Math.PI * 2;
        
        const wobble = PARAMS.fireworks.wobbleFactor;
        const angle = baseAngle + (Math.random() - 0.5) * wobble;
        
        let speedFactor = 1.1;
        if(ringIdx === 1){
          speedFactor = 0.62;
          pSize *= 1.45;
        } else if(ringIdx === 2){
          speedFactor = 0.32;
          pSize *= 2.1;
        }
        
        const s = baseSpeed * speedFactor * (1 + (Math.random() - 0.5) * wobble);
        vx = Math.cos(angle) * s; vy = Math.sin(angle) * s;
        life = 130 + ringIdx * 15; drag = 0.99;
        gravity = PARAMS.fireworks.gravityBase + Math.random() * PARAMS.fireworks.gravityRandom;
        isWillow = true; history = [];
      } else if(type === "willow"){
        const angle = Math.random() * Math.PI * 2;
        const s = Math.random() * baseSpeed * 0.8 + 0.45;
        vx = Math.cos(angle) * s; vy = Math.sin(angle) * s;
        life = 180; drag = 0.993; gravity = (PARAMS.fireworks.gravityBase * 1.7) + Math.random() * PARAMS.fireworks.gravityRandom;
        isWillow = true; history = [];
      } else if(type === "willowLine"){
        const angle = Math.random() * Math.PI * 2;
        const s = Math.random() * baseSpeed * 0.8 + 0.45;
        vx = Math.cos(angle) * s; vy = Math.sin(angle) * s;
        life = 180; drag = 0.993; gravity = (PARAMS.fireworks.gravityBase * 1.7) + Math.random() * PARAMS.fireworks.gravityRandom;
        isWillowLine = true; history = [];
      } else if(type === "strobe"){
        const angle = Math.random() * Math.PI * 2;
        const s = Math.random() * baseSpeed + 0.35;
        vx = Math.cos(angle) * s; vy = Math.sin(angle) * s;
        life = 140; drag = 0.987; gravity = PARAMS.fireworks.gravityBase + Math.random() * PARAMS.fireworks.gravityRandom;
        strobe = 5 + Math.random() * 15;
      } else {
        const angle = Math.random() * Math.PI * 2;
        const s = Math.random() * baseSpeed + 0.35;
        vx = Math.cos(angle) * s; vy = Math.sin(angle) * s;
        life = 118; drag = 0.987; gravity = PARAMS.fireworks.gravityBase + Math.random() * PARAMS.fireworks.gravityRandom;
      }

      if(lifeOverride) life = lifeOverride;

      particles.push({
        x, y, vx, vy, life, maxLife: life,
        text: symbol, color: color,
        size: pSize,
        gravity, drag, glow: 12, strobe,
        isWillow, isWillowLine, isClusterParent, history, style, childType
      });
      explosionLife = life;
    }
  }

  const sparkCount = finale ? 50 : 15;
  for(let i=0; i<sparkCount; i++){
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * spread / 50 + 0.3;
    particles.push({
      x,y,vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
      life: 60+Math.random()*40, maxLife: 100, text: "･", color: "white", size: 6,
      gravity: PARAMS.fireworks.gravityBase * 0.9, drag: 0.98, glow: 15
    });
  }
  if(type === "double") setTimeout(() => explode(x, y, false, "ring", silent, createFireworkStyle(false)), 520);
  
  if(!silent){
    lastTurnExplosionFrame = frameCount;
    lastTurnExplosionLife = explosionLife;
  }
}

function showAudienceReaction(finale){
  const score = levels.color + levels.spread + levels.amount;
  let words = TEXTS.audience.normal;
  if(score >= 250) words = TEXTS.audience.good;
  if(score < 60) words = TEXTS.audience.low;
  if(finale) words = TEXTS.audience.finale;
  const count = finale ? 16 : Math.min(4, Math.max(1, Math.floor(score / 120) + 1));
  for(let i=0;i<count;i++){
    const delay = finale ? i * 140 : i * 220;
    setTimeout(() => {
      const div = document.createElement("div");
      div.className = "reaction";
      div.textContent = words[Math.floor(Math.random() * words.length)];
      div.style.left = (20 + Math.random() * 60) + "%";
      div.style.bottom = (25 + Math.random() * 50) + "px";
      div.style.fontSize = (finale ? 20 + Math.random() * 16 : 18 + Math.random() * 14) + "px";
      document.body.appendChild(div);
      setTimeout(() => div.remove(), 3200);
    }, delay);
  }
}

function drawNightSky(){
  const g = ctx.createLinearGradient(0,0,0,canvas.height);
  g.addColorStop(0,"#00020a");
  g.addColorStop(0.35,"#010817");
  g.addColorStop(0.68,"#020511");
  g.addColorStop(1,"#000000");
  ctx.fillStyle = g;
  ctx.fillRect(0,0,canvas.width,canvas.height);

  ctx.save();
  ctx.translate(canvas.width*0.56, canvas.height*0.2);
  ctx.rotate(-0.32);
  const mw = ctx.createRadialGradient(0,0,10,0,0,canvas.width*0.58);
  mw.addColorStop(0,"rgba(170,195,255,0.10)");
  mw.addColorStop(0.38,"rgba(90,120,190,0.07)");
  mw.addColorStop(1,"rgba(80,110,180,0)");
  ctx.fillStyle = mw;
  ctx.beginPath();
  ctx.ellipse(0,0,canvas.width*0.58,canvas.height*0.115,0,0,Math.PI*2);
  ctx.fill();

  for(const d of milkyWayDots){
    d.twinkle += d.speed;
    const x = d.t * canvas.width * 0.53;
    const y = d.n * canvas.height;
    const pulse = 0.65 + Math.sin(d.twinkle) * 0.35;
    ctx.globalAlpha = d.alpha * pulse;
    ctx.fillStyle = "rgba(220,235,255,1)";
    ctx.beginPath();
    ctx.arc(x,y,d.size,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();

  for(const s of stars){
    s.twinkle += s.speed;
    const blink = Math.pow((Math.sin(s.twinkle) + 1) / 2, 3);
    const alpha = s.alpha + blink * s.blinkPower;
    ctx.globalAlpha = Math.max(0.08, Math.min(1, alpha));
    ctx.fillStyle = "white";
    ctx.shadowColor = "white";
    ctx.shadowBlur = blink > 0.82 ? 8 : 0;
    ctx.beginPath();
    ctx.arc(s.x,s.y,s.size + blink * 0.45,0,Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;

  if(skyFlash > 0.002){
    const flash = ctx.createRadialGradient(canvas.width/2, canvas.height*0.35, 10, canvas.width/2, canvas.height*0.35, canvas.width*0.75);
    flash.addColorStop(0, "rgba(180,210,255," + skyFlash + ")");
    flash.addColorStop(0.45, "rgba(120,160,255," + (skyFlash * 0.45) + ")");
    flash.addColorStop(1, "rgba(120,160,255,0)");
    ctx.fillStyle = flash;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    skyFlash *= 0.90;
  }else{
    skyFlash = 0;
  }
}

function draw(){
  frameCount++;
  drawNightSky();
  ctx.fillStyle = "rgba(0,0,0,0.075)";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  launchTimer += 16;

  for(let i=launchQueue.length-1;i>=0;i--){
    if(launchTimer >= launchQueue[i].time){
      fireRocket(launchQueue[i]);
      launchQueue.splice(i,1);
    }
  }

  // ターン間の待機処理
  if(isMainShowPlaying && launchQueue.length === 0 && rockets.length === 0 && turnQueue.length > 0){
    const waitFrames = lastTurnExplosionLife * PARAMS.fireworks.turnWaitRatio;
    if(frameCount >= lastTurnExplosionFrame + waitFrames){
      launchQueue = turnQueue.shift();
      launchTimer = 0;
    }
  }

  for(let i=rockets.length-1;i>=0;i--){
    const r = rockets[i];
    r.trail.push({x:r.x,y:r.y});
    if(r.trail.length > 20) r.trail.shift();
    r.x += r.vx;
    r.y += r.vy;
    r.vy += 0.035;

    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for(let t=0;t<r.trail.length;t++){
      const p = r.trail[t];
      if(t === 0) ctx.moveTo(p.x,p.y);
      else ctx.lineTo(p.x,p.y);
    }
    ctx.stroke();
    ctx.restore();

    if(r.y <= r.targetY || r.vy >= -0.2){
      if(r.finale) explode(canvas.width / 2, r.y, true, r.type, r.silent, r.style);
      else explode(r.x, r.y, false, r.type, r.silent, r.style);
      rockets.splice(i,1);
    }
  }

  // 1. 物理演算と寿命の更新
  for(let i=particles.length-1; i>=0; i--){
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx += PARAMS.fireworks.wind;
    p.vx *= p.drag;
    p.vy *= p.drag;
    p.life--;
    if(p.isClusterParent && p.life <= p.maxLife / 2){
      const c = PARAMS.fireworks.cluster;
      const finalScale = c.childScale * (1 + (Math.random() * 2 - 1) * c.childScaleRandom);
      explode(p.x, p.y, false, p.childType || "normal", true, p.style, null, finalScale);
      particles.splice(i,1);
      continue;
    }
    const wt = PARAMS.fireworks.willowTrail;
    if((p.isWillow || p.isWillowLine) && frameCount % wt.spawnInterval === 0){
      p.history.push({x: p.x, y: p.y});
      if(p.history.length > wt.maxHistory) p.history.shift();
    }
    if(p.life <= 0) particles.splice(i,1);
  }

  // 2. メモリリーク防止のため、上限を大幅に引き上げ
  const maxTotalParticles = 30000;
  if(particles.length > maxTotalParticles){
    particles.splice(0, particles.length - maxTotalParticles);
  }

  // 3. 描画処理（スプライト方式による超高速描画）
  const maxDrawCount = 20000;
  const startIdx = Math.max(0, particles.length - maxDrawCount);

  for(let i=particles.length-1; i>=startIdx; i--){
    const p = particles[i];
    const sprite = spriteCache.get(`${p.text}-${p.color}`);
    if(!sprite) continue;

    let alpha = p.life / p.maxLife;

    // 柳 (willow) の残像エフェクト
    if((p.isWillow || p.isWillowLine) && p.history && p.history.length > 0){
      const wt = PARAMS.fireworks.willowTrail;
      if(p.isWillow){
        for(let j=0; j<p.history.length; j++){
          const pos = p.history[j];
          const age = (p.history.length - j);
          const ratio = age / p.history.length;
          const trailAlpha = (1 - ratio) * alpha * 0.5;
          const trailSize = (p.size * (p.trailSizeScale || wt.initialSizeFactor)) * (1 - ratio);
          if(trailAlpha > 0.01){
            ctx.globalAlpha = trailAlpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(pos.x - trailSize/2, pos.y - trailSize/2, trailSize, trailSize);
          }
        }
      } else if(p.isWillowLine && p.history.length > 1){
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for(let j=1; j<p.history.length; j++){
          const p1 = p.history[j-1];
          const p2 = p.history[j];
          const age = (p.history.length - j);
          const ratio = age / p.history.length;
          const trailAlpha = (1 - ratio) * alpha * 0.45;
          const trailWidth = (p.size * (p.trailSizeScale || wt.initialSizeFactor)) * (1 - ratio);
          if(trailAlpha > 0.01){
            ctx.globalAlpha = trailAlpha;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = trailWidth;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }
    }

    // 千輪 (strobe) の明滅エフェクト
    if(p.strobe){
      const s = Math.sin(frameCount / p.strobe * Math.PI * 2);
      if(s < 0) alpha = 0; 
    }
    
    const drawSize = p.size;
    
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, p.x - drawSize/2, p.y - drawSize/2, drawSize, drawSize);
  }
  ctx.globalAlpha = 1;
  
  checkFinaleTrigger();
  checkMainShowEnd();
  requestAnimationFrame(draw);
}

function spawnMiniFirework(x, y, big){
  const count = big ? 35 : 15;
  const colors = ["#ffffff", "#ffd700", "#ff4d4d", "#4da6ff", "#66ff99", "#ff66cc", "#66ffff"];
  const color = colors[Math.floor(Math.random() * colors.length)];
  for(let i=0; i<count; i++){
    const angle = Math.random() * Math.PI * 2;
    // 大きさを従来の倍程度に（速度を上げる）
    const speed = Math.random() * (big ? 10 : 5) + 1.5;
    particles.push({
      x, y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
      life: 50 + Math.random() * 30, maxLife: 80,
      text: "･", color: color, 
      // パーティクルサイズを従来の3倍程度に（18〜30px）
      size: big ? (24 + Math.random() * 12) : (10 + Math.random() * 6),
      gravity: 0.18, drag: 0.94, glow: 15
    });
  }
}

initTexts();
initSprites();
updateLevelView();
draw();
