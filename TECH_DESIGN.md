# AI 聊天助手技术设计文档

## 1. 技术栈选择

### 1.1 前端技术栈

首版推荐使用以下技术栈：

- React：构建聊天界面和组件化 UI。
- TypeScript：提供类型约束，降低后续扩展成本。
- Vite：提供快速开发服务器和轻量构建能力。
- Tailwind CSS：快速实现简洁现代的微信式聊天界面。
- Zustand：管理会话、消息、模型配置和 UI 状态。
- React Router：后续支持设置页、会话详情页等路由扩展。
- react-markdown：渲染 AI 回复中的 Markdown 内容。
- rehype-sanitize：清理 Markdown 渲染内容，降低 XSS 风险。
- shiki 或 highlight.js：处理代码块高亮。

### 1.2 后端技术栈

首版推荐使用以下技术栈：

- Node.js：作为服务端运行环境。
- Fastify：提供高性能、轻量的 HTTP API 服务。
- TypeScript：统一前后端语言和类型风格。
- DeepSeek API HTTP Client：调用 DeepSeek 模型服务。
- dotenv：管理本地环境变量。
- zod：校验接口请求参数和配置数据。

### 1.3 数据存储

首版数据存储以本地为主：

- LocalStorage：保存轻量用户配置，例如主题、默认模型、是否保存历史。
- IndexedDB：保存会话和消息记录，适合存储更大量的聊天历史。
- 本地 JSON 文件：开发版保存用户账号和密码哈希。
- 本地 JSON 文件：开发版保存云端同步的用户会话记录，按用户 ID 隔离。
- 本地 JSON 文件：开发版保存用户知识库和知识库文档文本，按用户 ID 隔离。

后续云端版本可升级为：

- PostgreSQL：保存用户、会话、消息、配置等结构化数据。
- Redis：用于请求限流、缓存和临时会话状态。
- 对象存储：保存用户上传文件。
- pgvector、Qdrant 或 Milvus：支持知识库和 RAG 检索。

### 1.4 AI 模型接入

首版通过服务端代理调用模型：

- 前端调用后端 `/api/chat/stream`。
- 后端统一处理 DeepSeek API Key、模型参数、上下文裁剪和流式响应。
- 后端向前端返回 Server-Sent Events 或 Fetch Stream。
- 业务代码通过 DeepSeek Provider 接入模型，避免界面层直接依赖模型 API。
- 首版仅支持 DeepSeek，后续优先在 Provider 层扩展 DeepSeek 新模型和相关能力。

### 1.5 推荐首版组合

```text
Frontend: React + TypeScript + Vite + Tailwind CSS + Zustand
Backend: Node.js + TypeScript + Fastify
AI: DeepSeek API，默认使用 deepseek-v4-flash，并支持自定义 DeepSeek 模型扩展
Storage: IndexedDB + LocalStorage
```

## 2. 项目结构

### 2.1 根目录结构

```text
AI chatbot/
  PRD.md
  TECH_DESIGN.md
  package.json
  .env.example
  .gitignore
  client/
  server/
```

### 2.2 前端目录结构

```text
client/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  src/
    main.tsx
    app/
      App.tsx
      router.tsx
      providers.tsx
    components/
      ui/
        Button.tsx
        Textarea.tsx
        Modal.tsx
        Drawer.tsx
      layout/
        AppLayout.tsx
        Sidebar.tsx
        TopBar.tsx
      chat/
        ChatWindow.tsx
        MessageList.tsx
        MessageBubble.tsx
        ChatInput.tsx
        EmptyChat.tsx
        TypingIndicator.tsx
      settings/
        SettingsDrawer.tsx
        ModelSettingsForm.tsx
    features/
      chat/
        chat.store.ts
        chat.service.ts
        chat.types.ts
        chat.utils.ts
      conversations/
        conversation.store.ts
        conversation.repository.ts
        conversation.types.ts
      settings/
        settings.store.ts
        settings.repository.ts
        settings.types.ts
    lib/
      api/
        http.ts
        stream.ts
      markdown/
        MarkdownRenderer.tsx
      storage/
        indexedDb.ts
        localStorage.ts
      id/
        createId.ts
    styles/
      globals.css
```

