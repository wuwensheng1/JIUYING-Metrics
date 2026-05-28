# JIUYING Metrics

> Enterprise metric platform driven by indicator lifecycle

JIUYING Metrics（九婴指标平台）是一款面向企业的智能指标管理平台，以指标生命周期为主线，贯穿**定义→开发→治理→消费**四大阶段，构建统一的指标管理体系，实现"以指标串联业务，驱动数据决策"。

## 设计理念

### 为什么叫九婴？

九婴是上古神兽，九头蛇身，多头汇聚、一体管控。这恰好映射了指标平台的核心价值——**多源数据汇聚、统一指标管控**。九个头代表多业务线、多数据源的指标汇聚，蛇身代表指标在各系统间流转串联。

### 核心设计思想

传统数据平台以"功能模块"组织，用户需要在不同菜单间跳转才能完成一个指标的完整生命周期管理。JIUYING Metrics 颠覆了这一模式：

- **指标为第一公民**：所有功能围绕指标展开，而非围绕技术模块
- **生命周期驱动**：定义→开发→治理→消费，每一步都围绕指标服务
- **角色导向**：不同角色（指标管理员、数据分析师、业务决策者）有不同的操作路径

## 指标生命周期

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│  ① 定义   │ →  │  ② 开发   │ →  │  ③ 治理   │ →  │  ④ 消费   │
│  🟢 绿色  │    │  🔵 蓝色  │    │  🟠 橙色  │    │  🟣 紫色  │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
```

| 阶段 | 颜色 | 目标 | 功能模块 |
|------|------|------|----------|
| ① 定义指标 | 🟢 绿色 | 统一指标语言，建立指标字典 | 指标目录、原始指标、衍生指标、维度管理、标签管理、组织架构、指标模型 |
| ② 开发接入 | 🔵 蓝色 | 让指标从定义走向实现 | 数据源管理、调度任务、数据流水线、指标解析、语义同步、Schema映射 |
| ③ 治理管控 | 🟠 橙色 | 确保指标准确、合规、可追溯 | 质量规则、标准管理、血缘分析、指标审批、审计日志、权限管理 |
| ④ 消费分析 | 🟣 紫色 | 让指标真正服务业务决策 | 智能问数(NL2SQL)、指标看板、指标报告、指标对比、指标画像、推送服务 |

## 系统架构

### 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                    JIUYING Metrics                       │
├──────────────┬──────────────┬──────────────┬────────────┤
│   前端 (SPA)  │   API 网关    │  后端服务     │  基础设施   │
│   React 18   │   Nginx      │  Spring Boot │  PostgreSQL │
│   TypeScript │   反向代理    │  分层架构     │  Apache Doris│
│   Tailwind   │   负载均衡    │  JWT认证      │  RocketMQ   │
│   Zustand    │              │  RBAC权限     │  DolphinSch │
│   Recharts   │              │  审计日志     │  Nacos      │
└──────────────┴──────────────┴──────────────┴────────────┘
```

### 前端架构

