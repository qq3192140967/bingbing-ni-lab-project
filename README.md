# AI Voice Assistant / AI 语音助手

[English](#english) · [简体中文](#简体中文) · [API Reference / API 参考](#api-reference) · [Database Setup / 数据库配置](#database-setup)

## English

This web app lets users speak or type a message, review the transcript, and get a text reply from Qwen. The app supports Simplified Chinese and English in its interface and speech recognition settings.

- **Conversation** — Edit the transcript before sending, continue a conversation across multiple turns, or start a new one.
- **English interview practice** — After signing in, start an internship interview, answer two questions by voice or keyboard, and review one improvement suggestion and an example sentence. Both exchanges appear in chat history.
- **English dictionary** — Look up an unfamiliar word and see its meaning, part of speech, and an example when available.
- **Accounts** — Register and sign in with email and password. When email confirmation is enabled in Supabase, verify your address before signing in.
- **History** — Signed-in users can view their own saved exchanges. The REST API also supports adding, editing, and deleting their own records. With Supabase Realtime configured, connected user and admin pages refresh automatically.
- **Administration** — Administrators can expand chat history grouped by user ID, load more records, and check whether Qwen credentials are configured.

### Architecture and roles

The browser uses the Web Speech API for transcription and sends text to the Node.js/Express backend. Express serves the web pages, validates Supabase access tokens, calls the DashScope OpenAI-compatible API with `qwen-plus`, and saves exchanges in the Supabase PostgreSQL `chat_history` table. The database client passes the signed-in user's access token so row-level security policies apply to each operation.

| Role | Access |
| --- | --- |
| Visitor | Open public pages, register, and sign in. |
| Signed-in user | Chat with Qwen and manage their own history through the API. |
| Administrator | Has signed-in user access and read access to all chat records through the admin endpoint. Set `app_metadata.role` to `admin` using trusted Supabase administration tools. |

### Run locally

1. Install Node.js 22 or later and npm. Clone the repository and run `npm ci`.
2. Set up Supabase Email Auth and create the [database table and policies](#database-setup). If email confirmation is enabled, configure mail delivery for your testers.
3. Create a root-level `.env` file using the [environment variable example](#environment). Set the values for your Supabase and DashScope projects.
4. Run `node server.js` and open the [login page](http://localhost:3001/login.html). Allow microphone access in a browser with speech recognition support, or type directly into the transcript field.
5. Register or sign in, send a message, then reload the [voice assistant page](http://localhost:3001/speech.html) and check that the exchange appears in your history.

### Deployment

- GitHub repository — [bingbing-ni-lab-project](https://github.com/qq3192140967/bingbing-ni-lab-project)
- Live deployment — [AI Voice Assistant](https://bingbing-ni-lab-10.onrender.com) and [backend health check](https://bingbing-ni-lab-10.onrender.com/api/health)

Deploy the repository as a Node.js web service. Use `npm ci` to install dependencies and `npm start` to start the service. Set the environment variables in the hosting platform and use its assigned `PORT` if provided. Once deployed, verify `/api/health` from a public connection and open `/login.html` over HTTPS to test registration, sign-in, microphone access, and a saved chat.

For Render, choose **New → Blueprint** in the dashboard and connect this repository. The included `render.yaml` defines one free Node.js web service and prompts for the four Supabase and DashScope settings. Enter their values in Render. The service home page redirects to `/login.html`.

## 简体中文

这是一个网页版 AI 语音助手。用户可以说话或输入文字，检查并编辑转写结果，再获取通义千问的文字回复。界面和语音识别支持简体中文与英文。

- **对话**：发送前可编辑转写文本，支持连续多轮交流，也可以开始新对话。
- **英语面试练习**：登录后开始实习面试，用语音或键盘回答两道题，最后查看一条改进建议和一个示例句。两轮问答会保存到聊天记录。
- **英文词典**：查询不熟悉的单词，查看英文释义、词性和可用的例句。
- **账号**：支持邮箱和密码注册、登录。Supabase 开启邮箱验证时，需要先验证邮箱。
- **历史记录**：登录用户可以查看自己的历史对话，并通过 REST API 新增、修改或删除自己的记录。配置 Supabase Realtime 后，已连接的用户和管理员页面会自动更新。
- **管理员**：可以按用户 ID 展开聊天记录、加载更多记录，并检查是否已配置千问 API 凭据。

### 架构与角色

浏览器使用 Web Speech API 将语音转写为文字，并把文字发送给 Node.js/Express 后端。Express 提供网页、验证 Supabase 访问令牌、调用 DashScope 的 OpenAI 兼容接口使用 `qwen-plus`，并把对话保存到 Supabase PostgreSQL 的 `chat_history` 表。后端携带当前用户的令牌访问数据库，使行级安全策略应用于每次操作。

| 角色 | 权限 |
| --- | --- |
| 访客 | 打开公开页面、注册和登录。 |
| 登录用户 | 与千问对话，并通过 API 管理自己的历史记录。 |
| 管理员 | 拥有登录用户的权限，还可通过管理接口读取所有用户的聊天记录。通过 Supabase 的受信任管理工具将 `app_metadata.role` 设为 `admin`。 |

### 本地运行

1. 安装 Node.js 22 或更高版本及 npm。克隆仓库后运行 `npm ci`。
2. 在 Supabase 中配置邮箱认证，并创建[数据库表和权限策略](#database-setup)。如果开启邮箱验证，为测试账号配置可用的邮件投递。
3. 按[环境变量示例](#environment)在仓库根目录创建 `.env`，填入自己的 Supabase 和 DashScope 配置。
4. 运行 `node server.js`，打开[登录页](http://localhost:3001/login.html)。在支持语音识别的浏览器中允许使用麦克风，也可以直接在转写框输入文字。
5. 注册或登录后发送一条消息，刷新[语音助手页面](http://localhost:3001/speech.html)，确认历史记录中出现刚才的对话。

### 部署

- GitHub 仓库：[bingbing-ni-lab-project](https://github.com/qq3192140967/bingbing-ni-lab-project)
- 公网部署：[AI 语音助手](https://bingbing-ni-lab-10.onrender.com)与[后端健康检查](https://bingbing-ni-lab-10.onrender.com/api/health)。

将仓库部署为 Node.js Web 服务，依赖安装命令为 `npm ci`，启动命令为 `npm start`。在托管平台中配置环境变量，并使用平台提供的 `PORT`。部署后，从公网验证 `/api/health`，再通过 HTTPS 打开 `/login.html`，测试注册、登录、麦克风和聊天记录保存。

使用 Render 时，在控制台选择 **New → Blueprint** 并连接此仓库。仓库中的 `render.yaml` 定义了一个免费的 Node.js Web 服务，创建时会提示填写四项 Supabase 和 DashScope 配置。在 Render 中填入实际值即可。服务首页会跳转到 `/login.html`。

<a id="environment"></a>
## Environment Variables / 环境变量

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
DASHSCOPE_API_KEY=YOUR_DASHSCOPE_API_KEY
DASHSCOPE_BASE_URL=https://YOUR_REGIONAL_DASHSCOPE_HOST/compatible-mode/v1
PORT=3001
```

Use the Supabase project URL and publishable key. Use the regional DashScope base URL for your API key. The server appends `/chat/completions`, so provide only the HTTPS base URL. Keep real credentials in `.env` or in the hosting platform's environment settings. `PORT` defaults to `3001`.

Supabase 使用项目 URL 和公开密钥。DashScope 使用与 API 密钥所属区域对应的 HTTPS 基础地址，服务端会自动追加 `/chat/completions`。真实密钥保存在 `.env` 或托管平台的环境变量中。默认端口为 `3001`。

<a id="database-setup"></a>
## Database Setup / 数据库配置

For a new Supabase project, run the following in the SQL Editor. For an existing project, compare its schema and policies with this example first.

新建 Supabase 项目时，在 SQL Editor 中运行下列语句。已有项目请先对照检查当前表结构和权限策略。

```sql
create table public.chat_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null,
  response text not null,
  created_at timestamptz not null default now()
);

alter table public.chat_history enable row level security;
revoke all on public.chat_history from anon, authenticated;
grant select, insert, delete on public.chat_history to authenticated;
grant update (message) on public.chat_history to authenticated;

create policy "Read own chats or admin history" on public.chat_history
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
  );

create policy "Insert own chats" on public.chat_history
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Edit own chats" on public.chat_history
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Delete own chats" on public.chat_history
  for delete to authenticated
  using (user_id = (select auth.uid()));
```

### Live chat history / 聊天记录实时更新

After creating `chat_history`, run [the Realtime SQL script](supabase/chat-history-realtime.sql) in the Supabase SQL Editor. Use a Supabase publishable key (`sb_publishable_…`) for `SUPABASE_KEY`. A database trigger sends a change notification for each insert, update, or delete. The browser receives notifications on a private Supabase Realtime channel and re-fetches history through the authenticated API. The notification contains no chat text.

创建 `chat_history` 后，在 Supabase SQL Editor 中运行 [实时更新 SQL 脚本](supabase/chat-history-realtime.sql)。`SUPABASE_KEY` 使用以 `sb_publishable_` 开头的公开密钥。数据库新增、修改或删除记录时，触发器会发送变更通知。浏览器通过私有频道接收通知，再调用已验证登录身份的 API 获取记录。通知不包含聊天内容。

To test, sign in as an administrator in one browser profile and a regular user in a second. Wait for both pages to show that live updates are connected. Send a message as the regular user and check that it appears in the admin history without reloading.

测试时，用两个独立的浏览器会话分别登录管理员和普通用户，等两个页面显示实时更新已连接。用普通用户发送一条消息，确认管理员页面无需刷新就能看到新记录。

<a id="api-reference"></a>
## API Reference / API 参考

Send JSON bodies with `Content-Type: application/json`. Send the `access_token` returned by login as `Authorization: Bearer <access_token>` for signed-in and admin routes.

带请求体的接口使用 JSON，并设置 `Content-Type: application/json`。需要登录的普通和管理接口都通过 `Authorization: Bearer <access_token>` 传入登录返回的令牌。

The project integrates the [Free Dictionary API](https://dictionaryapi.dev/) as a public external API, with [Datamuse](https://www.datamuse.com/api/) as a fallback. The authenticated Express chat and history endpoints are the app's private API. DashScope generates AI responses, and Supabase provides authentication, database access, and Realtime.

项目接入 [Free Dictionary API](https://dictionaryapi.dev/) 作为外部公共 API，并使用 [Datamuse](https://www.datamuse.com/api/) 作为备用来源。Express 的聊天和历史记录接口需要登录。DashScope 生成 AI 回复，Supabase 负责认证、数据库和实时更新。

| Method and path / 方法与路径 | Access / 权限 | Usage / 用途 |
| --- | --- | --- |
| `GET /api/health` | Public / 公开 | Check whether Express is running / 检查 Express 是否在线 |
| `GET /api/dictionary?word=contribution` | Public / 公开 | Look up one English word and return up to three definitions / 查询一个英文单词，最多返回三条释义 |
| `GET /api/database` | Public / 公开 | Probe database access with the configured key / 使用当前配置的密钥检查数据库访问 |
| `POST /api/register` | Public / 公开 | Submit `email` and `password` / 提交邮箱和密码 |
| `POST /api/login` | Public / 公开 | Submit `email` and `password` to receive an access token / 提交邮箱和密码获取访问令牌 |
| `POST /api/chat` | Signed in / 已登录 | Send `message` and optional `history` to get and save a Qwen reply / 发送消息及可选上下文，获取并保存千问回复 |
| `GET /api/chats` | Signed in / 已登录 | List your saved exchanges / 查看自己的历史记录 |
| `POST /api/chats` | Signed in / 已登录 | Save a supplied `message` and `response` / 保存提交的消息和回复 |
| `PATCH /api/chats/:id` | Signed in / 已登录 | Edit the `message` of your saved exchange / 修改自己历史记录中的消息 |
| `DELETE /api/chats/:id` | Signed in / 已登录 | Delete your saved exchange / 删除自己的历史记录 |
| `GET /api/admin/status` | Admin / 管理员 | Check admin access and Qwen configuration / 检查管理员访问权限和千问配置 |
| `GET /api/admin/chats` | Admin / 管理员 | List records across users, using `?before=<nextCursor>` for the next page / 分页读取所有用户的记录，使用游标请求下一页 |

### Example requests / 请求示例

Use a new test email for registration. Confirm it if required, then copy `access_token` from the login response into the chat request.

注册时请换成可用的测试邮箱。如需验证邮箱，请先完成验证，再把登录返回的 `access_token` 填入聊天请求。

```bash
curl http://localhost:3001/api/health
curl 'http://localhost:3001/api/dictionary?word=contribution'

curl -X POST http://localhost:3001/api/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","password":"your-test-password"}'

curl -X POST http://localhost:3001/api/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","password":"your-test-password"}'

curl -X POST http://localhost:3001/api/chat \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"message":"Give me a short introduction to this project.","history":[]}'
```

- Registration returns HTTP `202` when the request is accepted. `canSignIn: true` indicates Supabase returned a session for the new registration. An accepted request can also require email verification. / 注册请求被接收时返回 HTTP `202`。当 Supabase 为本次注册返回会话时，`canSignIn` 为 `true`。部分请求仍需邮箱验证。
- Chat returns `model` and `reply` after saving the exchange. Optional `history` accepts up to 12 entries as alternating `user` and `assistant` pairs with a `content` field. / 对话保存后返回 `model` 和 `reply`。可选的 `history` 最多包含 12 项，由交替出现的 `user` 和 `assistant` 消息组成，每项带有 `content` 字段。
- Interview requests additionally send `interviewRound: 1` with empty history for the follow-up, or `interviewRound: 2` with the first answer and follow-up in history for feedback. / 面试请求额外传入 `interviewRound`。第一轮用空历史获取追问，第二轮用首轮回答和追问作为历史获取反馈。
- With the policies above, the public database probe can report a permission error because it has no user token. Use `/api/health` for uptime and the authenticated `/api/chats` route to verify database access. / 采用上述权限策略时，公开数据库探测接口可能因缺少用户令牌而报告权限错误。使用 `/api/health` 验证服务是否在线，并通过已登录的 `/api/chats` 验证数据库访问。
