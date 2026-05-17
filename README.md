# AI Workflow — 可视化 AI 工作流自动化平台

基于可视化拖拽的 AI 工作流自动化平台。通过节点编排，将数据源、AI 处理、业务逻辑、输出终端串联为可执行的自动化流程。AI 推理全部使用云端大模型 API（DeepSeek、OpenAI 等）。

## 特性

- **零门槛编排** — 拖拽节点 + 连线即可构建复杂 AI 工作流，无需写代码
- **可视化画布** — 基于 React Flow 的节点编辑器，支持缩放、平移、撤销/重做
- **DAG 执行引擎** — 拓扑排序 + 分层并发执行，支持超时、重试、错误策略
- **多模型接入** — 统一 LLM 抽象层，默认接入 DeepSeek，可扩展 OpenAI 等
- **实时状态** — WebSocket 推送节点执行状态，实时查看输出

## 技术栈

| 层 | 技术 |
|---|------|
| 前端 | React 18, TypeScript, Vite, React Flow, Zustand, Tailwind CSS |
| 后端 | Node.js 20+, Fastify, better-sqlite3 |
| LLM | DeepSeek API（OpenAI 兼容），OpenAI SDK |
| 通信 | REST API + WebSocket |

## 快速开始

### 前提条件

- Node.js 20+
- npm 10+

### 安装运行

```bash
# 安装依赖
npm install

# 同时启动前后端
npm run dev
```

- 前端: http://localhost:5173
- 后端: http://localhost:3001
- 健康检查: http://localhost:3001/api/health

### 配置 LLM

创建 `.env` 文件（参考 `.env.example`）：

```env
DEEPSEEK_API_KEY=sk-your-key-here
```

或通过 API 注册：

```bash
curl -X POST http://localhost:3001/api/llm/providers \
  -H "Content-Type: application/json" \
  -d '{"provider":"deepseek","apiKey":"sk-your-key","label":"DeepSeek"}'
```

## 项目结构

```
├── packages/
│   ├── shared/          # 共享类型定义（前后端契约）
│   │   └── src/
│   │       ├── workflow.ts   # 工作流 & 运行状态类型
│   │       ├── nodes.ts      # 节点系统接口
│   │       ├── llm.ts        # LLM 抽象接口
│   │       ├── api.ts        # REST API 类型
│   │       └── ws.ts         # WebSocket 消息类型
│   │
│   ├── backend/          # Fastify 后端服务
│   │   └── src/
│   │       ├── index.ts          # 服务入口
│   │       ├── db/               # SQLite 数据库 & 迁移
│   │       ├── engine/           # 工作流执行引擎
│   │       ├── nodes/            # 5 个内置节点
│   │       ├── llm/              # LLM 适配器 & 工厂
│   │       ├── routes/           # REST API 路由
│   │       └── ws/               # WebSocket 通道
│   │
│   └── frontend/          # React 前端
│       └── src/
│           ├── App.tsx           # 布局入口
│           ├── api/client.ts     # API 客户端
│           ├── stores/           # Zustand 状态管理
│           ├── components/
│           │   ├── canvas/       # React Flow 画布
│           │   ├── palette/      # 节点拖拽面板
│           │   ├── config/       # 配置面板 & 表单
│           │   ├── layout/       # 布局组件
│           │   └── runs/         # 工作流列表 & 执行历史
│           └── nodes/            # 前端节点定义
└── ai-workflow-platform-design.md  # 设计文档
```

## 内置节点（P0）

| 分类 | 节点 | 功能 |
|------|------|------|
| 数据源 | HTTP Request | 发起 HTTP 请求获取数据 |
| AI | AI Chat | 调用 LLM 进行对话（支持 DeepSeek 思考模式） |
| 数据处理 | JSON Transform | 声明式 JSON 字段操作（pick/omit/rename/set） |
| 数据处理 | Text Template | Handlebars 模板渲染 |
| 输出 | Webhook | 向外部 URL 发送数据 |

## 工作流执行引擎

```
工作流定义 (DAG)
  → 拓扑排序 → 构建执行层级
  → 按层并发执行（支持并发度控制）
  → 每个节点：输入校验 → 变量解析 → 执行 runner → 输出校验
  → 错误处理：stop（停止）/ skip（跳过失败节点）/ fallback（降级分支）
  → 超时控制：工作流级（30分钟）+ 节点级（可配置）
  → 实时 WebSocket 推送
```

## API 概要

```
GET    /api/health
GET    /api/workflows
POST   /api/workflows
GET    /api/workflows/:id
DELETE /api/workflows/:id
POST   /api/workflows/:id/run        # 触发执行
GET    /api/workflows/:id/runs       # 执行历史
GET    /api/runs/:runId              # 执行详情
GET    /api/nodes                    # 可用节点列表
GET    /api/llm/providers            # LLM 凭证列表
POST   /api/llm/providers            # 添加 API Key
POST   /api/llm/test                 # 测试连接
WS     /ws/runs/:runId               # 实时执行状态
```

## License

MIT
