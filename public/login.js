const form = document.querySelector("#login");
const button = document.querySelector("#submit");
const status = document.querySelector("#login-status");
const language = document.querySelector("#language");
const languageKey = "speech.language";
const switchMode = document.querySelector("#switch-mode");

const translations = {
  "zh-CN": {
    title: "登录语音助手",
    description: "登录后即可与 AI 对话，或查看之前的聊天记录。",
    language: "语言",
    back: "返回语音页",
    email: "邮箱",
    password: "密码",
    submit: "登录",
    pending: "正在登录……",
    invalid: "登录失败，请检查邮箱和密码。",
    unavailable: "暂时无法登录，请稍后再试。",
    register: "创建账号",
    registerDescription: "用邮箱注册，密码至少 8 个字符。",
    backToLogin: "返回登录",
    registering: "正在注册……",
    registered: "注册请求已处理。如果收到确认邮件，请先确认邮箱，再登录。",
    registeredReady: "注册成功，请登录。",
    registrationInvalid: "请检查邮箱格式，并选择符合要求的密码。",
    registrationUnavailable: "暂时无法注册，请稍后再试。",
    rateLimited: "操作过于频繁，请稍后再试。"
  },
  "en-US": {
    title: "Sign in to your voice assistant",
    description: "Sign in to chat with AI and see your previous conversations.",
    language: "Language",
    back: "Back to voice chat",
    email: "Email",
    password: "Password",
    submit: "Sign in",
    pending: "Signing in…",
    invalid: "Sign-in failed. Check your email and password.",
    unavailable: "Sign-in is unavailable. Try again in a moment.",
    register: "Create an account",
    registerDescription: "Sign up with your email and a password of at least 8 characters.",
    backToLogin: "Back to sign in",
    registering: "Creating your account…",
    registered: "Registration request processed. If you receive a confirmation email, verify your address before signing in.",
    registeredReady: "Account created. Please sign in.",
    registrationInvalid: "Check your email address and choose a password that meets the requirements.",
    registrationUnavailable: "Registration is unavailable. Try again in a moment.",
    rateLimited: "Too many attempts. Try again in a moment."
  }
};

let state = "";
let registering = false;

function render() {
  const copy = translations[language.value];
  document.documentElement.lang = language.value;
  document.title = registering ? copy.register : copy.title;
  language.setAttribute("aria-label", copy.language);
  document.querySelector("#login-title").textContent = document.title;
  document.querySelector("#login-description").textContent = registering ? copy.registerDescription : copy.description;
  document.querySelector("#back").textContent = copy.back;
  document.querySelector("#email-label").textContent = copy.email;
  document.querySelector("#password-label").textContent = copy.password;
  button.textContent = registering ? copy.register : copy.submit;
  button.disabled = state === "pending";
  switchMode.disabled = button.disabled;
  switchMode.textContent = registering ? copy.backToLogin : copy.register;
  form.elements.password.autocomplete = registering ? "new-password" : "current-password";
  form.elements.password.minLength = registering ? 8 : 0;
  status.textContent = copy[state === "pending" && registering ? "registering" : state] ?? "";
}

switchMode.addEventListener("click", () => {
  registering = !registering;
  state = "";
  form.elements.password.value = "";
  render();
  form.elements.email.focus();
});

language.value = sessionStorage.getItem(languageKey) === "en-US" ? "en-US" : "zh-CN";
language.addEventListener("change", () => {
  sessionStorage.setItem(languageKey, language.value);
  render();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state === "pending") return;
  state = "pending";
  render();

  const { email, password } = form.elements;
  try {
    const response = await fetch(registering ? "/api/register" : "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.value.trim(), password: password.value })
    });
    if (registering) {
      if (response.ok) {
        const { canSignIn } = await response.json();
        registering = false;
        password.value = "";
        state = canSignIn ? "registeredReady" : "registered";
      } else if (response.status === 400) {
        state = "registrationInvalid";
      } else {
        state = response.status === 429 ? "rateLimited" : "registrationUnavailable";
      }
      return;
    }
    if (response.status === 401) {
      state = "invalid";
      return;
    }
    if (!response.ok) throw new Error("Sign-in failed");
    const { access_token: token } = await response.json();
    if (typeof token !== "string" || !token) throw new Error("Missing access token");
    sessionStorage.setItem("speech.accessToken", token);
    password.value = "";
    window.location.replace("/speech.html");
  } catch {
    state = registering ? "registrationUnavailable" : "unavailable";
  } finally {
    render();
  }
});

render();
