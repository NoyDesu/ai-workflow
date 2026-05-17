# 云端 AI 工作流自动化平台 — 设计文档

> 版本：v1.0 | 日期：2026-05-17

---

## 1. 项目概述

### 1.1 产品定位

一个基于**可视化拖拽**的 AI 工作流自动化平台。用户通过节点编排，将数据源、AI 处理、业务逻辑、输出终端串联为可执行的自动化流程。AI 推理全部走**云端大模型 API**（OpenAI、Claude、DeepSeek 等），无需本地 GPU 资源。

### 1.2 核心目标

| 目标 | 说明 |
|---|---|
| 零门槛编排 | 拖拽节点 + 连线即可构建复杂 AI 工作流，无需写代码 |
| 多模型接入 | 统一抽象层支持多家云端 LLM，用户可按场景切换模型 |
| 丰富连接器 | 内置常用数据源（HTTP、数据库、搜索引擎、文件、邮件）和输出端 |
| 可扩展 | 开放插件机制，支持自定义节点类型和第三方集成 |
| 稳定执行 | 工作流引擎支持同步/异步执行、重试、超时、断点续跑 |

### 1.3 与 Agentic Signal 的区别

| 维度 | Agentic Signal | 本平台 |
|---|---|---|
| AI 推理 | 本地 Ollama 为主 | 纯云端 API |
| 硬件要求 | 需要较好的 GPU/内存 | 无特殊要求 |
| 隐私模型 | 数据不出本机 | 数据经云端处理 |
| 运行速度 | 受限于本地算力 | 依赖云端 GPU 集群，推理更快 |
| 成本模式 | 一次性硬件投入 | 按 API 调用量付费 |
| 离线可用 | 是 | 否 |

---

## 2. 系统架构

### 2.1 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                    前端 (Electron / Web)                  │
│  ┌─────────────┐ ┌──────────────┐ ┌──────────────────┐  │
│  │ 工作流编辑器 │ │  节点市场     │ │  执行监控面板    │  │
│  │ (React Flow) │ │  (插件管理)   │ │  (日志/状态)     │  │
│  └──────┬──────┘ └──────┬───────┘ └────────┬─────────┘  │
│         │               │                  │             │
│         └───────────────┼──────────────────┘             │
│                         │                                │
│              ┌──────────▼──────────┐                     │
│              │   前端状态管理       │                     │
│              │  (Zustand / Jotai)  │                     │
│              └──────────┬──────────┘                     │
└─────────────────────────┼────────────────────────────────┘
                          │  IPC / HTTP + WebSocket
┌─────────────────────────┼────────────────────────────────┐
│                    后端 (Deno / Node.js)                   │
│                         │                                │
│  ┌──────────────────────┼──────────────────────────┐     │
│  │                 API 层 (REST + WS)                 │     │
│  └──────────┬───────────┼─────────────┬─────────────┘     │
│             │           │             │                   │
│  ┌──────────▼──┐ ┌──────▼──────┐ ┌───▼────────────┐     │
│  │ 工作流引擎   │ │ 节点运行时  │ │ 插件管理器     │     │
│  │ - 调度器     │ │ - 沙箱执行  │ │ - 注册/发现    │     │
│  │ - 状态机     │ │ - 输入校验  │ │ - 生命周期     │     │
│  │ - 错误处理   │ │ - 输出转换  │ │ - 版本管理     │     │
│  └──────┬───────┘ └──────┬──────┘ └──────┬─────────┘     │
│         │                │               │               │
│  ┌──────▼────────────────▼───────────────▼─────────┐     │
│  │              云端 LLM 抽象层                       │     │
│  │  ┌─────────┐ ┌──────────┐ ┌───────────┐         │     │
│  │  │ OpenAI  │ │  Claude  │ │ DeepSeek  │  ...    │     │
│  │  │ Adapter │ │  Adapter │ │  Adapter  │         │     │
│  │  └─────────┘ └──────────┘ └───────────┘         │     │
│  └─────────────────────────────────────────────────┘     │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │            数据持久化层 (SQLite / PostgreSQL)      │   │
│  │  工作流定义 / 执行历史 / 用户配置 / 凭证加密存储   │   │
│  └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

