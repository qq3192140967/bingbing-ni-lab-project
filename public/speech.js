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
    interviewTitle: "英语实习面试练习",
    interviewStart: "开始英语面试练习",
    interviewExit: "返回 AI 对话",
    interviewFirst: "第 1 题，共 2 题。请用英语回答。",
    interviewSecond: "第 2 题，共 2 题。请用英语回答追问。",
    interviewDone: "面试结束。请查看下面的改进建议。",
    interviewSend: "提交回答",
    interviewIdle: "点击录音后请用英语回答。",
    interviewListening: "正在听，请用英语回答。",
    send: "发送给 AI",
    sending: "AI 正在回复……",
    chatFailed: "发送失败，请稍后重试。",
    loadingHistory: "正在加载聊天记录……",
    historyFailed: "无法加载聊天记录，请刷新再试。",
    editMessage: "编辑消息",
    deleteExchange: "删除对话",
    editPrompt: "修改你保存的消息，原 AI 回复会保留。",
    deletePrompt: "确定删除这条消息及其 AI 回复吗？",
    historyChangeFailed: "无法更新聊天记录，请稍后再试。",
    historyEdited: "已更新保存的消息。",
    historyDeleted: "已删除这轮对话。",
    dictionaryTitle: "英文词典",
    dictionaryWord: "英文单词",
    dictionarySubmit: "查词",
    dictionaryLoading: "正在查询……",
    dictionaryInvalid: "请输入一个英文单词。",
    dictionaryNotFound: "没有找到这个单词，请检查拼写。",
    dictionaryFailed: "词典暂时无法访问，请稍后再试。",
    realtimeConnected: "聊天记录实时更新已连接。",
    realtimeUnavailable: "实时更新暂不可用，可以手动刷新查看记录。",
    adminTitle: "聊天记录（按用户）",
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
    interviewTitle: "English internship interview practice",
    interviewStart: "Start English interview practice",
    interviewExit: "Return to AI chat",
    interviewFirst: "Question 1 of 2. Answer in English.",
    interviewSecond: "Question 2 of 2. Answer the follow-up in English.",
    interviewDone: "Interview complete. Review the feedback below.",
    interviewSend: "Submit answer",
    interviewIdle: "Start recording and answer in English.",
    interviewListening: "Listening. Answer in English.",
    send: "Send to AI",
    sending: "AI is responding…",
    chatFailed: "Could not send the message. Try again.",
    loadingHistory: "Loading chat history…",
    historyFailed: "Could not load chat history. Refresh to try again.",
    editMessage: "Edit message",
    deleteExchange: "Delete exchange",
    editPrompt: "Edit your saved message. The original AI reply will be kept.",
    deletePrompt: "Delete this message and its AI reply?",
    historyChangeFailed: "Could not update chat history. Try again.",
    historyEdited: "Saved message updated.",
    historyDeleted: "Exchange deleted.",
    dictionaryTitle: "English dictionary",
    dictionaryWord: "English word",
    dictionarySubmit: "Look up",
    dictionaryLoading: "Looking up the word…",
    dictionaryInvalid: "Enter one English word.",
    dictionaryNotFound: "Word not found. Check the spelling.",
    dictionaryFailed: "The dictionary is temporarily unavailable. Try again.",
    realtimeConnected: "Live chat history updates are connected.",
    realtimeUnavailable: "Live updates are unavailable. Refresh to check for changes.",
    adminTitle: "Chat history by user",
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
const realtimeStatus = document.querySelector("#realtime-status");
const chatStatus = document.querySelector("#chat-status");
const sessionKey = "speech.accessToken";
let accessToken = sessionStorage.getItem(sessionKey) ?? "";
let isAdmin = false;
let adminCursor = null;
let adminState = "";
let adminPending = false;
const adminChats = document.querySelector("#admin-chats");
const adminGroups = new Map();
const adminRefresh = document.querySelector("#admin-refresh");
const adminMore = document.querySelector("#admin-more");
const dictionaryForm = document.querySelector("#dictionary-form");
const dictionaryWord = document.querySelector("#dictionary-word");
const dictionarySubmit = document.querySelector("#dictionary-submit");
const dictionaryStatus = document.querySelector("#dictionary-status");
const dictionaryResult = document.querySelector("#dictionary-result");
let dictionaryState = "";
let chatState = "";
let accountState = "";
let pending = false;
let recording = false;
let realtimeClient = null;
let realtimeTopic = "";
let realtimeState = "";
let historyDirty = false;
let historyTimer;
const conversation = [];
const interviewToggle = document.querySelector("#interview-toggle");
const interviewStatus = document.querySelector("#interview-status");
const openingQuestion = "Tell me about a project you worked on and what you contributed.";
let interview = null;

