# JIUYING Metrics

> Enterprise metric platform driven by indicator lifecycle

JIUYING Metrics 是一款企业级指标平台，围绕指标生命周期（定义→开发→治理→消费），构建统一的指标管理体系。

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

项目启动后，打开浏览器访问 http://localhost:3000

### 默认登录账号

- 用户名：`admin`
- 密码：`admin123`

## 核心理念

### 指标生命周期

平台以指标生命周期为主线，贯穿四大阶段：

| 阶段 | 颜色 | 说明 |
|------|------|------|
| ① 定义指标 | 🟢 绿色 | 指标目录、原始指标、衍生指标、维度、标签、组织架构、指标模型 |
| ② 开发接入 | 🔵 蓝色 | 数据源、调度任务、流水线、指标解析、语义同步、Schema映射 |
| ③ 治理管控 | 🟠 橙色 | 质量规则、标准管理、血缘分析、指标审批、审计日志、权限管理 |
| ④ 消费分析 | 🟣 紫色 | 智能问数、指标看板、指标报告、指标对比、指标画像、推送服务 |

### 角色快速入门

- **指标管理员**：定义指标 → 指标目录 → 原始指标 → 衍生指标 → 指标模型
- **数据分析师**：消费分析 → 智能问数 → 指标看板 → 指标报告
- **业务决策者**：消费分析 → 指标看板 → 指标对比 → 指标画像

## 项目结构

```
qyzk/
├── src/
│   ├── components/
│   │   ├── common/          # 通用组件（Badge, Button, Card, Table, Modal...）
│   │   ├── layout/          # 布局组件（Header, Sidebar, MainLayout）
│   │   ├── metric/          # 指标组件（血缘, 版本）
│   │   ├── approval/        # 审批组件
│   │   └── dashboard/       # 看板组件
│   ├── pages/               # 页面组件（40+页面）
│   ├── services/            # API服务层（30+服务）
│   ├── stores/              # Zustand状态管理
│   ├── hooks/               # 自定义Hooks
│   ├── types/               # TypeScript类型定义
│   └── config/              # 配置文件
├── backend/                 # Java后端（Spring Boot）
│   ├── metric-api/          # API模块
│   ├── metric-core/         # 核心模块
│   ├── metric-infra/        # 基础设施模块
│   └── metric-common/       # 公共模块
├── docker/                  # Docker部署配置
├── e2e/                     # E2E测试
├── public/                  # 静态资源
└── docs/                    # 文档
```

## 技术栈

### 前端

- **框架**: React 18.2.0
- **语言**: TypeScript 5.2.2
- **构建工具**: Vite 5.1.4
- **样式**: Tailwind CSS 3.4.1
- **路由**: React Router 6.22.0
- **状态管理**: Zustand 4.5.0
- **图表**: Recharts 2.12.0
- **图标**: Lucide React 0.344.0
- **HTTP**: Axios 1.16.0

### 后端

- **框架**: Spring Boot
- **数据库**: PostgreSQL / Apache Doris
- **调度**: Apache DolphinScheduler
- **消息队列**: Apache RocketMQ
- **服务注册**: Nacos
- **监控**: Prometheus + Grafana

## 开发命令

```bash
# 开发环境
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview

# 代码检查
npm run lint

# 单元测试
npm run test

# E2E测试
npm run test:e2e
```

## 设计规范

### 色彩系统

| 用途 | 色值 | 说明 |
|------|------|------|
| 定义阶段 | `#22C55E` | 绿色 - 指标定义 |
| 开发阶段 | `#3B82F6` | 蓝色 - 开发接入 |
| 治理阶段 | `#F97316` | 橙色 - 治理管控 |
| 消费阶段 | `#A855F7` | 紫色 - 消费分析 |
| 侧边栏背景 | `#111827` | 深色侧边栏 |
| 文本主色 | `#F9FAFB` | 侧边栏文字 |
| 页面背景 | `#F9FAFB` | 浅灰背景 |

### 字体

- 主字体：Inter, system-ui
- 代码字体：JetBrains Mono, monospace

## 许可证

MIT License
