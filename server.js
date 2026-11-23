const express = require("express");
const cors = require("cors");
const path = require("node:path");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Check environment variables
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  console.error("Missing Supabase environment variables");
  process.exit(1);
}

// Connect to Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// API 1: Check backend status
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "AI Assistant backend is running"
  });
});

// API 2: Check Supabase database connection
app.get("/api/database", async (req, res) => {
  try {
    const { error } = await supabase
      .from("chat_history")
      .select("id")
      .limit(1);

    if (error) {
      return res.status(500).json({
        status: "error",
        message: error.message
      });
    }

    res.json({
      status: "ok",
      message: "Supabase database API is accessible"
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});
// API 3: User login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: "error",
        message: "Email and password are required"
      });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return res.status(401).json({
        status: "error",
        message: "Invalid email or password"
      });
    }

    res.json({
      status: "ok",
      message: "Login successful",
      user_id: data.user.id,
      access_token: data.session.access_token
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Internal server error"
    });
  }
});
async function requireAuth(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return res.status(401).json({ message: "Invalid access token" });
  }

  req.auth = {
    token,
    userId: data.user.id,
    role: data.user.app_metadata?.role === "admin" ? "admin" : "user"
  };
  next();
}

function requireAdmin(req, res, next) {
  if (req.auth.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

app.get("/api/admin/status", requireAuth, requireAdmin, (req, res) => {
  res.json({
    status: "ok",
    role: req.auth.role,
    qwenConfigured: Boolean(process.env.DASHSCOPE_API_KEY && process.env.DASHSCOPE_BASE_URL)
  });
});

function chatHistory(token) {
  const userSupabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY,
    {
      global: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    }
  );

  return userSupabase.from("chat_history");
}

// API 4: Get logged-in user's chat history
app.get("/api/chats", requireAuth, async (req, res) => {
  const { token, userId } = req.auth;
  const { data, error } = await chatHistory(token)
    .select("*")
    .eq("user_id", userId);

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  res.json({ status: "ok", chats: data });
});

app.post("/api/chats", requireAuth, async (req, res) => {
  const { message, response } = req.body ?? {};
  if (typeof message !== "string" || !message.trim() ||
      typeof response !== "string" || !response.trim()) {
    return res.status(400).json({ message: "Message and response are required" });
  }

  const { token, userId } = req.auth;
  const { data, error } = await chatHistory(token)
    .insert({ user_id: userId, message: message.trim(), response: response.trim() })
    .select()
    .single();
  if (error) {
    return res.status(500).json({ message: error.message });
  }
  return res.status(201).json({ status: "ok", chat: data });
});

function validateChatId(req, res, next) {
  const id = req.params.id;
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
    return res.status(400).json({ message: "Invalid chat ID" });
  }
  next();
}

app.patch("/api/chats/:id", requireAuth, validateChatId, async (req, res) => {
  const { message } = req.body ?? {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ message: "Message is required" });
  }

  const { token, userId } = req.auth;
  const { data, error } = await chatHistory(token)
    .update({ message: message.trim() })
    .eq("id", req.params.id)
    .eq("user_id", userId)
    .select()
    .maybeSingle();
  if (error) {
    return res.status(500).json({ message: error.message });
  }
  if (!data) {
    return res.status(404).json({ message: "Chat not found" });
  }
  return res.json({ status: "ok", chat: data });
});

app.delete("/api/chats/:id", requireAuth, validateChatId, async (req, res) => {
  const { token, userId } = req.auth;
  const { data, error } = await chatHistory(token)
    .delete()
    .eq("id", req.params.id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  if (error) {
    return res.status(500).json({ message: error.message });
  }
  if (!data) {
    return res.status(404).json({ message: "Chat not found" });
  }
  return res.status(204).end();
});

app.post("/api/chat", requireAuth, async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 4000) {
    return res.status(400).json({ message: "Message must contain 1 to 4000 characters" });
  }

  const history = req.body.history ?? [];
  if (!Array.isArray(history) || history.length > 12 || history.length % 2 !== 0 ||
      history.some((turn, index) =>
        turn?.role !== (index % 2 === 0 ? "user" : "assistant") ||
        typeof turn.content !== "string" || !turn.content.trim() || turn.content.length > 8000)) {
    return res.status(400).json({ message: "Invalid conversation history" });
  }
  const messages = history.map(({ role, content }) => ({ role, content }));
  messages.push({ role: "user", content: message });

  const { DASHSCOPE_API_KEY, DASHSCOPE_BASE_URL } = process.env;
  if (!DASHSCOPE_API_KEY || !DASHSCOPE_BASE_URL) {
    return res.status(503).json({ message: "Qwen API is not configured" });
  }

  try {
    const endpoint = new URL(DASHSCOPE_BASE_URL.replace(/\/+$/, "") + "/chat/completions");
    if (endpoint.protocol !== "https:") {
      return res.status(503).json({ message: "Qwen API URL must use HTTPS" });
    }
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${DASHSCOPE_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "qwen-plus",
        messages,
        max_tokens: 1024
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (response.status === 429) {
      return res.status(429).json({ message: "Qwen API rate limit reached" });
    }
    if (!response.ok) {
      console.error("Qwen API returned HTTP", response.status);
      return res.status(502).json({ message: "Qwen rejected the upstream request" });
    }

    const completion = await response.json();
    const reply = completion?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({ message: "Qwen returned no text reply" });
    }
    return res.json({ model: completion.model ?? "qwen-plus", reply });
  } catch (error) {
    if (error.name === "TimeoutError") {
      return res.status(504).json({ message: "Qwen request timed out" });
    }
    return res.status(502).json({ message: "Qwen request failed" });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
