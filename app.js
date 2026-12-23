"use strict";

const $ = id => document.getElementById(id);
const icons = {
  stack: "M5 6 3 7q-1 .5-.6 2l3 11q.5 1.5 2 1l6-1.5 M8 6q-.5-2 1.5-2.5l8-1.4q2-.4 2.4 1.6l2 12q.3 2-1.7 2.3l-8.1 1.4q-2 .4-2.3-1.6Z",
  grid: "M3 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2ZM14 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2ZM3 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2ZM14 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2Z",
  star: "m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z",
  search: "M18.5 10.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16.5 16.5 22 22",
  plus: "M12 4v16M4 12h16", more:"M4 12h.1m7.9 0h.1m7.9 0h.1",
  layers: "m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5",
  down:"m6 9 6 6 6-6", left:"m15 5-7 7 7 7", right:"m9 5 7 7-7 7",
  shuffle:"M3 6h2q3 0 6 5l2 3q2 4 5 4h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q2-3 4-3h3m-3-3 3 3-3 3",
  check:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7.7 12l3 3 5.7-6",
  volume:"M11 4 5.5 9H2v6h3.5l5.5 5ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14",
  flip:"M4 8a9.5 9.5 0 0 1 16 0l1 2m0-5v5h-5M20 16a9.5 9.5 0 0 1-16 0l-1-2m0 5v-5h5",
  repeat:"M3 10a9 9 0 1 1 1.4 7M3 4v6h6",
  close:"M6 6l12 12M6 18 18 6",
  book:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  coffee:"M3 9h14v6q0 6-6 6H9q-6 0-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M6 3v2m4-3v3m4-2v2",
  work:"M3 7h18v14H3ZM8 7V4h8v3M3 12q9 5 18 0M12 13v3",
  food:"M4 3v5q0 4 3 4t3-4V3M7 3v18M19 3q-5 1-5 11h5m0-11v18",
  film:"M3 4h18v16H3ZM8 4v16M16 4v16M3 9h5m8 0h5M3 15h5m8 0h5",
  chat:"M21 11a9 8 0 1 1-15 6l-4 3 1.5-6A9 8 0 1 1 21 11ZM8 10h8m-8 4h5"
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("class","svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  const path = document.createElementNS(svg.namespaceURI,"path");
  path.setAttribute("d",icons[name]);
  if (name === "more") path.setAttribute("stroke-width","3.5");
  svg.append(path);
  return svg;
}
for (const top of document.querySelectorAll(".cardTop")) {
  top.append($("topTemplate").content.cloneNode(true));
}
document.querySelectorAll("[data-icon]").forEach(el => el.prepend(icon(el.dataset.icon)));
const topicIcons = {
  "早餐与生活":"coffee", "通勤与工作":"work", "餐厅与饮食":"food", "电影与休闲":"film",
  "表达与感受":"chat", "高频句型与 Chunks":"layers", "玄幻小说与阅读":"book",
  "团队活动":"chat", "语法与句型":"book", "构词规律":"layers"
};
const storageKey = "hep-review-v1";
const labels = {known:"已掌握",again:"需要巩固"};
// Level 0 is a short retry. Each successful recall moves up one interval.
const retryMinutes = 10;
const intervalDays = [1,3,7,14,30,60,90];
function intervalLabel(level) {
  return level === 0 ? retryMinutes + " 分钟后" : intervalDays[level-1] + " 天后";
}
function scheduleReview(level,now) {
  const minutes = level === 0 ? retryMinutes : intervalDays[level-1] * 24 * 60;
  return {level,dueAt:now + minutes * 60000};
}
const dueDate = new Intl.DateTimeFormat("zh-CN", {
  month:"long", day:"numeric", hour:"2-digit", minute:"2-digit", hourCycle:"h23"
});
let toastTimer;
function notify(text,target = $("toast")) {
  clearTimeout(toastTimer);
  $("toast").textContent = $("reviewNotice").textContent = "";
  target.textContent = text;
  toastTimer = setTimeout(() => target.textContent = "", 2400);
}

function readState(data) {
  if (!Array.isArray(data.extra) || !data.ratings || typeof data.ratings !== "object" ||
      Array.isArray(data.ratings) || !Array.isArray(data.favorites ?? [])) throw Error();
  const ids = new Set(seed.map(c => String(c.id)));
  for (const c of data.extra) {
    if (typeof c.id !== "string" || !/^u[\w-]+$/.test(c.id) || ids.has(c.id) ||
        !["topic","front","back"].every(k => typeof c[k] === "string" && c[k].trim()) ||
        !["ipa","chunk","meaning","note"].every(k => c[k] == null || typeof c[k] === "string")) throw Error();
    if (c.extraChunks != null && (!Array.isArray(c.extraChunks) || !c.extraChunks.every(part =>
        typeof part?.chunk === "string" && (part.meaning == null || typeof part.meaning === "string")))) throw Error();
    ids.add(c.id);
  }
  const legacy = data.schedule === undefined;
  const ratings = Object.entries(data.ratings);
  if (!legacy && (!data.schedule || typeof data.schedule !== "object" ||
      Array.isArray(data.schedule) || Object.keys(data.schedule).length !== ratings.length)) throw Error();
  const schedule = {};
  const now = Date.now();
  for (const [id,value] of ratings) {
    if (!ids.has(id) || !["known","again"].includes(value)) throw Error();
    if (legacy) {
      // Earlier backups only recorded the last rating, with no timestamps.
      schedule[id] = value === "known" ? scheduleReview(1,now) : {level:0,dueAt:now};
      continue;
    }
    const {level,dueAt} = data.schedule[id];
    if (!Number.isInteger(level) || level < 0 || level > intervalDays.length ||
        (level === 0) !== (value === "again") || !Number.isSafeInteger(dueAt) ||
        dueAt < 0 || !Number.isFinite(new Date(dueAt).getTime())) throw Error();
    schedule[id] = {level,dueAt};
  }
  const favorites = (data.favorites || []).filter(id => ids.has(String(id)));
  return {extra:data.extra,ratings:data.ratings,schedule,favorites};
}
let state = {extra:[],ratings:{},schedule:{},favorites:[]};
let canSave = true;
function loadState() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return false;
    const data = JSON.parse(saved);
    state = readState(data);
    canSave = true;
    if (data.schedule === undefined) save();
    return true;
  } catch {
    canSave = false;
    notify("本机数据无法读取，本次更改仅在当前页面有效");
    return false;
  }
}
function save() {
  try {
    if (!canSave) throw Error();
    localStorage.setItem(storageKey,JSON.stringify(state));
  } catch { notify("无法保存到浏览器，请导出备份"); }
}
const all = () => [...seed,...state.extra];
const starred = card => state.favorites.includes(card.id);
const dueAt = card => state.schedule[card.id]?.dueAt;
const isDue = (card,now) => (dueAt(card) ?? 0) <= now;
const nextLevel = card => Math.min((state.schedule[card.id]?.level ?? 0) + 1,intervalDays.length);
let mode = "review";
let deck = [];
let waiting = [];
let dueTimer;
let previewCard;
let index = 0;
let shuffled = false;
let flipped = false;

