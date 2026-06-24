# 私有化部署指南

本文档用于将 AI 聊天助手部署到内网服务器、个人 VPS 或企业私有环境。

## 部署形态

生产环境采用单服务部署：

- 前端通过 `npm run build -w client` 生成静态文件。
- 后端通过 `npm run build -w server` 编译为 Node.js 服务。
- 后端在 `SERVE_CLIENT=true` 时托管 `client/dist`，同时提供 `/api/*` 接口。
- 对外只需要暴露一个端口，默认 `3001`。

## 环境变量

复制 `.env.example` 为 `.env`，至少配置：

```bash
DEEPSEEK_API_KEY=你的 DeepSeek API Key
AUTH_SECRET=一段足够长的随机字符串
APP_PORT=3001
CLIENT_ORIGIN=http://你的服务器地址:3001
```

常用变量说明：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `APP_PORT` | `3001` | Docker Compose 映射到宿主机的端口 |
| `SERVER_PORT` | `3001` | 容器或 Node 服务内部监听端口 |
| `SERVE_CLIENT` | `false` | 是否由后端托管前端静态文件 |
| `CLIENT_DIST_DIR` | `client/dist` | 前端构建产物目录 |
| `DATA_DIR` | `server/data` | 账号、云同步会话、知识库等服务端数据目录 |
| `CLIENT_ORIGIN` | `http://localhost:5176` | 允许访问 API 的前端地址 |
| `DEEPSEEK_API_KEY` | 空 | 服务端兜底 DeepSeek API Key |
| `DEEPSEEK_BASE_URL` | `https://api.deepseek.com` | DeepSeek API 地址 |
| `DEEPSEEK_MODEL` | `deepseek-v4-flash` | 默认模型 |
| `AUTH_SECRET` | 开发默认值 | 登录 Token 签名密钥，生产环境必须修改 |

## Docker Compose 部署

1. 准备 `.env`：

```bash
cp .env.example .env
```

2. 修改 `.env` 中的 `DEEPSEEK_API_KEY`、`AUTH_SECRET`、`CLIENT_ORIGIN`。

3. 构建并启动：

```bash
docker compose up -d --build
```

4. 打开：

```text
http://服务器IP:3001
```

5. 查看健康状态：

```bash
docker compose ps
curl http://服务器IP:3001/api/health
```

## 数据持久化

Docker Compose 默认使用命名卷：

```text
ai-chatbot-data:/app/data
```

该目录保存：

- 用户账号数据。
- 云端同步历史记录。
- 知识库数据。

升级镜像或重启容器不会删除该卷。需要备份时可备份此卷，或将 `docker-compose.yml` 中的 volume 改成宿主机目录挂载。

示例：

```yaml
volumes:
  - ./private-data:/app/data
```

## 非 Docker 部署

1. 安装 Node.js 20+。
2. 安装依赖：

```bash
npm ci
```

3. 构建：

```bash
npm run build
```

4. 设置生产环境变量：

```bash
set SERVE_CLIENT=true
set CLIENT_DIST_DIR=client/dist
set DATA_DIR=server/data
set SERVER_PORT=3001
```

Linux/macOS 使用 `export`，Windows PowerShell 使用 `$env:变量名="值"`。

5. 启动：

```bash
npm run start -w server
```

## 反向代理建议

如果部署在企业内网或公网服务器，建议使用 Nginx/Caddy 反向代理到 `3001`，并启用 HTTPS。

需要转发：

```text
/       -> http://127.0.0.1:3001
/api/*  -> http://127.0.0.1:3001
```

流式聊天接口需要关闭代理缓冲或允许长连接，否则流式输出可能变慢。

## 升级流程

```bash
git pull
docker compose up -d --build
docker compose ps
```

升级前建议先备份数据卷。

## 注意事项

- 不要把真实 `.env` 提交到仓库。
- 生产环境必须修改 `AUTH_SECRET`。
- 如果服务器不能访问 DeepSeek API，需要配置网络出口或企业代理。
- 当前服务端数据使用 JSON 文件存储，适合单机私有化部署；多实例部署前应升级为数据库存储。