function chatTimeFormat() {
  return new Intl.DateTimeFormat(language.value, {
    year: "numeric", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", second: "2-digit", timeZoneName: "short"
  });
}

function appendChatTime(item, createdAt, formatter) {
  if (typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt))) return;
  const time = document.createElement("time");
  time.dateTime = createdAt;
  time.title = createdAt;
  time.textContent = formatter.format(new Date(createdAt));
  item.append(time);
}

function renderChat() {
  const copy = translations[language.value];
  signIn.hidden = Boolean(accessToken);
  document.querySelector("#account-title").textContent = accessToken ? copy.signedIn : copy.account;
  signOut.hidden = !accessToken;
  signOut.disabled = pending || recording;
  const interviewComplete = interview?.length === 4;
  interviewToggle.hidden = !accessToken;
  interviewToggle.disabled = pending || recording;
  interviewToggle.textContent = interview ? copy.interviewExit : copy.interviewStart;
  interviewStatus.hidden = !interview;
  interviewStatus.textContent = !interview ? "" : interviewComplete ? copy.interviewDone
    : interview.length < 2 ? copy.interviewFirst : copy.interviewSecond;
  document.querySelector("#conversation-title").textContent = interview ? copy.interviewTitle : copy.conversation;
  send.textContent = interview ? copy.interviewSend : copy.send;
  send.disabled = !accessToken || pending || recording || interviewComplete || !transcript.value.trim();
  start.disabled = !SpeechRecognition || recording || interviewComplete;
  accountStatus.hidden = !accountState;
  accountStatus.textContent = copy[accountState] ?? "";
  realtimeStatus.hidden = !realtimeState;
  realtimeStatus.textContent = copy[realtimeState] ?? "";
  chatStatus.textContent = copy[chatState] ?? "";
  document.querySelector("#admin-history").hidden = !isAdmin;
  document.querySelector("#admin-status").textContent = copy[adminState] ?? "";
  adminRefresh.disabled = pending || adminPending;
  adminMore.disabled = pending || adminPending;
  adminMore.hidden = !adminCursor;
  const visibleMessages = interview
    ? [{ role: "assistant", content: openingQuestion }, ...interview]
    : conversation;
  const timeFormat = chatTimeFormat();
  messages.replaceChildren(...visibleMessages.map(({ role, content, createdAt, chatId }, index) => {
    const item = document.createElement("li");
    item.dataset.role = role;
    const label = document.createElement("strong");
    label.textContent = role === "user" ? copy.user : "AI";
    const text = document.createElement("p");
    text.textContent = content;
    item.append(label);
    appendChatTime(item, createdAt, timeFormat);
    item.append(text);
    if (!interview && accessToken && role === "user" && chatId != null) {
      const actions = document.createElement("div");
      actions.className = "chat-record-actions";
      for (const [key, method] of [["editMessage", "PATCH"], ["deleteExchange", "DELETE"]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = copy[key];
        button.disabled = pending || recording;
        button.addEventListener("click", () => changeSavedChat(index, method));
        actions.append(button);
      }
      item.append(actions);
    }
    return item;
  }));
}

function showStatus(nextState, code = "") {
  state = nextState;
  errorCode = code;
  const key = interview && state === "idle" ? "interviewIdle"
    : interview && state === "listening" ? "interviewListening" : state;
  const message = translations[language.value][key];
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
    ["sign-in", "signIn"], ["sign-out", "signOut"],
    ["admin-title", "adminTitle"], ["admin-refresh", "adminLoad"], ["admin-more", "adminMore"],
    ["dictionary-title", "dictionaryTitle"], ["dictionary-label", "dictionaryWord"],
    ["dictionary-submit", "dictionarySubmit"]
  ]) {
    document.querySelector("#" + id).textContent = copy[key];
  }
  showStatus(state, errorCode);
  dictionaryStatus.textContent = copy[dictionaryState] ?? "";
  const timeFormat = chatTimeFormat();
  for (const time of adminChats.querySelectorAll("time")) {
    time.textContent = timeFormat.format(new Date(time.dateTime));
  }
  renderChat();
}

async function postJson(path, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  return fetch(path, { method: "POST", headers, body: JSON.stringify(body) });
}

