const start = document.querySelector("#start");
const status = document.querySelector("#status");
const transcript = document.querySelector("#transcript");
const result = document.querySelector("#result");
const language = document.querySelector("#language");
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const translations = {
  "zh-CN": {
    title: "AI 语音聊天",
    language: "语言",
    start: "开始录音",
    transcript: "识别文字",
    placeholder: "识别出的文字会显示在这里",
    result: "识别结果 JSON",
    idle: "点击按钮后说一句中文。",
    starting: "正在启动麦克风……",
    listening: "正在听，请说中文。",
    done: "识别完成。",
    empty: "未收到识别结果，请再试一次。",
    failed: "语音识别失败",
    account: "登录后与 AI 对话",
    signIn: "前往登录",
    signOut: "退出登录",
    signedIn: "已登录",
    conversation: "AI 对话",
    send: "发送给 AI",
    sending: "AI 正在回复……",
    chatFailed: "发送失败，请稍后重试。",
    loadingHistory: "正在加载聊天记录……",
    historyFailed: "无法加载聊天记录，请刷新再试。",
    adminTitle: "所有用户的聊天记录",
    adminLoad: "加载记录",
    adminMore: "加载更多",
    adminEmpty: "没有聊天记录。",
    expired: "登录已失效，请重新登录后发送。",
    user: "你",
    unsupported: "此浏览器不支持语音识别，请尝试桌面版 Chrome。"
  },
  "en-US": {
    title: "AI Voice Chat",
    language: "Language",
    start: "Start recording",
    transcript: "Transcript",
    placeholder: "Your transcript will appear here",
    result: "Recognition JSON",
    idle: "Start recording and say a sentence in English.",
    starting: "Starting the microphone…",
    listening: "Listening. Speak in English.",
    done: "Recognition complete.",
    empty: "No speech was recognized. Try again.",
    failed: "Speech recognition failed",
    account: "Sign in to chat with AI",
    signIn: "Go to sign in",
    signOut: "Sign out",
    signedIn: "Signed in",
    conversation: "AI conversation",
    send: "Send to AI",
    sending: "AI is responding…",
    chatFailed: "Could not send the message. Try again.",
    loadingHistory: "Loading chat history…",
    historyFailed: "Could not load chat history. Refresh to try again.",
    adminTitle: "Chat history for all users",
    adminLoad: "Load history",
    adminMore: "Load more",
    adminEmpty: "There are no chats.",
    expired: "Your session expired. Sign in again to send.",
    user: "You",
    unsupported: "This browser does not support speech recognition. Try desktop Chrome."
  }
};

let state = SpeechRecognition ? "idle" : "unsupported";
let errorCode = "";
const signIn = document.querySelector("#sign-in");
const signOut = document.querySelector("#sign-out");
const send = document.querySelector("#send");
const messages = document.querySelector("#messages");
const accountStatus = document.querySelector("#account-status");
const chatStatus = document.querySelector("#chat-status");
const sessionKey = "speech.accessToken";
let accessToken = sessionStorage.getItem(sessionKey) ?? "";
let isAdmin = false;
let adminCursor = null;
let adminState = "";
let adminPending = false;
const adminChats = document.querySelector("#admin-chats");
const adminRefresh = document.querySelector("#admin-refresh");
const adminMore = document.querySelector("#admin-more");
let chatState = "";
let accountState = "";
let pending = false;
let recording = false;
const conversation = [];

function renderChat() {
  const copy = translations[language.value];
  signIn.hidden = Boolean(accessToken);
  document.querySelector("#account-title").textContent = accessToken ? copy.signedIn : copy.account;
  signOut.hidden = !accessToken;
  signOut.disabled = pending;
  send.disabled = !accessToken || pending || recording || !transcript.value.trim();
  accountStatus.hidden = !accountState;
  accountStatus.textContent = copy[accountState] ?? "";
  chatStatus.textContent = copy[chatState] ?? "";
  document.querySelector("#admin-history").hidden = !isAdmin;
  document.querySelector("#admin-status").textContent = copy[adminState] ?? "";
  adminRefresh.disabled = adminPending;
  adminMore.disabled = adminPending;
  adminMore.hidden = !adminCursor;
  messages.replaceChildren(...conversation.map(({ role, content }) => {
    const item = document.createElement("li");
    item.dataset.role = role;
    const label = document.createElement("strong");
    label.textContent = role === "user" ? copy.user : "AI";
    const text = document.createElement("p");
    text.textContent = content;
    item.append(label, text);
    return item;
  }));
}

function showStatus(nextState, code = "") {
  state = nextState;
  errorCode = code;
  const message = translations[language.value][state];
  status.dataset.state = state;
  status.textContent = errorCode ? message + " (" + errorCode + ")." : message;
}

function updateLanguage() {
  const copy = translations[language.value];
  document.documentElement.lang = language.value;
  sessionStorage.setItem("speech.language", language.value);
  document.title = copy.title;
  document.querySelector("#title").textContent = copy.title;
  document.querySelector("#language-label").textContent = copy.language;
  start.textContent = copy.start;
  document.querySelector("#transcript-label").textContent = copy.transcript;
  transcript.placeholder = copy.placeholder;
  document.querySelector("#result-title").textContent = copy.result;
  for (const [id, key] of [
    ["sign-in", "signIn"], ["sign-out", "signOut"], ["conversation-title", "conversation"], ["send", "send"],
    ["admin-title", "adminTitle"], ["admin-refresh", "adminLoad"], ["admin-more", "adminMore"]
  ]) {
    document.querySelector("#" + id).textContent = copy[key];
  }
  showStatus(state, errorCode);
  renderChat();
}

