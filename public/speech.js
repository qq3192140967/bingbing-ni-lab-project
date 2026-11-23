const start = document.querySelector("#start");
const status = document.querySelector("#status");
const transcript = document.querySelector("#transcript");
const result = document.querySelector("#result");
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  start.disabled = true;
  status.textContent = "此浏览器不支持语音识别，请尝试桌面版 Chrome。";
} else {
  const recognition = new SpeechRecognition();
  recognition.lang = "zh-CN";

  start.addEventListener("click", () => {
    start.disabled = true;
    transcript.value = "";
    result.textContent = "";
    status.textContent = "正在启动麦克风……";
    try {
      recognition.start();
    } catch {
      start.disabled = false;
      status.textContent = "无法启动语音识别。";
    }
  });

  recognition.addEventListener("start", () => {
    status.textContent = "正在听，请说中文。";
  });
  recognition.addEventListener("result", (event) => {
    const { transcript: text, confidence } = event.results[event.resultIndex][0];
    transcript.value = text;
    result.textContent = JSON.stringify({ transcript: text, confidence }, null, 2);
    status.textContent = "识别完成。";
  });
  recognition.addEventListener("error", (event) => {
    status.textContent = `语音识别失败（${event.error}）。`;
  });
  recognition.addEventListener("end", () => {
    start.disabled = false;
    if (status.textContent === "正在听，请说中文。") {
      status.textContent = "未收到语音识别结果，请再试一次。";
    }
  });
}