async function changeSavedChat(index, method) {
  const entry = conversation[index];
  if (!accessToken || pending || recording || interview || entry?.chatId == null) return;
  const copy = translations[language.value];
  const editing = method === "PATCH";
  let message;
  if (editing) {
    message = window.prompt(copy.editPrompt, entry.content)?.trim();
    if (!message || message === entry.content) return;
  } else if (!window.confirm(copy.deletePrompt)) {
    return;
  }

  pending = true;
  chatState = "";
  renderChat();
  try {
    const headers = { Authorization: "Bearer " + accessToken };
    const options = { method, headers };
    if (editing) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify({ message });
    }
    const response = await fetch("/api/chats/" + encodeURIComponent(entry.chatId), options);
    if (response.status === 401) {
      clearSession();
      accountState = "expired";
      return;
    }
    if (!response.ok) throw new Error("Could not update chat history");
    if (editing) entry.content = message;
    else conversation.splice(index, 2);
    chatState = editing ? "historyEdited" : "historyDeleted";
  } catch {
    chatState = "historyChangeFailed";
  } finally {
    pending = false;
    renderChat();
    scheduleHistoryRefresh();
  }
}

function clearSession() {
  accessToken = "";
  sessionStorage.removeItem(sessionKey);
  isAdmin = false;
  adminCursor = null;
  adminState = "";
  adminPending = false;
  adminGroups.clear();
  adminChats.replaceChildren();
  conversation.length = 0;
  interview = null;
  chatState = "";
  accountState = "";
  stopHistoryUpdates();
  historyDirty = false;
  clearTimeout(historyTimer);
  historyTimer = undefined;
}

function stopHistoryUpdates() {
  const client = realtimeClient;
  realtimeClient = null;
  realtimeTopic = "";
  realtimeState = "";
  if (client) void client.removeAllChannels().catch(() => {});
}

function scheduleHistoryRefresh() {
  if (!historyDirty || pending || adminPending || !accessToken || historyTimer !== undefined) return;
  historyTimer = setTimeout(() => {
    historyTimer = undefined;
    if (pending || adminPending || !accessToken) return;
    historyDirty = false;
    void loadHistory(true);
  }, 200);
}

function subscribeToHistory(config) {
  const topic = config?.topic ?? "";
  if (realtimeClient && topic === realtimeTopic) return;
  stopHistoryUpdates();
  if (!config || !window.supabase) {
    realtimeState = "realtimeUnavailable";
    return;
  }
  try {
    const token = accessToken;
    const client = window.supabase.createClient(config.url, config.key, { accessToken: async () => token });
    realtimeClient = client;
    realtimeTopic = topic;
    const refresh = () => {
      if (realtimeClient !== client) return;
      historyDirty = true;
      scheduleHistoryRefresh();
    };
    client.channel(topic, { config: { private: true } })
      .on("broadcast", { event: "chat-history-changed" }, refresh)
      .subscribe((status) => {
        if (realtimeClient !== client) return;
        realtimeState = status === "SUBSCRIBED" ? "realtimeConnected" : "realtimeUnavailable";
        if (status === "SUBSCRIBED") refresh();
        renderChat();
      });
  } catch {
    stopHistoryUpdates();
    realtimeState = "realtimeUnavailable";
  }
}

async function loadHistory(background = false) {
  pending = true;
  if (!background) chatState = "loadingHistory";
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
    const { chats, role, realtime } = await response.json();
    conversation.splice(0, conversation.length, ...chats.flatMap((chat) => [
      { role: "user", content: chat.message, createdAt: chat.created_at, chatId: chat.id },
      { role: "assistant", content: chat.response }
    ]));
    isAdmin = role === "admin";
    if (!background || chatState === "historyFailed") chatState = "";
    subscribeToHistory(realtime);
    if (isAdmin) await loadAdminHistory(null);
  } catch {
    chatState = "historyFailed";
  } finally {
    pending = false;
    renderChat();
    scheduleHistoryRefresh();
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
    const expandedUsers = new Set();
    if (!before) {
      for (const [userId, records] of adminGroups) {
        if (records.parentElement.open) expandedUsers.add(userId);
      }
      adminGroups.clear();
      adminChats.replaceChildren();
    }
    const timeFormat = chatTimeFormat();
    for (const chat of chats) {
      let records = adminGroups.get(chat.user_id);
      if (!records) {
        const group = document.createElement("li");
        const details = document.createElement("details");
        details.open = expandedUsers.has(chat.user_id);
        const summary = document.createElement("summary");
        summary.textContent = chat.user_id;
        records = document.createElement("ul");
        records.className = "admin-records";
        details.append(summary, records);
        group.append(details);
        adminChats.append(group);
        adminGroups.set(chat.user_id, records);
      }
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = "#" + chat.id;
      const message = document.createElement("p");
      message.textContent = chat.message;
      const reply = document.createElement("p");
      reply.textContent = "AI: " + chat.response;
      item.append(heading);
      appendChatTime(item, chat.created_at, timeFormat);
      item.append(message, reply);
      records.append(item);
    }
    adminCursor = nextCursor;
    adminState = chats.length || before ? "" : "adminEmpty";
  } catch {
    if (token === accessToken) adminState = "historyFailed";
  } finally {
    if (token === accessToken) {
      adminPending = false;
      renderChat();
      scheduleHistoryRefresh();
    }
  }
}

