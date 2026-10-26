const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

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
// API 4: Get logged-in user's chat history
app.get("/api/chats", async (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  const { data: userData, error: authError } =
    await supabase.auth.getUser(token);

  if (authError || !userData.user) {
    return res.status(401).json({ message: "Invalid access token" });
  }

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

  const { data, error } = await userSupabase
    .from("chat_history")
    .select("*")
    .eq("user_id", userData.user.id);

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  res.json({ status: "ok", chats: data });
});
// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});