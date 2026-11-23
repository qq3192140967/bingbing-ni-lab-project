const start = document.querySelector("#start");
const status = document.querySelector("#status");
const transcript = document.querySelector("#transcript");
const result = document.querySelector("#result");
const language = document.querySelector("#language");
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const translations = {
  "zh-CN": {
    title: "语音转文字",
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
    email: "邮箱",
    password: "密码",
    signIn: "登录",
    signOut: "退出登录",
    signedIn: "已登录",
    loginFailed: "登录失败，请检查邮箱、密码或服务连接。",
    conversation: "AI 对话",
    send: "发送给 AI",
    sending: "AI 正在回复……",
    chatFailed: "发送失败，请稍后重试。",
    expired: "登录已失效，请重新登录后发送。",
    user: "你",
    unsupported: "此浏览器不支持语音识别，请尝试桌面版 Chrome。"
  },
  "en-US": {
    title: "Speech to text",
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
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    signOut: "Sign out",
    signedIn: "Signed in",
    loginFailed: "Sign-in failed. Check your email, password, or connection.",
    conversation: "AI conversation",
    send: "Send to AI",
    sending: "AI is responding…",
    chatFailed: "Could not send the message. Try again.",
    expired: "Your session expired. Sign in again to send.",
    user: "You",
    unsupported: "This browser does not support speech recognition. Try desktop Chrome."
  }
};

let state = SpeechRecognition ? "idle" : "unsupported";
let errorCode = "";
const login = document.querySelector("#login");
const signIn = document.querySelector("#sign-in");
const signOut = document.querySelector("#sign-out");
const send = document.querySelector("#send");
const messages = document.querySelector("#messages");
const accountStatus = document.querySelector("#account-status");
const chatStatus = document.querySelector("#chat-status");
let accessToken = "";
let chatState = "";
let accountState = "";
let pending = false;
let recording = false;
const conversation = [];

function renderChat() {
  const copy = translations[language.value];
  login.hidden = Boolean(accessToken);
  signOut.hidden = !accessToken;
  signOut.disabled = pending;
  send.disabled = !accessToken || pending || recording || !transcript.value.trim();
  accountStatus.hidden = !accountState;
  accountStatus.textContent = copy[accountState] ?? "";
  chatStatus.textContent = copy[chatState] ?? "";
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
  document.title = copy.title;
  document.querySelector("#title").textContent = copy.title;
  document.querySelector("#language-label").textContent = copy.language;
  start.textContent = copy.start;
  document.querySelector("#transcript-label").textContent = copy.transcript;
  transcript.placeholder = copy.placeholder;
  document.querySelector("#result-title").textContent = copy.result;
  for (const [id, key] of [
    ["account-title", "account"], ["email-label", "email"], ["password-label", "password"],
    ["sign-in", "signIn"], ["sign-out", "signOut"], ["conversation-title", "conversation"], ["send", "send"]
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

login.addEventListener("submit", async (event) => {
  event.preventDefault();
  signIn.disabled = true;
  try {
    const fields = new FormData(login);
    const response = await postJson("/api/login", {
      email: fields.get("email").trim(),
      password: fields.get("password")
    });
    if (!response.ok) throw new Error("Login failed");
    const data = await response.json();
    if (!data.access_token) throw new Error("Missing access token");
    accessToken = data.access_token;
    accountState = "signedIn";
  } catch {
    accountState = "loginFailed";
  } finally {
    login.elements.password.value = "";
    signIn.disabled = false;
    renderChat();
  }
});

signOut.addEventListener("click", () => {
  accessToken = "";
  accountState = "";
  chatState = "";
  conversation.length = 0;
  transcript.value = "";
  result.textContent = "{}";
  renderChat();
});

send.addEventListener("click", async () => {
  const message = transcript.value.trim();
  if (!accessToken || pending || recording || !message) return;
  const history = conversation.slice(-12);
  conversation.push({ role: "user", content: message });
  pending = true;
  chatState = "sending";
  renderChat();
  try {
    const response = await postJson("/api/chat", { message, history }, accessToken);
    if (response.status === 401) {
      accessToken = "";
      accountState = "expired";
      conversation.length = 0;
      chatState = "";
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
updateLanguage();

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