async function postJson(path, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  return fetch(path, { method: "POST", headers, body: JSON.stringify(body) });
}

function clearSession() {
  accessToken = "";
  sessionStorage.removeItem(sessionKey);
  isAdmin = false;
  adminCursor = null;
  adminState = "";
  adminPending = false;
  adminChats.replaceChildren();
  conversation.length = 0;
  chatState = "";
  accountState = "";
}

async function loadHistory() {
  pending = true;
  chatState = "loadingHistory";
  renderChat();
  try {
    const response = await fetch("/api/chats", {
      headers: { Authorization: "Bearer " + accessToken }
    });
    if (response.status === 401) {
      clearSession();
      accountState = "expired";
      return;
    }
    if (!response.ok) throw new Error("Could not load history");
    const { chats, role } = await response.json();
    conversation.splice(0, conversation.length, ...chats.flatMap((chat) => [
      { role: "user", content: chat.message },
      { role: "assistant", content: chat.response }
    ]));
    isAdmin = role === "admin";
    chatState = "";
    if (isAdmin) await loadAdminHistory(null);
  } catch {
    chatState = "historyFailed";
  } finally {
    pending = false;
    renderChat();
  }
}

async function loadAdminHistory(before) {
  if (!isAdmin || adminPending) return;
  const token = accessToken;
  adminPending = true;
  adminState = "loadingHistory";
  renderChat();
  try {
    const url = "/api/admin/chats" + (before ? "?before=" + encodeURIComponent(before) : "");
    const response = await fetch(url, { headers: { Authorization: "Bearer " + token } });
    if (token !== accessToken) return;
    if (!response.ok) throw new Error("Could not load administrator history");
    const { chats, nextCursor } = await response.json();
    if (token !== accessToken) return;
    if (!before) adminChats.replaceChildren();
    for (const chat of chats) {
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = "#" + chat.id + " · " + chat.user_id + " · " + chat.created_at;
      const message = document.createElement("p");
      message.textContent = chat.message;
      const reply = document.createElement("p");
      reply.textContent = "AI: " + chat.response;
      item.append(heading, message, reply);
      adminChats.append(item);
    }
    adminCursor = nextCursor;
    adminState = chats.length || before ? "" : "adminEmpty";
  } catch {
    if (token === accessToken) adminState = "historyFailed";
  } finally {
    if (token === accessToken) {
      adminPending = false;
      renderChat();
    }
  }
}

adminRefresh.addEventListener("click", () => loadAdminHistory(null));
adminMore.addEventListener("click", () => loadAdminHistory(adminCursor));

signOut.addEventListener("click", () => {
  clearSession();
  transcript.value = "";
  result.textContent = "{}";
  renderChat();
});

send.addEventListener("click", async () => {
  const message = transcript.value.trim();
  if (!accessToken || pending || recording || !message) return;
  const history = conversation.slice(-12).map(({ role, content }) => ({
    role, content: content.slice(0, 8000)
  }));
  conversation.push({ role: "user", content: message });
  pending = true;
  chatState = "sending";
  renderChat();
  try {
    const response = await postJson("/api/chat", { message, history }, accessToken);
    if (response.status === 401) {
      clearSession();
      accountState = "expired";
      return;
    }
    if (!response.ok) throw new Error("Chat failed");
    const { reply } = await response.json();
    if (typeof reply !== "string" || !reply.trim()) throw new Error("Missing reply");
    conversation.push({ role: "assistant", content: reply });
    if (transcript.value.trim() === message) transcript.value = "";
    chatState = "";
  } catch {
    conversation.pop();
    chatState = "chatFailed";
  } finally {
    pending = false;
    renderChat();
  }
});

transcript.addEventListener("input", renderChat);
language.addEventListener("change", updateLanguage);
if (sessionStorage.getItem("speech.language") === "en-US") language.value = "en-US";
updateLanguage();
if (accessToken) loadHistory();

function setRecording(active) {
  recording = active;
  start.disabled = active;
  language.disabled = active;
  renderChat();
}

if (!SpeechRecognition) {
  start.disabled = true;
} else {
  const recognition = new SpeechRecognition();

  start.addEventListener("click", () => {
    setRecording(true);
    transcript.value = "";
    result.textContent = "{}";
    recognition.lang = language.value;
    showStatus("starting");
    try {
      recognition.start();
    } catch {
      setRecording(false);
      showStatus("failed", "start");
    }
  });

  recognition.addEventListener("start", () => showStatus("listening"));
  recognition.addEventListener("result", (event) => {
    const { transcript: text, confidence } = event.results[event.resultIndex][0];
    transcript.value = text.slice(0, 4000);
    result.textContent = JSON.stringify({ transcript: text, confidence }, null, 2);
    showStatus("done");
  });
  recognition.addEventListener("error", (event) => showStatus("failed", event.error));
  recognition.addEventListener("end", () => {
    setRecording(false);
    if (state === "listening" || state === "starting") {
      showStatus("empty");
    }
  });
}