```
src/
├── components/               # 组件层
│   ├── common/               # 通用UI组件库
│   │   ├── Badge.tsx         # 徽章组件
│   │   ├── Button.tsx        # 按钮组件
│   │   ├── Card.tsx          # 卡片组件
│   │   ├── Charts.tsx        # 图表组件（Recharts封装）
│   │   ├── Input.tsx         # 输入框组件
│   │   ├── MetricLogo.tsx    # 品牌Logo组件
│   │   ├── Modal.tsx         # 弹窗组件
│   │   ├── Pagination.tsx    # 分页组件
│   │   ├── QueryWidget.tsx   # 查询组件
│   │   ├── Select.tsx        # 下拉选择组件
│   │   ├── SuggestInput.tsx  # 智能建议输入
│   │   ├── Table.tsx         # 表格组件
│   │   ├── TextArea.tsx      # 文本域组件
│   │   └── VirtualTable.tsx  # 虚拟滚动表格
│   ├── layout/               # 布局组件
│   │   ├── Header.tsx        # 顶部导航栏
│   │   ├── MainLayout.tsx    # 主布局框架
│   │   └── Sidebar.tsx       # 侧边栏（生命周期导航）
│   ├── metric/               # 指标业务组件
│   │   ├── MetricLineageModal.tsx  # 血缘关系弹窗
│   │   └── MetricVersionModal.tsx  # 版本历史弹窗
│   ├── approval/             # 审批组件
│   │   ├── ApprovalRequestModal.tsx       # 审批请求弹窗
│   │   └── MultiDepartmentApprovalModal.tsx # 多部门审批弹窗
│   ├── dashboard/            # 看板组件
│   │   └── DraggableDashboard.tsx  # 可拖拽看板
│   ├── ErrorBoundary.tsx     # 错误边界
│   └── RouteGuard.tsx        # 路由守卫（权限控制）
├── pages/                    # 页面层（40+页面）
├── services/                 # API服务层（30+服务）
├── stores/                   # 状态管理层（Zustand）
├── hooks/                    # 自定义Hooks
├── types/                    # TypeScript类型定义
└── config/                   # 配置文件
```

### 后端架构

```
backend/
├── metric-api/               # API入口模块
│   └── MetricPlatformApplication.java
├── metric-core/              # 核心业务模块
│   └── com.metric.platform.core/
│       ├── metric/           # 指标管理
│       │   ├── controller/   # MetricController, DimensionController,
│       │   │                 # TagController, OrganizationController,
│       │   │                 # MetricApplyController, LineageController
│       │   └── service/impl/ # MetricServiceImpl, LineageServiceImpl,
│       │                     # OrganizationServiceImpl
│       ├── approval/         # 审批管理
│       │   ├── controller/   # ApprovalController
│       │   └── service/impl/ # ApprovalServiceImpl
│       ├── semantic/         # 语义层
│       │   └── controller/   # SemanticSyncController
│       └── report/           # 报表服务
│           └── controller/   # ReportController
├── metric-infra/             # 基础设施模块
│   └── com.metric.platform.infra/
│       └── persistence/
│           ├── mapper/       # MyBatis Mapper
│           └── entity/       # 数据实体
├── metric-common/            # 公共模块
│   └── com.metric.platform.common/
│       └── config/
│           ├── SecurityConfig.java       # 安全配置
│           ├── JwtAuthenticationFilter.java # JWT过滤器
│           ├── RateLimitFilter.java      # 限流过滤器
│           └── CorsConfig.java           # 跨域配置
└── monitoring/               # 监控配置
    ├── grafana/              # Grafana仪表盘
    ├── prometheus.yml        # Prometheus配置
    ├── alertmanager.yml      # 告警管理
    └── docker-compose.*.yml  # 监控组件编排
```

## 功能模块详解

### ① 定义指标阶段（🟢 绿色）

| 功能 | 路由 | 说明 |
|------|------|------|
| 指标目录 | `/metric/catalog` | 树形结构浏览所有指标，支持搜索、筛选、分类 |
| 原始指标 | `/metric/atomic` | 管理基础原子指标，定义计算逻辑、数据来源、更新频率 |
| 衍生指标 | `/metric/derived` | 基于原始指标创建衍生指标，支持复合计算公式 |
| 维度管理 | `/metric/dimension` | 定义指标维度属性（时间、地域、业务线等） |
| 标签管理 | `/metric/tag` | 为指标打标签，支持分类、筛选、检索 |
| 组织架构 | `/metric/organization` | 多层级组织架构配置，指标归属管理 |
| 指标模型 | `/metric/model` | 定义指标间的关系模型，构建指标网络 |
| 指标市场 | `/metric/market` | 指标资产目录，供全组织发现和申请使用指标 |

### ② 开发接入阶段（🔵 蓝色）