// Prefer the device's English voice. Bundled US English clips also work without speech services.
const synth = window.speechSynthesis;
let voices = [];
function refreshVoices() {
  voices = synth?.getVoices().filter(voice => /^en(-|_|$)/i.test(voice.lang)) || [];
}
refreshVoices();
synth?.addEventListener("voiceschanged",refreshVoices);
let playback;
function stopAudio() {
  const previous = playback;
  playback = null;
  if (!previous) return;
  previous.button.classList.remove("playing");
  previous.audio?.pause();
  if (previous.speech) synth.cancel();
}
function speak(card,part,button,text = card[part]) {
  const toggle = playback?.button === button;
  stopAudio();
  if (toggle) return;
  const current = playback = {button};
  button.classList.add("playing");
  function finish(failed = false) {
    if (playback !== current) return;
    stopAudio();
    if (failed) notify("无法播放，请检查设备的英语语音设置");
  }
  function playClip() {
    if (playback !== current) return;
    if (typeof card.id !== "number") return finish(true);
    const audio = current.audio = new Audio("audio/" + card.id + "-" + part + ".mp3");
    audio.onended = () => finish();
    audio.play().catch(() => finish(true));
  }
  refreshVoices();
  if (synth && window.SpeechSynthesisUtterance && (voices.length || typeof card.id === "string")) {
    const speech = current.speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    speech.voice = voices.find(v => v.lang === "en-US" && v.localService) ||
                   voices.find(v => v.lang === "en-US") || voices[0] || null;
    speech.rate = .9;
    speech.onend = () => finish();
    speech.onerror = playClip;
    synth.speak(speech);
  } else playClip();
}
window.addEventListener("pagehide",stopAudio);