### 2.2 技术选型

| 层次 | 技术 | 理由 |
|---|---|---|
| 前端框架 | React 18+ / TypeScript | 生态成熟，React Flow 深度绑定 React |
| 工作流画布 | React Flow (xyflow) | 最成熟的 React 节点编辑器库 |
| 桌面壳 | Electron 或 Tauri | 跨平台打包，Tauri 更轻量 |
| 后端运行时 | Deno 2.0 或 Node.js 20+ | Deno 原生 TS 支持，安全沙箱更适合插件 |
| 后端框架 | Hono (Deno) 或 Fastify (Node) | 轻量高性能 |
| LLM SDK | Vercel AI SDK + 各厂商原生 SDK | 统一接口 + 厂商特有功能 |
| 数据库 | SQLite（单机）/ PostgreSQL（团队版） | 按部署规模选型 |
| 消息通道 | WebSocket | 执行状态实时推送 |

---

## 3. 核心模块设计

### 3.1 可视化工作流编辑器

#### 3.1.1 画布交互

基于 React Flow 构建，提供：

- **拖入节点**：从左侧节点面板拖入画布，自动生成节点实例
- **连线约束**：通过 Handle 类型（source / target）和数据类型匹配控制合法连接
- **画布操作**：缩放（10% ~ 200%）、平移、小地图导航、撤销/重做
- **框选与批量操作**：框选多节点统一移动、复制、删除、启用/禁用
- **子流程**：支持将一组节点打包为"子流程节点"，提升复杂工作流的可读性

#### 3.1.2 节点配置面板

右键或双击节点弹出侧边配置面板，分为：

- **通用配置**：节点名称、描述、启用开关、超时时间、失败重试次数
- **输入映射**：上游节点输出字段到本节点输入参数的映射（支持表达式）
- **节点专属配置**：各类型节点的特有参数（如 LLM 节点的 model、temperature、system prompt）
- **输出预览**：节点最后一次执行的输出数据（JSON 树形展示）

#### 3.1.3 工作流级配置

- **触发器**：手动触发、定时触发（cron）、Webhook 触发、外部 API 调用
- **全局变量**：工作流级别的键值对，所有节点可引用
- **错误策略**：遇到错误时停止整个流程 / 跳过该节点继续 / 执行降级分支
- **并发控制**：同一工作流是否允许并行执行多个实例

---

### 3.2 工作流执行引擎

#### 3.2.1 执行模型

```
工作流定义 (DAG)
  │
  ▼
拓扑排序 → 构建执行层级
  │
  ▼
按层级并发执行节点
  │
  ├── 节点执行前：输入校验 → 变量解析 → 凭证注入
  ├── 节点执行中：调用对应 runner，捕获输出
  └── 节点执行后：输出校验 → 变量持久化 → 触发下游
  │
  ▼
所有终端节点完成 → 工作流状态 = SUCCESS
任意节点失败(无降级) → 工作流状态 = FAILED
超时 → 工作流状态 = TIMEOUT
```

#### 3.2.2 状态机

```
                 ┌─────────┐
                 │  IDLE   │
                 └────┬────┘
                      │ trigger
                 ┌────▼────┐
                 │  QUEUED │
                 └────┬────┘
                      │ dequeue
                 ┌────▼────┐
          ┌──────┤ RUNNING  ├──────┐
          │      └────┬─────┘      │
          │ error     │ success    │ timeout
     ┌────▼───┐  ┌───▼───┐  ┌─────▼─────┐
     │ FAILED │  │SUCCESS│  │  TIMEOUT  │
     └────────┘  └───────┘  └───────────┘
          │
     retry (未超过次数)
          │
          ▼
     ┌─────────┐
     │ RUNNING │ (重新进入)
     └─────────┘
```

#### 3.2.3 节点执行上下文

每个节点在执行时获得一个上下文对象：