| 功能 | 路由 | 说明 |
|------|------|------|
| 数据源管理 | `/datasource` | 配置和管理各类数据源连接（MySQL、PostgreSQL、Doris等） |
| 动态数据源 | `/datasource/dynamic` | 运行时动态添加/切换数据源 |
| Doris管理 | `/datasource/doris` | Apache Doris数据仓库管理 |
| 调度任务 | `/schedule` | 定时任务配置，指标数据自动更新 |
| DolphinScheduler | `/schedule/dolphin` | 集成Apache DolphinScheduler工作流调度 |
| 数据流水线 | `/pipeline` | ETL流水线配置和监控 |
| 指标解析 | `/ai/metric-parser` | AI驱动的指标定义解析，自动提取指标要素 |
| 语义同步 | `/ai/semantic-sync` | 与SuperSonic语义层双向同步 |
| Schema映射 | `/ai/schema-mapper` | 异构数据源Schema自动映射 |

### ③ 治理管控阶段（🟠 橙色）

| 功能 | 路由 | 说明 |
|------|------|------|
| 质量规则 | `/metric/quality` | 配置指标质量校验规则（完整性、准确性、一致性） |
| 标准管理 | `/metric/standard` | 定义和维护指标标准规范，确保命名和计算口径一致 |
| 血缘分析 | `/metric/lineage` | 追踪指标数据来源和影响范围，可视化血缘图谱 |
| 指标审批 | `/metric/approval` | 指标变更审批流程，支持多级审批 |
| 指标申请 | `/metric/apply` | 新指标申请和现有指标修改申请 |
| 审计日志 | `/system/audit` | 全操作审计追踪，记录所有用户行为 |
| 权限管理 | `/system/permissions` | 基于RBAC的细粒度权限控制 |
| 数据权限 | `/system/data-permission` | 行级/列级数据访问控制 |

### ④ 消费分析阶段（🟣 紫色）

| 功能 | 路由 | 说明 |
|------|------|------|
| 智能问数 | `/ask` | 自然语言转SQL（NL2SQL），用自然语言查询指标数据 |
| 指标看板 | `/dashboard` | 可拖拽的自定义仪表盘，多图表组合展示 |
| 我的看板 | `/my-dashboard` | 个人看板管理，保存个性化视图 |
| 看板管理 | `/dashboard/manage` | 看板创建、编辑、分享、权限设置 |
| 指标报告 | `/metric/report` | 自动生成指标分析报告，支持定时推送 |
| 指标对比 | `/metric/comparison` | 多维度指标对比分析（同比/环比/跨业务线） |
| 指标画像 | `/metric/profile/:id` | 单指标360°全景视图（定义、血缘、质量、使用情况） |
| 数据分析 | `/analysis` | 高级数据分析，自定义查询和可视化 |

### 基础设施

| 功能 | 路由 | 说明 |
|------|------|------|
| 工作台 | `/dashboard` | 首页数据概览和快捷入口 |
| 指标导航 | `/guide` | 功能导航页，按生命周期引导操作 |
| 消息通知 | `/messages` | 系统消息、审批通知、告警推送 |
| 个人中心 | `/profile` | 个人信息设置 |
| 用户管理 | `/system/users` | 用户账号管理（管理员） |
| 角色管理 | `/system/roles` | 角色定义和权限分配（管理员） |
| 用户映射 | `/system/user-mapping` | 用户与数据权限映射（管理员） |
| 系统配置 | `/system/config` | 系统参数配置（管理员） |
| 系统监控 | `/system/monitor` | 系统运行状态监控（管理员） |
| AI训练 | `/ai/training` | AI模型训练任务管理 |
| 模型注册 | `/ai/models` | AI模型注册和版本管理 |

## 角色快速入门

### 指标管理员

负责指标体系的规划和维护：

```
指标导航 → 定义指标 → 指标目录 → 原始指标 → 衍生指标 → 指标模型
                  → 治理管控 → 标准管理 → 质量规则 → 指标审批
```

### 数据分析师

负责数据分析和报表制作：