### 2.3 后端目录结构

```text
server/
  package.json
  tsconfig.json
  src/
    app.ts
    server.ts
    config/
      env.ts
    routes/
      chat.routes.ts
      health.routes.ts
    controllers/
      chat.controller.ts
    services/
      chat.service.ts
      conversation-context.service.ts
    providers/
      ai-provider.interface.ts
      deepseek.provider.ts
    schemas/
      chat.schema.ts
    middlewares/
      error.middleware.ts
      rate-limit.middleware.ts
    utils/
      logger.ts
      stream.ts
    types/
      chat.ts
      model.ts
```

### 2.4 架构分层

前端采用 Feature-based 架构：

- `components/`：通用 UI 和页面展示组件。
- `features/`：按业务域组织状态、服务、类型和工具函数。
- `lib/`：基础能力封装，例如 API、存储、Markdown 渲染。

后端采用分层架构：

- Route：声明接口路径。
- Controller：处理请求参数和响应格式。
- Service：处理业务逻辑，例如上下文拼接、消息裁剪。
- Provider：封装 DeepSeek 模型调用。
- Schema：使用 zod 校验请求参数。
- Middleware：处理错误、限流、日志等横切逻辑。

## 3. 数据模型

### 3.1 消息角色

```ts
type ChatRole = 'user' | 'assistant' | 'system';
```

### 3.2 消息模型

```ts
interface ChatMessage {
  id: string;
  conversationId: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  updatedAt?: string;
  status: 'sending' | 'streaming' | 'done' | 'error';
  errorMessage?: string;
}
```

### 3.3 会话模型

```ts
interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}
```

### 3.4 模型配置

```ts
interface ModelConfig {
  provider: 'deepseek';
  baseUrl?: string;
  apiKey?: string;
  model: string;
  temperature: number;
  maxTokens?: number;
  systemPrompt?: string;
}
```

### 3.5 用户设置

```ts
interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  language: 'zh-CN' | 'en-US';
  saveHistory: boolean;
  defaultModelConfig: ModelConfig;
}
```

### 3.6 Prompt 模板

```ts
interface PromptTemplate {
  id: string;
  title: string;
  description?: string;
  content: string;
  category: 'summary' | 'translation' | 'writing' | 'coding' | 'custom';
  createdAt: string;
}
```

### 3.7 聊天请求

```ts
interface ChatStreamRequest {
  conversationId: string;
  messages: Array<{
    role: ChatRole;
    content: string;
  }>;
  modelConfig: ModelConfig;
}
```

### 3.8 流式响应事件

```ts
type ChatStreamEvent =
  | { type: 'start'; messageId: string }
  | { type: 'delta'; content: string }
  | { type: 'done'; finishReason?: string }
  | { type: 'error'; message: string };
```

## 4. 关键技术点

### 4.1 微信式聊天界面

- 使用左右布局区分消息来源：用户消息靠右，AI 消息靠左。
- 每条消息以气泡展示，支持头像、消息内容、错误状态和操作按钮。
- 消息列表需要自动滚动到底部，但用户手动向上查看历史时不强制打断。
- 底部输入区固定显示，移动端需要处理软键盘遮挡问题。
- 输入框支持多行输入，设置最大高度后内部滚动。

### 4.2 流式输出

- 前端发送消息后立即创建用户消息和 AI 占位消息。
- 后端调用 DeepSeek 流式接口，逐段返回文本。
- 前端收到 `delta` 事件后追加到 AI 消息内容。
- 收到 `done` 后将消息状态改为 `done`。
- 请求失败或中断时将消息状态改为 `error`，并保留已生成内容。

### 4.3 停止生成