function setStar(button,card) {
  const selected = starred(card);
  button.setAttribute("aria-pressed",selected);
  button.title = selected ? "取消收藏" : "收藏卡片";
  button.onclick = () => {
    if (starred(card)) state.favorites = state.favorites.filter(id => id !== card.id);
    else state.favorites.push(card.id);
    save();
    if (mode === "review" || previewCard) {
      document.querySelectorAll(".cardTop .favorite").forEach(b => setStar(b,card));
    } else setStar(button,card);
    if (mode === "favorites" || previewCard) rebuild();
  };
}

// The original card fields hold the first phrase. Further phrases follow in reading order.
function chunksFor(card) {
  return [card,...(card.extraChunks || [])];
}
function highlight(target,card) {
  const answer = card.back.toLowerCase();
  let cursor = 0;
  target.replaceChildren();
  for (const {chunk} of chunksFor(card)) {
    if (!chunk) continue;
    const at = answer.indexOf(chunk.toLowerCase(),cursor);
    if (at < 0) continue;
    const mark = document.createElement("mark");
    mark.textContent = card.back.slice(at,at+chunk.length);
    target.append(card.back.slice(cursor,at),mark);
    cursor = at+chunk.length;
  }
  target.append(card.back.slice(cursor));
}
function renderChunks(card) {
  const list = $("chunkRows");
  list.replaceChildren();
  chunksFor(card).forEach(({chunk,meaning},i) => {
    if (!chunk && !meaning) return;
    const row = $("chunkTemplate").content.cloneNode(true);
    row.querySelector("strong").textContent = chunk || "";
    row.querySelector("span").textContent = meaning || "";
    const button = row.querySelector("button");
    button.hidden = !chunk;
    button.append(icon("volume"));
    button.setAttribute("aria-label","朗读短语 " + chunk);
    const part = i === 0 ? "chunk" : "chunk-" + (i+1);
    button.onclick = () => speak(card,part,button,chunk);
    list.append(row);
  });
  $("note").textContent = card.note || "";
  $("explanation").hidden = !list.childElementCount && !card.note;
}
function setFace(back) {
  flipped = back;
  $("card").classList.toggle("flipped",flipped);
  $("front").inert = flipped;
  $("back").inert = !flipped;
}
function flip() {
  stopAudio();
  setFace(!flipped);
}
$("card").onclick = e => {
  if (e.target.closest(".icon,aside") || window.getSelection().toString()) return;
  flip();
};
// Keep short Chinese words together when a phone screen requires line breaks.
const segmenter = Intl.Segmenter && new Intl.Segmenter("zh-CN",{granularity:"word"});
function renderPrompt(text) {
  const prompt = $("prompt");
  if (!segmenter) {
    prompt.textContent = text;
    return;
  }
  prompt.replaceChildren();
  for (const {segment} of segmenter.segment(text)) {
    if (segment.length > 1 && segment.length <= 6) {
      const word = document.createElement("span");
      word.textContent = segment;
      prompt.append(word);
    } else prompt.append(segment);
  }
}
function updateProgress() {
  const newCount = deck.filter(card => !state.schedule[card.id]).length;
  $("position").textContent = String(index+1).padStart(2,"0");
  $("total").textContent = "/ " + String(deck.length).padStart(2,"0");
  $("track").max = deck.length;
  $("track").value = index+1;
  $("dueCount").textContent = deck.length - newCount;
  $("newCount").textContent = newCount;
  $("prev").disabled = $("next").disabled = deck.length === 1;
}
function renderCard(card,back) {
  $("card").classList.add("instant");
  setFace(back);
  for (const top of document.querySelectorAll(".cardTop")) {
    top.querySelector(".tag span").textContent = card.topic;
    top.querySelector(".tag i").replaceChildren(icon(topicIcons[card.topic] || "stack"));
    const badge = top.querySelector(".rating");
    const rating = state.ratings[card.id];
    badge.dataset.value = rating || "";
    badge.textContent = mode === "review" && rating === "known" ? "到期复习" : labels[rating] || "";
    const button = top.querySelector(".speak");
    button.onclick = () => speak(card,"back",button);
    setStar(top.querySelector(".favorite"),card);
  }
  renderPrompt(card.front);
  highlight($("sentence"),card);
  $("ipa").textContent = card.ipa ? "/" + card.ipa.replace(/^\/|\/$/g,"") + "/" : "";
  $("ipa").hidden = !card.ipa;
  renderChunks(card);
  // Flush the face reset before turning transitions back on for the next flip.
  void $("card").offsetWidth;
  $("card").classList.remove("instant");
}
function showCard() {
  const card = deck[index];
  updateProgress();
  $("retryInterval").textContent = intervalLabel(0);
  $("knownInterval").textContent = intervalLabel(nextLevel(card));
  renderCard(card,false);
}
function move(by) {
  stopAudio();
  index = (index + by + deck.length) % deck.length;
  showCard();
}
function rate(value) {
  const card = deck[index];
  const level = value === "known" ? nextLevel(card) : 0;
  state.ratings[card.id] = value;
  state.schedule[card.id] = scheduleReview(level,Date.now());
  notify("上一张卡片将在 " + intervalLabel(level) + "再次出现",$("reviewNotice"));
  save();
  deck.splice(index,1);
  if (!deck.length) return rebuild();
  if (!$("status").value || $("status").value === value) waiting.push(card);
  planRefresh();
  move(0);
}
$("prev").onclick = () => move(-1);
$("next").onclick = () => move(1);
$("again").onclick = () => rate("again");
$("known").onclick = () => rate("known");