```typescript
interface NodeExecutionContext {
  workflowId: string;
  runId: string;
  nodeId: string;
  
  // 输入数据（已解析上游输出和全局变量）
  input: Record<string, unknown>;
  
  // 全局变量读写
  globals: Map<string, unknown>;
  
  // 节点间共享的数据缓存
  cache: Map<string, unknown>;
  
  // 日志记录
  log: (level: 'info'|'warn'|'error', message: string) => void;
  
  // 信号：用于取消/超时控制
  signal: AbortSignal;
  
  // LLM 调用（走统一抽象层）
  llm: LLMClient;
}
```

#### 3.2.4 重试与容错

- **指数退避重试**：默认最多 3 次，间隔 1s / 2s / 4s
- **LLM 调用特有处理**：对 rate limit（429）自动退避重试，对内容过滤（content_filter）标记为不可重试
- **部分失败处理**：非关键路径节点失败时不阻断整体流程，标记为 `PARTIAL_SUCCESS`
- **执行超时**：工作流级别（默认 30 分钟）和节点级别（默认 5 分钟）双重超时

---

### 3.3 云端 LLM 集成层

#### 3.3.1 统一抽象

面向工作流节点的 LLM 调用只依赖一个统一接口，不感知具体模型厂商：

```typescript
interface LLMClient {
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<ChatResponse>;
  chatStream(messages: ChatMessage[], options?: ChatOptions): AsyncIterable<ChatChunk>;
  embed(input: string | string[]): Promise<number[][]>;
  models(): Promise<ModelInfo[]>;
}

interface ChatOptions {
  model: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json_object' | 'json_schema';
  jsonSchema?: object;
  tools?: ToolDefinition[];
  stop?: string[];
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | ContentBlock[];
  toolCalls?: ToolCall[];
  toolCallId?: string;
}
```

#### 3.3.2 适配器矩阵

| 厂商 | 适配模式 | 流式 | Function Calling | JSON 模式 | 视觉 |
|---|---|---|---|---|---|
| OpenAI | chat/completions | 是 | 是 | 是 | 是 |
| Claude (Anthropic) | messages API | 是 | 是 | 原生支持 | 是 |
| DeepSeek | OpenAI 兼容 | 是 | 是 | 是 | 否 |
| 通义千问 | OpenAI 兼容 | 是 | 是 | 是 | 是 |
| Moonshot | OpenAI 兼容 | 是 | 是 | 部分支持 | 否 |
| 智谱 GLM | OpenAI 兼容 | 是 | 是 | 是 | 是 |

设计原则：优先使用厂商原生 SDK 以获得最佳性能和特有功能；对 OpenAI 兼容接口的厂商走统一的 OpenAI-compatible adapter。

#### 3.3.3 模型路由策略

```typescript
interface ModelRouter {
  // 根据任务类型、成本预算、可用性自动选择模型
  route(task: TaskProfile, constraints: Constraints): Promise<ModelSelection>;
}

interface TaskProfile {
  type: 'chat' | 'classification' | 'extraction' | 'summarization' | 'code';
  estimatedTokens: number;
  priority: 'low' | 'normal' | 'high';
  requireVision: boolean;
  requireToolCalling: boolean;
}

interface Constraints {
  maxCostPerCall?: number;
  preferredProviders?: string[];
  fallbackProviders?: string[];
}
```

举例：一个"邮件摘要"任务自动路由到 DeepSeek（性价比高）；"合同审查"任务路由到 Claude（长文本理解强）；"代码生成"路由到 OpenAI o 系列（推理能力强）。

#### 3.3.4 凭证管理

- API Key 加密存储于本地数据库（AES-256-GCM）
- 支持多个同厂商的 Key，按工作流或用户维度分配
- Key 用量追踪：调用次数、token 消耗、费用估算
- Key 余额告警：低于阈值时前端提示

---

### 3.4 节点系统

#### 3.4.1 节点生命周期

```
┌─────────┐    validate    ┌──────────┐    execute    ┌──────────┐
│  IDLE   │ ─────────────► │ VALIDATED│ ────────────► │ RUNNING  │
└─────────┘                └──────────┘               └─────┬────┘
                                                            │
                       ┌────────────────────────────────────┤
                       │                                    │
                  ┌────▼─────┐                        ┌─────▼────┐
                  │  FAILED  │                        │ SUCCESS  │
                  └──────────┘                        └──────────┘
```