- 前端使用 `AbortController` 取消当前请求。
- 后端监听客户端连接关闭事件，停止继续读取模型流。
- UI 将发送按钮切换为停止按钮。
- 停止后保留已生成内容，并标记回复未完整生成。

### 4.4 上下文管理

- 每次请求携带当前会话的最近消息。
- 设置最大上下文长度，避免 token 超限和响应变慢。
- 首版可采用简单裁剪策略：保留系统提示词和最近 N 条消息。
- 后续可升级为摘要压缩策略：将早期消息总结为一条 system 或 assistant 上下文。

### 4.5 本地持久化

- 会话和消息写入 IndexedDB。
- 用户设置写入 LocalStorage。
- 每次消息状态变化后进行持久化。
- 需要处理存储失败、容量不足和数据结构版本升级。

### 4.6 Markdown 和代码高亮

- AI 回复使用 Markdown 渲染。
- 渲染前通过 sanitize 处理，避免 XSS。
- 代码块支持语法高亮和复制。
- 代码块内容过宽时横向滚动，不能撑破聊天气泡。

### 4.7 错误处理

- API Key 无效：提示用户检查密钥。
- DeepSeek 模型不存在或无权限：提示用户检查模型配置。
- 请求超时：展示重试入口。
- 网络中断：保留用户输入和已生成内容。
- token 超限：提示用户缩短上下文或清空会话。
- DeepSeek 服务异常或未知错误：展示通用错误，不暴露服务端堆栈。

### 4.8 安全设计

- 生产环境不在前端明文存储平台级 API Key。
- 后端接口使用 zod 校验入参。
- Markdown 渲染必须进行安全过滤。
- 服务端错误信息需要脱敏。
- 对请求频率做基础限制，防止滥用。
- 后续文件上传功能需要校验类型、大小和内容解析安全。

### 4.9 DeepSeek Provider

首版模型调用通过 DeepSeek Provider 封装。聊天业务只依赖统一接口，不直接依赖 DeepSeek API 的请求细节：

```ts
interface AiProvider {
  streamChat(request: ChatStreamRequest): AsyncIterable<ChatStreamEvent>;
}
```

当前只实现 `DeepSeekProvider`。后续新增 DeepSeek 模型或能力时，可以在 Provider 内扩展实现，不需要改动聊天业务主流程。

### 4.10 工具调用

工具调用由后端 `DeepSeekProvider` 统一编排，前端不直接执行工具，避免把工具执行逻辑和敏感能力暴露到浏览器侧。

首版内置工具：

- `get_current_datetime`：返回当前日期、星期、时间和时区信息。
- `get_weather`：根据城市查询实时天气摘要。
- `web_search`：联网搜索公开网页信息。

执行流程：

1. 后端根据用户最新消息判断是否可能需要工具。
2. 如需要工具，先向 DeepSeek 发起一次非流式工具选择请求。
3. 如果模型返回 `tool_calls`，后端执行对应工具。
4. 工具结果以 `tool` 消息形式追加到上下文。
5. 再次调用 DeepSeek 流式接口生成最终回复。
6. 如模型未选择工具，则直接返回模型文本结果。

限制：

- 单轮最多执行 3 个工具调用。
- 工具执行失败时返回脱敏的通用错误信息。
- 天气和搜索能力依赖外部网络服务，网络不可用时需要有可理解的兜底提示。

### 4.11 语音输入和语音播报

语音能力优先使用浏览器原生 Web Speech API 实现，不新增后端接口：

- 语音输入：`ChatInput` 使用 `SpeechRecognition` / `webkitSpeechRecognition` 识别中文语音，并将最终识别结果追加到输入框。
- 语音播报：`MessageBubble` 使用 `speechSynthesis` 和 `SpeechSynthesisUtterance` 播放 AI 回复文本。
- 兼容处理：浏览器不支持语音 API、麦克风权限被拒绝或识别失败时，只展示前端提示，不阻断文本聊天。
- 生命周期：组件卸载时停止识别或取消播报，避免切换会话后继续占用麦克风或播放旧内容。

