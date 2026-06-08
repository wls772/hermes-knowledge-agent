# Hermes Knowledge Agent

基于 Hermes Agent 的自进化型个人知识管理与自动化助理

## 项目简介

针对传统 AI 助手"无状态、易遗忘"的痛点，基于 Hermes Agent 打造了一款具备自我进化能力的数字助理。该项目充分利用了大模型的长期记忆与技能沉淀机制，使其能够随着使用时间的推移，自动学习用户偏好并优化工作流。

## 核心功能

### 多级记忆架构
- **短期推理记忆**: 实时对话历史存储，支持上下文感知
- **程序技能文档**: Markdown 格式的技能知识库
- **上下文持久化层**: 向量存储索引，支持语义检索

### 自进化技能闭环 (Learning Loop)
- 利用 ReAct 推理-执行循环
- 自动将成功经验综合为技能文档
- 持续迭代优化输出质量

### 全平台消息网关
- 微信集成 (Wechaty)
- Telegram 集成
- 支持多平台消息同步

### 定时任务与主动服务
- 每日行业简报自动抓取
- 邮件摘要生成
- 求职流程跟踪

## 技术栈

- **语言**: TypeScript
- **框架**: Node.js
- **向量数据库**: Pinecone
- **文档数据库**: MongoDB
- **任务队列**: Bull (Redis)
- **LLM**: OpenAI GPT-4
- **消息网关**: Wechaty, Telegram Bot API

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- MongoDB >= 6.0
- Redis >= 7.0
- Pinecone 账户
- OpenAI API Key

### 安装依赖

```bash
npm install
```

### 配置环境变量

复制 `.env.example` 为 `.env` 并填写相关配置:

```bash
cp .env.example .env
```

### 启动服务

```bash
# 开发模式
npm run dev

# 生产模式
npm run build
npm start
```

## 项目结构

```
src/
├── agent/           # Agent 核心模块
│   ├── agent.ts     # 主 Agent 类
│   └── react-engine.ts  # ReAct 推理引擎
├── config/          # 配置管理
├── gateway/         # 消息网关
│   ├── message-gateway.ts
│   └── message-handler.ts
├── llm/             # 大语言模型适配器
│   └── openai-adapter.ts
├── memory/          # 记忆系统
│   ├── memory-manager.ts
│   ├── vector-store.ts
│   └── short-term-memory.ts
├── scheduler/       # 定时任务调度器
│   └── task-scheduler.ts
├── services/        # 业务服务
│   ├── email-service.ts
│   ├── news-service.ts
│   └── job-tracker.ts
├── skill/           # 技能管理
│   ├── skill-manager.ts
│   └── skill-repository.ts
├── types/           # TypeScript 类型定义
├── utils/           # 工具函数
├── container.ts     # 依赖注入容器
└── main.ts          # 入口文件
```

## 使用示例

### 发送消息

通过微信或 Telegram 发送消息给机器人：

```
# 获取邮件摘要
邮件摘要

# 获取新闻简报
新闻简报

# 查看求职申请状态
求职状态

# 添加求职申请
添加申请 公司: Google 职位: Software Engineer

# 搜索记忆
搜索 上次讨论的项目
```

## 架构设计

### 记忆系统架构

```
用户输入
    │
    ▼
┌─────────────────────────────┐
│    短期记忆 (Short-term)    │  ← 最近 50 条消息
└─────────────────────────────┘
    │ 持久化
    ▼
┌─────────────────────────────┐
│    长期记忆 (Vector Store)  │  ← Pinecone 向量检索
└─────────────────────────────┘
    │ 检索
    ▼
┌─────────────────────────────┐
│    技能文档 (Skill Docs)    │  ← MongoDB 技能知识库
└─────────────────────────────┘
```

### ReAct 推理流程

```
用户查询
    │
    ▼
┌─────────────────────────────┐
│      Thought (思考)         │
└─────────────────────────────┘
    │
    ▼
┌─────────────────────────────┐
│      Action (行动)          │
│  search_memory | use_skill  │
│  execute_task | finish      │
└─────────────────────────────┘
    │
    ▼
┌─────────────────────────────┐
│    Observation (观察)       │
└─────────────────────────────┘
    │ 循环直到完成
    └───→ 返回 Thought
```

## 开发指南

### 添加新技能

1. 在 `src/skill/skill-manager.ts` 中添加新的技能类别
2. 创建技能处理逻辑
3. 在 `src/gateway/message-handler.ts` 中添加消息路由

### 添加新服务

1. 在 `src/services/` 目录下创建新服务文件
2. 在 `src/container.ts` 中注册服务
3. 在 `src/gateway/message-handler.ts` 中集成服务

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！