每个节点实现 `NodeRunner` 接口：

```typescript
interface NodeRunner {
  nodeType: string;
  
  // 校验输入参数（在工作流保存时和执行前各调用一次）
  validate(input: Record<string, unknown>, schema: JSONSchema): ValidationResult;
  
  // 执行节点逻辑
  execute(ctx: NodeExecutionContext): Promise<NodeOutput>;
  
  // 节点输出的 JSON Schema，供下游节点做输入校验
  outputSchema(): JSONSchema;
}
```

#### 3.4.2 内置节点类型一览

**数据源节点**

| 节点 | 功能 |
|---|---|
| HTTP Request | 发起 HTTP 请求（GET/POST/PUT...），支持鉴权模板 |
| Web Search | 搜索引擎查询（Brave / DuckDuckGo） |
| File Reader | 读取本地/远程文件（txt, csv, json, pdf, docx） |
| Database Query | 执行 SQL 查询（SQLite / PostgreSQL / MySQL） |
| Email Fetcher | IMAP 读取邮件 |
| RSS Reader | 订阅 RSS/Atom 源 |
| Cron Trigger | 定时触发工作流 |

**AI 处理节点**

| 节点 | 功能 |
|---|---|
| AI Chat | 单轮 LLM 对话，支持 system prompt、多模态 |
| AI Agent | 带工具调用的多轮 Agent 循环 |
| AI Extract | 从文本中提取结构化信息（JSON Schema 约束输出） |
| AI Classify | 文本分类，输出类别 + 置信度 |
| AI Summarize | 长文本摘要 |
| AI Translate | 多语言翻译 |
| RAG Query | 检索增强生成，连接向量数据库做知识问答 |

**数据处理节点**

| 节点 | 功能 |
|---|---|
| JSON Transform | jq 风格的数据变形 / 字段映射 |
| Code (JS/Python) | 沙箱执行自定义脚本 |
| Text Template | Jinja2 风格模板渲染 |
| Filter / Router | 条件分支，按规则路由到不同下游 |
| Merge / Split | 多路数据合并 / 单路拆分为多路 |
| Delay | 延时等待 |

**输出节点**

| 节点 | 功能 |
|---|---|
| Send Email | SMTP 发送邮件 |
| Webhook | 向外部 URL POST 数据 |
| File Writer | 写文件到本地/远程 |
| Slack / 飞书 / 钉钉 | 消息推送 |
| Database Insert | 数据写入数据库 |
| Notification | 系统通知 |

#### 3.4.3 输入输出协议

所有节点统一遵循 JSON Schema 约束的输入输出：

```typescript
// 节点定义
interface NodeDefinition {
  type: string;
  displayName: string;
  description: string;
  category: 'source' | 'ai' | 'transform' | 'output';
  icon: string;
  
  inputs: InputPort[];    // 输入端口定义
  outputs: OutputPort[];  // 输出端口定义
  
  configSchema: JSONSchema;  // 配置面板的 JSON Schema
  defaultConfig: Record<string, unknown>;
}

interface InputPort {
  id: string;
  label: string;
  schema: JSONSchema;  // 期望的数据结构
  required: boolean;
}

interface OutputPort {
  id: string;
  label: string;
  schema: JSONSchema;  // 输出的数据结构
}
```

---

### 3.5 插件与扩展系统

#### 3.5.1 插件结构

一个插件是一个遵循约定目录结构的独立包：

```
my-plugin/
├── plugin.json          # 插件元信息
├── nodes/               # 自定义节点
│   ├── my-node/
│   │   ├── definition.ts   # 节点定义（schema + UI 配置）
│   │   ├── runner.ts       # 执行逻辑
│   │   └── config.tsx      # 可选：自定义配置 UI 组件
│   └── ...
├── auth/                # 可选：OAuth 认证流程
│   └── provider.ts
└── assets/              # 图标等静态资源
```

#### 3.5.2 plugin.json 示例

```json
{
  "id": "github-integration",
  "name": "GitHub 集成",
  "version": "1.0.0",
  "description": "提供 GitHub Issues / PR / Actions 相关节点",
  "author": "community",
  "nodes": ["github-issue-fetcher", "github-pr-review", "github-action-trigger"],
  "permissions": ["network:api.github.com"],
  "dependencies": {}
}
```