限制：

- 语音识别和播报能力依赖浏览器实现，不同浏览器效果可能不一致。
- 当前不上传音频，不做服务端语音识别，也不保存语音数据。

### 4.12 多 Agent 协作

多 Agent 协作由后端 `DeepSeekProvider` 编排，前端只负责传递是否启用协作模式：

- 前端通过 `collaboration.enabled` 标记当前请求是否启用协作模式。
- 后端内置 3 个协作 Agent：需求分析 Agent、方案设计 Agent、风险审查 Agent。
- 启用后，后端并行调用 DeepSeek 获取各 Agent 的分析结果。
- 后端再将多个 Agent 的分析结果作为系统上下文，调用 DeepSeek 流式生成最终回复。
- 协作模式默认关闭，避免普通聊天产生额外延迟和模型成本。

限制：

- 当前 Agent 角色固定，不支持用户自定义 Agent。
- 当前仅输出最终整合结果，不单独持久化每个 Agent 的中间结论。
- 单次协作会产生多次模型调用，需要在 UI 和文档中提示可能变慢。

### 4.13 插件市场

插件市场首版由前端实现，不新增后端接口：

- 插件清单维护在 `features/plugins/plugin.catalog.ts`。
- 插件启用状态通过 Zustand + LocalStorage 持久化。
- 当前只支持内置可信插件，不加载远程插件包，不执行第三方脚本。
- 插件 Manifest 包含 `id`、`name`、`description`、`category`、`version`、`author`、`capabilities`、`builtIn`。
- 插件市场页面位于 `/plugins`，支持查看内置插件、启用/停用、全部启用/全部停用。

后续扩展第三方插件时，需要补充：

- 插件权限声明。
- 插件安装来源校验。
- 前后端沙箱执行边界。
- 插件版本管理和禁用策略。
- 插件调用日志和错误隔离。

### 4.14 团队空间

团队空间首版由前端状态和本地存储实现：

- 团队空间数据维护在 `features/team-spaces/team-space.store.ts`。
- `Conversation` 增加可选 `workspaceId` 字段。
- 旧会话没有 `workspaceId` 时默认归入 `personal` 个人空间。
- 会话读取时按当前 `workspaceId` 过滤。
- 侧边栏提供空间切换器，`/team-spaces` 提供创建、编辑、删除团队空间。
- 云端同步返回会话后，前端按当前空间过滤展示，避免不同空间会话混在一起。

限制：

- 当前团队空间是本地协作视图，不包含真实成员邀请和多人权限。
- 删除团队空间不会自动删除该空间下的历史会话，避免误删数据。
- 后续若实现真实团队协作，需要后端增加 Team、Membership、Role 和空间级 Conversation 归属模型。

### 4.15 权限管理

权限管理首版基于团队空间本地状态实现：

- `TeamSpace` 增加 `members` 成员列表。
- 成员角色为 `owner`、`admin`、`member`、`viewer`。
- 权限矩阵维护在 `team-space.store.ts` 中。
- 聊天动作在 `chat.store.ts` 中进行权限判断。
- 个人空间默认拥有全部权限。

权限规则：

- `owner` / `admin`：可管理空间、管理成员、创建会话、编辑会话、删除会话、查看会话。
- `member`：可创建、编辑、删除、查看会话。
- `viewer`：仅可查看会话。

限制：

- 当前权限只在前端本地生效，不能作为生产环境安全边界。
- 后续真实团队协作需要后端校验每个请求的空间、成员和角色。
- 后续可增加审计日志，记录成员变更、权限变更和敏感操作。

### 4.16 企业级审计日志

审计日志首版基于前端本地持久化实现：

- 审计模型定义在 `features/audit/audit.types.ts`。
- 审计状态和导出逻辑定义在 `features/audit/audit.store.ts`。
- 审计日志页面位于 `/audit-logs`。
- 日志最多保留最近 1000 条，避免浏览器存储无限增长。
- 支持 JSON 和 CSV 导出。