// A scheduled card can still be read in the library without entering the review queue.
function openCard(card) {
  if (!isDue(card,Date.now())) {
    stopAudio();
    previewCard = card;
    $("previewTitle").textContent = "下次复习 · " + dueDate.format(dueAt(card));
    $("preview").append($("card"));
    renderCard(card,true);
    $("preview").showModal();
    return;
  }
  $("searchBox").hidden = true;
  $("search").value = "";
  mode = "review";
  rebuild(card.id);
  window.scrollTo(0,0);
}
$("preview").onclose = () => {
  stopAudio();
  previewCard = null;
  document.querySelector(".deck").append($("card"));
};
function renderList(now) {
  $("results").textContent = "共 " + deck.length + " 张卡片";
  $("list").replaceChildren();
  for (const card of deck) {
    const row = document.createElement("div");
    row.className = "row";
    const open = document.createElement("button");
    const caption = document.createElement("small");
    caption.textContent = card.topic + " · " + (labels[state.ratings[card.id]] || "未复习");
    if (state.schedule[card.id]) {
      caption.textContent += isDue(card,now) ? " · 已到期" : " · 下次 " + dueDate.format(dueAt(card));
    }
    const front = document.createElement("strong");
    front.textContent = card.front;
    const back = document.createElement("span");
    back.className = "sub";
    back.lang = "en";
    highlight(back,card);
    open.append(caption,front,back);
    open.onclick = () => openCard(card);
    const star = document.createElement("button");
    star.className = "icon favorite";
    star.setAttribute("aria-label","收藏卡片");
    star.append(icon("star"));
    setStar(star,card);
    const play = document.createElement("button");
    play.className = "icon";
    play.setAttribute("aria-label","朗读英文");
    play.append(icon("volume"));
    play.onclick = () => speak(card,"back",play);
    row.append(open,play,star);
    $("list").append(row);
  }
}
function updateTopics() {
  const selected = $("topic").value;
  const topics = [...new Set(all().map(c => c.topic))];
  $("topic").replaceChildren(new Option("全部话题",""),...topics.map(t => new Option(t,t)));
  if (topics.includes(selected)) $("topic").value = selected;
  $("topics").replaceChildren(...topics.map(t => new Option(t,t)));
}
function byDueDate(a,b) {
  // Scheduled reviews come before new cards, which retain their original order.
  return (dueAt(a) ?? Number.MAX_SAFE_INTEGER) - (dueAt(b) ?? Number.MAX_SAFE_INTEGER);
}
function planRefresh() {
  clearTimeout(dueTimer);
  if (!waiting.length) return;
  waiting.sort(byDueDate);
  const delay = dueAt(waiting[0]) - Date.now();
  // Browsers limit individual timers to about 24 days.
  dueTimer = setTimeout(refreshDue,Math.min(delay,2147483647));
}
function refreshDue() {
  const now = Date.now();
  if (previewCard && isDue(previewCard,now)) $("previewTitle").textContent = "已到期";
  if (!waiting.length) return;
  if (!isDue(waiting[0],now)) return planRefresh();
  if (!deck.length || mode !== "review") return rebuild();
  // Keep the current card, its visible face and the rest of the shuffled order.
  const arriving = waiting.filter(card => isDue(card,now));
  waiting = waiting.slice(arriving.length);
  deck.splice(index+1,0,...arriving);
  updateProgress();
  planRefresh();
}
function syncProgress() {
  if (!loadState()) return refreshDue();
  if (previewCard) $("preview").close();
  updateTopics();
  rebuild(deck[index]?.id);
}
window.addEventListener("storage",event => {
  if (event.key === storageKey) syncProgress();
});
window.addEventListener("pageshow",event => {
  if (event.persisted) syncProgress();
  else refreshDue();
});
window.addEventListener("focus",refreshDue);
document.addEventListener("visibilitychange",() => {
  if (!document.hidden) refreshDue();
});
function renderEmpty() {
  const reviewing = mode === "review";
  const filtered = reviewing && ($("topic").value || $("status").value);
  $("emptyIcon").classList.toggle("complete",reviewing);
  $("emptyIcon").replaceChildren(icon(reviewing ? "check" : "stack"));
  $("nextReview").hidden = !reviewing || !waiting.length;
  $("reset").textContent = filtered ? "查看全部待复习卡片" : "查看卡片库";
  $("reset").onclick = () => switchView(filtered ? "review" : "library");
  if (reviewing) {
    $("emptyTitle").textContent = filtered ? "当前筛选下暂无待复习卡片" : "本轮复习完成";
    if (waiting.length) $("nextReview").textContent = "下次复习 · " + dueDate.format(dueAt(waiting[0]));
  } else {
    $("emptyTitle").textContent = mode === "favorites" && !state.favorites.length ?
      "点击卡片上的星标，收藏想复习的句子" : "没有符合条件的卡片";
  }
}
function rebuild(selectedId) {
  stopAudio();
  $("reviewNotice").textContent = "";
  const now = Date.now();
  const practicing = mode === "review";
  const status = $("status").value;
  const topic = $("topic").value;
  const query = $("search").value.trim().toLowerCase();
  deck = all().filter(c =>
    (!topic || c.topic === topic) &&
    (!status || (state.ratings[c.id] || "new") === status) &&
    (mode !== "favorites" || starred(c)) &&
    (!query || [c.topic,c.front,c.back,c.note,...chunksFor(c).flatMap(p => [p.chunk,p.meaning])]
      .join(" ").toLowerCase().includes(query))
  );
  waiting = deck.filter(card => !isDue(card,now));
  planRefresh();
  if (practicing) {
    deck = deck.filter(card => isDue(card,now));
    if (!shuffled) deck.sort(byDueDate);
  }
  if (practicing && shuffled) {
    for (let i=deck.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
  }
  index = Math.max(0,deck.findIndex(c => c.id === selectedId));
  for (const tab of document.querySelectorAll("nav button")) tab.setAttribute("aria-pressed",tab.id === mode);
  document.querySelector("h1").textContent = {review:"口语复习",library:"卡片库",favorites:"我的收藏"}[mode];
  for (const id of ["topic","status"]) {
    $(id+"Name").textContent = $(id).selectedOptions[0].text;
    $(id).parentElement.classList.toggle("active",!!$(id).value);
  }
  $("statusBox").hidden = practicing && !status;
  $("shuffle").hidden = !practicing;
  $("shuffle").setAttribute("aria-pressed",shuffled);
  $("practice").hidden = !practicing || !deck.length;
  $("catalog").hidden = practicing || !deck.length;
  $("empty").hidden = !!deck.length;
  if (!deck.length) return renderEmpty();
  if (practicing) showCard();
  else renderList(now);
}
function switchView(next,selectedId) {
  mode = next;
  $("status").value = $("topic").value = $("search").value = "";
  $("searchBox").hidden = true;
  rebuild(selectedId);
}
for (const tab of document.querySelectorAll("nav button")) {
  tab.onclick = () => switchView(tab.id,tab.id === mode ? deck[index]?.id : undefined);
}
$("topic").onchange = $("status").onchange = $("search").oninput = () => rebuild();
$("shuffle").onclick = () => {shuffled = !shuffled;rebuild();};
$("searchBtn").onclick = () => {
  if (mode === "review") switchView("library");
  $("searchBox").hidden = false;
  $("search").focus();
};
$("clear").onclick = () => {
  $("searchBox").hidden = true;
  $("search").value = "";
  rebuild();
};

$("new").onclick = () => {
  stopAudio();
  $("editor").showModal();
};
$("more").onclick = () => {
  stopAudio();
  $("backup").showModal();
};
for (const btn of document.querySelectorAll(".dismiss")) btn.onclick = () => btn.closest("dialog").close();
$("newCard").onsubmit = e => {
  e.preventDefault();
  const form = e.currentTarget;
  const card = {id:"u"+Date.now()};
  for (const [field,value] of new FormData(form)) {
    card[field] = value.trim();
    if (form.elements[field].required && !card[field]) {
      form.elements[field].value = "";
      form.reportValidity();
      return;
    }
  }
  if (card.chunk && !card.back.toLowerCase().includes(card.chunk.toLowerCase())) {
    form.elements.chunk.setCustomValidity("请填写英文答案中出现的连续短语");
    form.reportValidity();
    return;
  }
  state.extra.push(card);
  form.reset();
  $("editor").close();
  save();
  updateTopics();
  switchView("review",card.id);
};
$("newCard").oninput = e => e.currentTarget.elements.chunk.setCustomValidity("");
$("export").onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));
  const a = document.createElement("a");
  a.href = url;
  a.download = "hep-review-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  $("backup").close();
};
$("upload").onclick = () => $("import").click();
$("import").onchange = async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  let data;
  try {
    data = readState(JSON.parse(await file.text()));
  } catch {
    alert("备份格式不正确，请选择 Hep 导出的 JSON 文件。");
    return;
  }
  if (!confirm("将用备份替换当前的新增卡片、复习进度和收藏，是否继续？")) return;
  state = data;
  canSave = true;
  $("backup").close();
  updateTopics();
  switchView("review");
  notify("已恢复备份");
  save();
};
// Pointer clicks should not capture Space after navigating or rating a card.
document.addEventListener("click",e => {
  const button = e.target.closest("button");
  if (button && e.detail && button === document.activeElement) button.blur();
});
document.addEventListener("keydown",e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing || document.querySelector("dialog[open]")) return;
  if (e.key === "Escape" && !$("searchBox").hidden) $("clear").click();
  if (mode !== "review" || !deck.length || e.target.matches("select,input,textarea")) return;
  const shortcuts = {
    ArrowLeft:() => move(-1), ArrowRight:() => move(1),
    Space:flip, KeyS:() => document.querySelector(".face:not([inert]) .speak").click(),
    KeyF:() => document.querySelector(".face:not([inert]) .favorite").click()
  };
  if (!shortcuts[e.code] || (e.code === "Space" && e.target.matches("button:focus-visible"))) return;
  e.preventDefault();
  if (!e.repeat) shortcuts[e.code]();
});
loadState();
updateTopics();
rebuild();