#### 3.5.3 安全沙箱

- 对 Code 节点（JS/Python 执行），使用 Deno 沙箱（权限白名单）或 isolated-vm
- 插件只获得其声明的权限（如网络访问仅限于特定域名）
- LLM API Key 对插件透明，插件通过统一 LLM 接口调用，无法直接获取 Key

---

## 4. 数据流设计

### 4.1 变量系统

工作流执行期间，有三种作用域的变量：

| 作用域 | 生命周期 | 用途 |
|---|---|---|
| 全局变量 | 工作流定义级别，持久化 | 跨节点共享配置，如 API 域名、默认 model |
| 运行变量 | 单次运行生命周期 | 运行中产生的中间数据 |
| 节点变量 | 单个节点执行期间 | 节点内部的临时状态 |

变量引用语法（在节点配置和模板中使用）：

```
{{ globals.base_url }}              # 全局变量
{{ node_abc.output.data.items }}    # 指定节点的输出
{{ input.query }}                   # 当前节点的输入
```

### 4.2 典型数据流示例

**场景：每日 AI 新闻简报自动推送**

```
Cron Trigger (每天 8:00)
    │
    ▼
Web Search (搜索 "AI news today")
    │ results: [{title, url, snippet}...]
    ▼
AI Summarize (将搜索结果摘要为 300 字简报)
    │ summary: "..."
    ▼
Text Template (套入 HTML 邮件模板)
    │ html: "<html>..."
    ▼
Send Email (发送到订阅列表)
```

---

## 5. API 设计

### 5.1 后端 REST API

```
POST   /api/workflows             创建/更新工作流
GET    /api/workflows             列表
GET    /api/workflows/:id         详情
DELETE /api/workflows/:id         删除

POST   /api/workflows/:id/run     触发执行
GET    /api/workflows/:id/runs    执行历史列表
GET    /api/runs/:runId           执行详情（含各节点状态）
POST   /api/runs/:runId/cancel    取消运行

GET    /api/nodes                 可用节点列表
GET    /api/nodes/:type/schema    节点配置 Schema

GET    /api/llm/providers         已配置的 LLM 提供商
POST   /api/llm/providers         添加新的 API Key
GET    /api/llm/models            可用模型列表
POST   /api/llm/test              测试连接

GET    /api/plugins               已安装插件列表
POST   /api/plugins/install       安装插件
DELETE /api/plugins/:id           卸载插件

GET    /api/credentials           凭证列表（脱敏）
POST   /api/credentials           添加凭证
```

### 5.2 WebSocket 推送

```
WS /ws/runs/:runId
   → { type: "node_start", nodeId: "...", timestamp: ... }
   → { type: "node_output", nodeId: "...", output: {...} }
   → { type: "node_error", nodeId: "...", error: "..." }
   → { type: "run_complete", status: "success", duration: ... }
```

---

## 6. 存储设计

### 6.1 核心表结构

```sql
-- 工作流定义
CREATE TABLE workflows (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  nodes JSONB NOT NULL,       -- React Flow 节点数据
  edges JSONB NOT NULL,       -- React Flow 连线数据
  globals JSONB DEFAULT '{}',
  trigger_config JSONB,       -- 触发器配置
  error_strategy TEXT DEFAULT 'stop',
  concurrency_limit INT DEFAULT 1,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

-- 执行记录
CREATE TABLE runs (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  status TEXT NOT NULL,       -- queued|running|success|failed|timeout
  started_at TIMESTAMP,
  finished_at TIMESTAMP,
  trigger_type TEXT,          -- manual|cron|webhook
  error_message TEXT,
  node_states JSONB           -- { nodeId: { status, output, error, duration } }
);

-- LLM 凭证
CREATE TABLE llm_credentials (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,     -- openai|claude|deepseek|...
  label TEXT,
  api_key_encrypted TEXT NOT NULL,
  base_url TEXT,
  created_at TIMESTAMP
);

-- LLM 用量记录
CREATE TABLE llm_usage (
  id TEXT PRIMARY KEY,
  run_id TEXT,
  node_id TEXT,
  provider TEXT,
  model TEXT,
  prompt_tokens INT,
  completion_tokens INT,
  estimated_cost REAL,
  created_at TIMESTAMP
);

-- 插件
CREATE TABLE plugins (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  version TEXT,
  enabled BOOLEAN DEFAULT true,
  manifest JSONB,
  installed_at TIMESTAMP
);
```