当前记录事件：

- 认证事件：注册、登录、退出。
- 团队空间事件：创建、修改、删除、切换。
- 成员权限事件：添加成员、修改角色、移除成员。
- 会话事件：创建、发送、重命名、删除、清空，以及权限拒绝。
- 插件事件：启用、停用、全部启用、全部停用。

限制：

- 当前审计日志保存在浏览器本地，可被用户清空，不能作为生产级合规审计。
- 生产级实现需要后端写入不可篡改存储，并记录请求 IP、User-Agent、请求 ID 和服务端鉴权结果。

### 4.17 首版接口设计

```text
GET  /api/health
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
GET  /api/conversations
POST /api/conversations/sync
PUT  /api/conversations/:conversationId
DELETE /api/conversations/:conversationId
GET  /api/knowledge-bases
POST /api/knowledge-bases
DELETE /api/knowledge-bases/:knowledgeBaseId
POST /api/knowledge-bases/:knowledgeBaseId/documents
DELETE /api/knowledge-bases/:knowledgeBaseId/documents/:documentId
GET  /api/search?q=:query
POST /api/chat/stream
```

`POST /api/chat/stream` 职责：

- 接收会话消息和模型配置。
- 校验请求参数。
- 调用 DeepSeek Provider。
- 在需要时触发内置工具调用，并把工具结果交给 DeepSeek 生成最终回复。
- 在开启多 Agent 协作时，执行多 Agent 分析和最终汇总。
- 返回流式文本。
- 统一处理 DeepSeek API 错误和网络错误。

### 4.18 私有化部署设计

私有化部署采用单容器单服务方案：

- `Dockerfile` 使用多阶段构建，先安装依赖并构建 `client/dist` 和 `server/dist`，再生成生产运行镜像。
- `docker-compose.yml` 提供本地或内网服务器一键启动配置。
- 后端在 `SERVE_CLIENT=true` 时托管 `client/dist`，非 `/api/*` 的 GET 请求回退到 `index.html`，支持 React Router 刷新。
- `/api/health` 作为健康检查接口，Dockerfile 和 Compose 均配置 healthcheck。
- `DATA_DIR` 用于配置服务端数据目录，Docker Compose 默认挂载到 `/app/data` 命名卷。

关键环境变量：

```text
APP_PORT          宿主机访问端口
SERVER_PORT       Node 服务监听端口
SERVE_CLIENT      是否由后端托管前端静态资源
CLIENT_DIST_DIR   前端构建产物目录
DATA_DIR          服务端持久化数据目录
CLIENT_ORIGIN     CORS 允许的前端地址
DEEPSEEK_API_KEY  DeepSeek 服务端兜底密钥
AUTH_SECRET       登录 Token 签名密钥
```

私有化部署限制：

- 当前数据层仍为 JSON 文件存储，只适合单机部署。
- 多实例部署前需要将账号、会话、知识库、审计日志迁移到数据库或对象存储。
- 服务器必须可以访问 DeepSeek API，或由用户自行配置企业网络代理。

### 4.19 模型使用量统计和费用控制

前端新增 `features/usage/usage.store.ts`，基于 Zustand persist 保存用量统计和费用控制配置。

核心数据结构：

```ts
interface UsageRecord {
  id: string;
  conversationId: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  createdAt: string;
}
```

核心流程：

- 聊天发送前，根据当前上下文估算输入 tokens。
- 如果费用控制开启，则检查单次 token 限制和月度预算。
- AI 回复完成后，根据输入上下文和输出内容记录一条 `UsageRecord`。
- 设置页读取本月记录并展示请求次数、输入 tokens、输出 tokens 和估算费用。

费用估算：

- 当前使用本地估算算法，分别统计中文字符、英文/数字词和其他符号。
- 按模型 ID 匹配本地单价表，未知模型使用默认 DeepSeek 对话模型估算价格。
- 当前结果只用于预算提醒，不作为官方账单依据。