adminRefresh.addEventListener("click", () => loadAdminHistory(null));
adminMore.addEventListener("click", () => loadAdminHistory(adminCursor));

interviewToggle.addEventListener("click", () => {
  if (!accessToken || pending || recording) return;
  interview = interview ? null : [];
  transcript.value = "";
  result.textContent = "{}";
  chatState = "";
  showStatus(SpeechRecognition ? "idle" : "unsupported");
  renderChat();
});

signOut.addEventListener("click", () => {
  clearSession();
  transcript.value = "";
  result.textContent = "{}";
  showStatus(SpeechRecognition ? "idle" : "unsupported");
  renderChat();
});

send.addEventListener("click", async () => {
  const message = transcript.value.trim();
  if (!accessToken || pending || recording || !message || interview?.length === 4) return;
  const turns = interview ?? conversation;
  const history = turns.slice(-12).map(({ role, content }) => ({
    role, content: content.slice(0, 8000)
  }));
  const body = { message, history };
  if (interview) body.interviewRound = history.length / 2 + 1;
  const answer = { role: "user", content: message };
  turns.push(answer);
  pending = true;
  chatState = "sending";
  renderChat();
  try {
    const response = await postJson("/api/chat", body, accessToken);
    if (response.status === 401) {
      clearSession();
      showStatus(SpeechRecognition ? "idle" : "unsupported");
      accountState = "expired";
      return;
    }
    if (!response.ok) throw new Error("Chat failed");
    const { id, reply, created_at } = await response.json();
    if (typeof reply !== "string" || !reply.trim()) throw new Error("Missing reply");
    answer.createdAt = created_at;
    answer.chatId = id;
    const replyTurn = { role: "assistant", content: reply };
    turns.push(replyTurn);
    if (interview) conversation.push(answer, replyTurn);
    if (transcript.value.trim() === message) transcript.value = "";
    chatState = "";
  } catch {
    turns.pop();
    chatState = "chatFailed";
  } finally {
    pending = false;
    renderChat();
    scheduleHistoryRefresh();
  }
});

function showDictionaryStatus(nextState) {
  dictionaryState = nextState;
  dictionaryStatus.textContent = translations[language.value][nextState] ?? "";
}

dictionaryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (dictionarySubmit.disabled) return;
  dictionaryResult.hidden = true;
  dictionarySubmit.disabled = true;
  showDictionaryStatus("dictionaryLoading");
  try {
    const params = new URLSearchParams({ word: dictionaryWord.value.trim() });
    const response = await fetch("/api/dictionary?" + params);
    if (response.status === 400 || response.status === 404) {
      showDictionaryStatus(response.status === 400 ? "dictionaryInvalid" : "dictionaryNotFound");
      return;
    }
    if (!response.ok) throw new Error("Dictionary lookup failed");
    const { word, definitions, source } = await response.json();
    document.querySelector("#dictionary-found").textContent = word;
    const sourceLink = document.querySelector("#dictionary-source");
    sourceLink.href = source === "datamuse" ? "https://www.datamuse.com/api/" : "https://dictionaryapi.dev/";
    sourceLink.textContent = source === "datamuse" ? "Datamuse API" : "Free Dictionary API";
    document.querySelector("#dictionary-definitions").replaceChildren(
      ...definitions.map(({ partOfSpeech, definition, example }) => {
        const item = document.createElement("li");
        item.textContent = partOfSpeech ? partOfSpeech + " — " + definition : definition;
        if (example) {
          const sample = document.createElement("p");
          sample.textContent = example;
          item.append(sample);
        }
        return item;
      })
    );
    dictionaryResult.hidden = false;
    showDictionaryStatus("");
  } catch {
    showDictionaryStatus("dictionaryFailed");
  } finally {
    dictionarySubmit.disabled = false;
  }
});

transcript.addEventListener("input", renderChat);
language.addEventListener("change", updateLanguage);
if (sessionStorage.getItem("speech.language") === "en-US") language.value = "en-US";
updateLanguage();
if (accessToken) loadHistory();

function setRecording(active) {
  recording = active;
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
    recognition.lang = interview ? "en-US" : language.value;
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