---

## 7. 前端架构

### 7.1 组件树

```
<App>
  <Layout>
    <Sidebar>
      <NodePalette />           // 节点面板（分类列表）
      <WorkflowList />          // 工作流列表
    </Sidebar>
    
    <MainArea>
      <Toolbar />               // 保存、运行、撤销/重做
      <Canvas>                  // React Flow 画布
        <CustomNode />          // 各类节点渲染
        <CustomEdge />          // 连线渲染
      </Canvas>
    </MainArea>
    
    <ConfigDrawer>              // 侧边配置抽屉
      <NodeConfig />            // 节点配置表单
      <RunHistory />            // 执行历史
    </ConfigDrawer>
    
    <StatusBar />               // 连接状态、上次执行时间
  </Layout>
</App>
```

### 7.2 状态管理

```typescript
// 画布状态
interface CanvasState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  viewport: { x: number; y: number; zoom: number };
  undoStack: Snapshot[];
  redoStack: Snapshot[];
}

// 执行状态（通过 WebSocket 实时更新）
interface ExecutionState {
  activeRuns: Map<string, RunState>;  // runId → RunState
  lastLogs: LogEntry[];
}
```

---

## 8. 安全设计

| 层面 | 措施 |
|---|---|
| API Key 存储 | AES-256-GCM 加密，密钥派生自用户主密码 |
| 传输安全 | 全量 HTTPS + WSS |
| 代码沙箱 | Code 节点使用 Deno 沙箱 / isolated-vm，限制网络和文件系统权限 |
| 插件隔离 | 插件声明权限清单，运行时校验 |
| 输入校验 | 所有节点输入经 JSON Schema 校验后才执行 |
| 速率限制 | IP 级别 + 用户级别的 API 调用频率限制 |
| 审计日志 | 所有工作流执行、配置变更记录完整的审计日志 |

---

## 9. 部署方案

### 9.1 单机桌面版（Electron）

- 前后端打包在同一个 Electron 应用内
- 后端以子进程方式启动，通过 localhost 通信
- SQLite 作为本地数据库
- 适用于个人用户

### 9.2 团队服务版（Docker）

```yaml
# docker-compose.yml 示意
services:
  api:
    image: ai-workflow-api:latest
    ports: ["3000:3000"]
    environment:
      DATABASE_URL: postgres://...
    volumes:
      - ./plugins:/app/plugins
      - ./data:/app/data
  
  worker:
    image: ai-workflow-worker:latest
    # 专门执行工作流的 worker 进程，可水平扩展
  
  db:
    image: postgres:16
    volumes:
      - pgdata:/var/lib/postgresql/data
```

---

## 10. 开发路线图

| 阶段 | 内容 | 预计周期 |
|---|---|---|
| **P0 - 核心可用** | 画布编辑器、5 个核心节点（HTTP / AI Chat / JSON Transform / Text Template / Webhook）、单模型（OpenAI）接入、手动触发执行 | 4 周 |
| **P1 - 功能完善** | 更多节点（Web Search、Email、AI Agent、AI Extract、RAG）、多模型接入、定时触发、节点配置校验 | 4 周 |
| **P2 - 工程化** | 执行历史、错误处理与重试、WebSocket 实时状态、Electron 打包 | 3 周 |
| **P3 - 生态** | 插件系统、节点市场、自定义 Code 节点、团队版部署方案 | 4 周 |
| **P4 - 体验** | 子流程、模板市场、调试模式（逐节点单步执行）、用量与费用看板 | 3 周 |

---

> 本文档为初始设计方案，具体实现中会根据实际情况调整。模块间接口以 TypeScript 类型定义为准，可作为后续开发的 contract。