```
指标导航 → 消费分析 → 智能问数 → 指标看板 → 指标报告
                  → 指标对比 → 指标画像
```

### 业务决策者

关注业务指标和决策支持：

```
指标导航 → 消费分析 → 指标看板 → 指标对比 → 指标画像
```

### 数据工程师

负责数据接入和开发：

```
指标导航 → 开发接入 → 数据源管理 → 调度任务 → 数据流水线
                  → 语义同步 → Schema映射
```

## 技术栈

### 前端

| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18.2.0 | UI框架 |
| TypeScript | 5.2.2 | 类型安全 |
| Vite | 5.1.4 | 构建工具 |
| Tailwind CSS | 3.4.1 | 原子化CSS |
| React Router | 6.22.0 | 路由管理 |
| Zustand | 4.5.0 | 状态管理 |
| Recharts | 2.12.0 | 数据可视化 |
| Lucide React | 0.344.0 | 图标库 |
| Axios | 1.16.0 | HTTP客户端 |
| React Hot Toast | 2.4.1 | 消息提示 |
| @dnd-kit | 6.3.1 | 拖拽交互 |

### 后端

| 技术 | 用途 |
|------|------|
| Spring Boot | 应用框架 |
| Spring Security + JWT | 认证授权 |
| MyBatis | ORM框架 |
| PostgreSQL | 主数据库 |
| Apache Doris | OLAP分析引擎 |
| Apache DolphinScheduler | 工作流调度 |
| Apache RocketMQ | 消息队列 |
| Nacos | 服务注册与配置中心 |
| Prometheus + Grafana | 监控告警 |
| Loki + Promtail | 日志聚合 |

### 部署

| 技术 | 用途 |
|------|------|
| Docker | 容器化 |
| Docker Compose | 服务编排 |
| Nginx | 反向代理 / 静态资源 |

## 快速开始

### 前端开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

项目启动后，打开浏览器访问 http://localhost:3000

### 默认登录账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 指标管理员 | zhangsan | 123456 |
| 业务分析师 | lisi | 123456 |
| 数据工程师 | wangwu | 123456 |

### 后端开发

```bash
cd backend
mvn clean install
java -jar metric-api/target/metric-api.jar
```

### Docker部署

```bash
# 启动所有服务
docker-compose -f docker/docker-compose.yml up -d

# 启动监控组件
docker-compose -f backend/monitoring/docker-compose.monitoring.yml up -d
```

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

## 项目结构

```
JIUYING-Metrics/
├── src/                        # 前端源码
│   ├── components/             # 组件
│   │   ├── common/             # 通用UI组件（14个）
│   │   ├── layout/             # 布局组件（3个）
│   │   ├── metric/             # 指标业务组件（2个）
│   │   ├── approval/           # 审批组件（2个）
│   │   └── dashboard/          # 看板组件（1个）
│   ├── pages/                  # 页面（40+页面）
│   ├── services/               # API服务（30+服务）
│   ├── stores/                 # 状态管理（6个Store）
│   ├── hooks/                  # 自定义Hooks（3个）
│   ├── types/                  # TypeScript类型定义
│   ├── config/                 # 配置文件
│   ├── App.tsx                 # 应用入口（路由配置）
│   ├── main.tsx                # 渲染入口
│   └── index.css               # 全局样式
├── backend/                    # Java后端
│   ├── metric-api/             # API入口模块
│   ├── metric-core/            # 核心业务模块
│   ├── metric-infra/           # 基础设施模块
│   ├── metric-common/          # 公共模块
│   └── monitoring/             # 监控配置
├── docker/                     # Docker部署
├── e2e/                        # E2E测试
├── public/                     # 静态资源
├── .github/workflows/          # CI/CD
├── package.json                # 前端依赖
├── vite.config.ts              # Vite配置
├── tailwind.config.js          # Tailwind配置
├── tsconfig.json               # TypeScript配置
└── vitest.config.ts            # 测试配置
```

## 许可证

MIT License
