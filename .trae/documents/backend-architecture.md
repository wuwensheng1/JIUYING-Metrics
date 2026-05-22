# 指标中台 - 后端架构方案

## 1. 架构总览

```
┌──────────────────────────────────────────────────────────┐
│                      Nginx / CDN                          │
│                   (反向代理 + 静态资源)                     │
└────────────────────────┬─────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────┐
│                    API Gateway                            │
│              (Kong / APISIX)                              │
│         认证鉴权 │ 限流 │ 日志 │ 路由                      │
└────┬──────────┬──────────┬──────────┬────────────────────┘
     │          │          │          │
┌────▼───┐ ┌───▼────┐ ┌───▼────┐ ┌───▼─────┐
│ 用户   │ │ 指标   │ │ AI    │ │ 调度    │
│ 服务   │ │ 服务   │ │ 服务  │ │ 服务    │
└────┬───┘ └───┬────┘ └───┬────┘ └───┬─────┘
     │         │          │          │
┌────▼─────────▼──────────▼──────────▼─────────────────────┐
│                  消息队列 (RabbitMQ)                        │
│          审批通知 │ 告警推送 │ 事件驱动                       │
└────┬─────────┬──────────┬──────────┬─────────────────────┘
     │         │          │          │
┌────▼───┐ ┌───▼────┐ ┌───▼────┐ ┌───▼─────┐
│MySQL   │ │Redis   │ │ES     │ │MinIO   │
│业务数据│ │缓存/会话│ │搜索   │ │文件存储 │
└────────┘ └────────┘ └───────┘ └─────────┘
```

## 2. 三种技术栈方案对比

### 方案A：Java Spring Boot（推荐）

```
技术栈：Spring Boot 3 + MyBatis-Plus + Spring Security + JWT
```

| 维度 | 评价 |
|------|------|
| **优势** | 企业级生态最成熟；权限框架(Spring Security/OAuth2)开箱即用；MyBatis-Plus单表CRUD极快；事务管理成熟；人才池最大，招聘容易；和大数据组件(Hive/Spark/Flink)集成最方便 |
| **劣势** | 启动慢、内存占用大；开发速度比Node/Go慢；微服务架构复杂度高 |
| **适合场景** | 团队有Java经验；需要和大数据平台深度集成；企业级安全合规要求高 |
| **开发周期** | 3-4个月MVP |

### 方案B：Node.js NestJS

```
技术栈：NestJS + TypeORM + Passport + JWT
```

| 维度 | 评价 |
|------|------|
| **优势** | 前后端语言统一(TypeScript)，全栈开发效率最高；TypeORM和前端类型系统天然对齐；热重载开发体验好；和前端共享类型定义(可从types/index.ts直接生成) |
| **劣势** | CPU密集型任务性能差(NL2SQL解析、血缘分析)；大数据量处理弱；企业级权限框架不如Java成熟；和Hive/Spark集成需要额外桥接 |
| **适合场景** | 团队以前端为主；快速出MVP；不需要深度大数据集成 |
| **开发周期** | 2-3个月MVP |

### 方案C：Go Gin

```
技术栈：Go + Gin + GORM + Casbin
```

| 维度 | 评价 |
|------|------|
| **优势** | 性能最好，内存占用最小；并发处理强；部署简单(单二进制)；Casbin权限库灵活强大 |
| **劣势** | 开发速度比Java/Node慢(强类型+错误处理)；ORM不如Java/Node成熟；人才池相对小；和大数据组件集成需要CGO或RPC |
| **适合场景** | 对性能要求极高；微服务架构；DevOps能力强 |
| **开发周期** | 3-4个月MVP |

### 综合推荐

| 场景 | 推荐方案 | 理由 |
|------|---------|------|
| **企业级首选** | 方案A Java | 生态最成熟，和大数据集成最方便 |
| **快速出MVP** | 方案B Node | 前后端统一，开发最快 |
| **高并发场景** | 方案C Go | 性能最优，资源占用最少 |

## 3. 推荐方案详细设计（Java Spring Boot）

### 3.1 项目结构

```
metric-platform/
├── metric-api/          # API网关层
│   ├── controller/      # REST接口
│   ├── dto/             # 请求/响应对象
│   └── interceptor/     # 认证/权限拦截器
├── metric-core/         # 核心业务层
│   ├── metric/          # 指标管理服务
│   ├── governance/      # 指标治理服务
│   ├── consumption/     # 指标消费服务
│   ├── ai/              # AI增强服务
│   └── system/          # 系统管理服务
├── metric-infra/        # 基础设施层
│   ├── persistence/     # 数据持久化
│   ├── cache/           # 缓存
│   ├── search/          # 搜索引擎
│   ├── mq/              # 消息队列
│   └── storage/         # 文件存储
└── metric-common/       # 公共模块
    ├── auth/            # 认证授权
    ├── exception/       # 异常处理
    └── util/            # 工具类
```

### 3.2 核心数据库设计

```sql
-- 指标主表
CREATE TABLE metric (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  metric_code VARCHAR(64) NOT NULL UNIQUE,
  metric_name VARCHAR(128) NOT NULL,
  alias_name VARCHAR(128),
  metric_type ENUM('atomic', 'derived') NOT NULL,
  lifecycle ENUM('planning', 'developing', 'testing', 'published', 'running', 'deprecated') DEFAULT 'planning',
  business_domain VARCHAR(64),
  time_period VARCHAR(32),
  organization VARCHAR(64),
  unit VARCHAR(32),
  description TEXT,
  sql_query TEXT,
  formula TEXT,
  data_reliability ENUM('high', 'medium', 'low') DEFAULT 'medium',
  business_owner VARCHAR(64),
  technical_owner VARCHAR(64),
  data_steward VARCHAR(64),
  current_version VARCHAR(32),
  view_count INT DEFAULT 0,
  subscribe_count INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_code (metric_code),
  INDEX idx_domain (business_domain),
  INDEX idx_lifecycle (lifecycle)
);

-- 指标维度关联表
CREATE TABLE metric_dimension (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  metric_id BIGINT NOT NULL,
  dimension_type ENUM('time', 'organization', 'business_domain', 'tag', 'device', 'equipment', 'custom') NOT NULL,
  dimension_value VARCHAR(128) NOT NULL,
  INDEX idx_metric (metric_id)
);

-- 指标血缘关系表
CREATE TABLE metric_lineage (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  upstream_metric_id BIGINT NOT NULL,
  downstream_metric_id BIGINT NOT NULL,
  lineage_type ENUM('compute', 'data', 'business') DEFAULT 'compute',
  layer ENUM('ODS', 'DWD', 'DWS', 'ADS'),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_lineage (upstream_metric_id, downstream_metric_id)
);

-- 指标版本表
CREATE TABLE metric_version (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  metric_id BIGINT NOT NULL,
  version VARCHAR(32) NOT NULL,
  change_type ENUM('create', 'update', 'rollback') NOT NULL,
  change_description TEXT,
  snapshot JSON NOT NULL,
  operator VARCHAR(64),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_metric (metric_id)
);

-- 审批流程表
CREATE TABLE approval (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  metric_id BIGINT NOT NULL,
  metric_type ENUM('atomic', 'derived') NOT NULL,
  action ENUM('create', 'update', 'delete', 'lifecycle_change') NOT NULL,
  status ENUM('pending', 'partial_approved', 'approved', 'rejected', 'withdrawn') DEFAULT 'pending',
  reason TEXT,
  change_snapshot JSON,
  submitted_by VARCHAR(64),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_status (status)
);

-- 审批节点表（多部门审批）
CREATE TABLE approval_node (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  approval_id BIGINT NOT NULL,
  department VARCHAR(64) NOT NULL,
  approver VARCHAR(64),
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  comment TEXT,
  operated_at DATETIME,
  INDEX idx_approval (approval_id)
);

-- 质量规则表
CREATE TABLE quality_rule (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  metric_id BIGINT NOT NULL,
  rule_name VARCHAR(128) NOT NULL,
  rule_type ENUM('completeness', 'uniqueness', 'range', 'timeliness', 'consistency', 'custom') NOT NULL,
  rule_expression TEXT NOT NULL,
  frequency VARCHAR(32) DEFAULT 'daily',
  alert_threshold DECIMAL(5,2) DEFAULT 95.00,
  status ENUM('active', 'inactive') DEFAULT 'active',
  INDEX idx_metric (metric_id)
);

-- 告警规则表
CREATE TABLE alert_rule (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  metric_id BIGINT NOT NULL,
  rule_name VARCHAR(128) NOT NULL,
  condition_type ENUM('absolute', 'mom', 'yoy') NOT NULL,
  operator ENUM('>', '<', '>=', '<=', '==') NOT NULL,
  threshold DECIMAL(20,6) NOT NULL,
  alert_level ENUM('critical', 'warning', 'info') DEFAULT 'warning',
  notify_channels JSON,
  status ENUM('active', 'inactive') DEFAULT 'active',
  INDEX idx_metric (metric_id)
);

-- 告警历史表
CREATE TABLE alert_history (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  alert_rule_id BIGINT NOT NULL,
  metric_id BIGINT NOT NULL,
  alert_level ENUM('critical', 'warning', 'info') NOT NULL,
  current_value DECIMAL(20,6),
  threshold_value DECIMAL(20,6),
  status ENUM('unhandled', 'confirmed', 'fixing', 'rechecking', 'closed', 'ignored') DEFAULT 'unhandled',
  handler VARCHAR(64),
  handle_note TEXT,
  recheck_result ENUM('pass', 'fail'),
  recheck_note TEXT,
  triggered_at DATETIME NOT NULL,
  handled_at DATETIME,
  closed_at DATETIME,
  INDEX idx_status (status),
  INDEX idx_metric (metric_id),
  INDEX idx_triggered (triggered_at)
);

-- 数据权限策略表
CREATE TABLE data_permission_policy (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  policy_name VARCHAR(128) NOT NULL,
  policy_type ENUM('row', 'column') NOT NULL,
  role_id BIGINT NOT NULL,
  metric_ids JSON NOT NULL,
  filter_conditions JSON,
  masked_fields JSON,
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_role (role_id)
);

-- 审计日志表
CREATE TABLE audit_log (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  operator VARCHAR(64) NOT NULL,
  operation ENUM('create', 'update', 'delete', 'approve', 'deploy', 'login', 'export') NOT NULL,
  target_type VARCHAR(64) NOT NULL,
  target_id VARCHAR(64),
  detail JSON,
  ip VARCHAR(64),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operator (operator),
  INDEX idx_operation (operation),
  INDEX idx_created (created_at)
);
```

### 3.3 API设计规范

```
基础路径: /api/v1

指标管理:
  GET    /metrics                    # 指标列表(支持搜索/筛选/分页)
  GET    /metrics/:id                # 指标详情(画像)
  POST   /metrics                    # 创建指标(触发审批)
  PUT    /metrics/:id                # 更新指标(触发审批)
  DELETE /metrics/:id                # 删除指标(触发审批)
  PUT    /metrics/:id/lifecycle      # 变更生命周期状态
  GET    /metrics/:id/lineage        # 获取血缘关系
  GET    /metrics/:id/versions       # 获取版本历史
  POST   /metrics/batch/classify     # 批量修改分类
  POST   /metrics/batch/tag          # 批量添加标签
  POST   /metrics/batch/export       # 批量导出

指标治理:
  GET    /standards                  # 获取指标标准
  GET    /quality/rules              # 质量规则列表
  POST   /quality/rules              # 创建质量规则
  POST   /quality/check/:metricId    # 执行质量检测
  GET    /alerts/rules               # 告警规则列表
  POST   /alerts/rules               # 创建告警规则
  GET    /alerts/history             # 告警历史
  PUT    /alerts/history/:id/handle  # 处理告警
  POST   /alerts/history/:id/recheck # 复检
  GET    /approvals                  # 审批列表
  PUT    /approvals/:id/approve      # 审批通过
  PUT    /approvals/:id/reject       # 审批拒绝

指标消费:
  POST   /ask                        # 智能问数(NL2SQL)
  POST   /analysis/root-cause        # 根因分析
  GET    /comparisons                # 对标分析
  GET    /reports                    # 报告列表
  POST   /reports/generate           # 生成报告
  GET    /market/metrics             # 市场指标列表
  POST   /market/apply               # 申请使用

AI平台:
  GET    /ai/training/tasks          # 训练任务列表
  POST   /ai/training/tasks          # 创建训练任务
  GET    /ai/models                  # 模型列表
  POST   /ai/models                  # 注册模型

系统管理:
  GET    /users                      # 用户列表
  GET    /roles                      # 角色列表
  GET    /permissions                # 权限列表
  GET    /data-permissions           # 数据权限策略
  POST   /data-permissions           # 创建数据权限策略
  GET    /audit-logs                 # 审计日志
  GET    /system/monitor             # 系统监控数据
```

### 3.4 认证授权设计

```
认证流程:
1. 用户登录 → JWT Token (Access + Refresh)
2. Access Token 有效期 2小时，Refresh Token 有效期 7天
3. 每次请求携带 Access Token
4. Token 过期 → 用 Refresh Token 换取新 Access Token

权限模型:
1. 功能权限: RBAC (角色→权限→菜单/按钮)
2. 数据权限: 策略引擎
   - 行级: 基于角色+指标+过滤条件，SQL层面注入WHERE子句
   - 列级: 基于角色+指标+字段，返回时脱敏处理
3. 审批权限: 基于部门+血缘关系的动态审批人

数据权限SQL注入示例:
  原始SQL: SELECT * FROM metric_data WHERE metric_id = 1
  注入后:  SELECT * FROM metric_data WHERE metric_id = 1 AND organization = '华东基地'
```

### 3.5 NL2SQL实现方案

```
方案1: 调用LLM API (推荐MVP)
  用户问题 → Prompt模板 + Schema信息 → LLM API → SQL → 执行 → 结果

方案2: 本地部署Text2SQL模型
  用户问题 → 本地模型推理 → SQL → 执行 → 结果

Prompt模板:
  """
  你是一个SQL专家。根据以下数据库Schema和用户问题，生成正确的SQL查询。

  数据库Schema:
  {schema}

  用户问题: {question}

  请只返回SQL语句，不要解释。
  """
```

### 3.6 部署架构

```
开发环境:
  Docker Compose 一键启动
  - app (Spring Boot)
  - mysql
  - redis
  - elasticsearch
  - rabbitmq

生产环境:
  Kubernetes集群
  - Ingress (Nginx)
  - API Gateway (Kong)
  - App Pods (HPA自动扩缩容)
  - MySQL (主从复制)
  - Redis (Sentinel哨兵)
  - ES集群 (3节点)
  - RabbitMQ集群
  - MinIO (对象存储)
  - Prometheus + Grafana (监控)
```

## 4. 开发路线图

### Phase 1: MVP (4周)

| 周 | 任务 |
|----|------|
| W1 | 项目脚手架 + 用户认证 + 数据库设计 + 基础CRUD API |
| W2 | 指标管理API + 指标目录 + 搜索(ES) |
| W3 | 指标治理API(标准+质量+告警) + 审批流程 |
| W4 | NL2SQL集成 + 前端对接 + 联调测试 |

### Phase 2: 完善 (4周)

| 周 | 任务 |
|----|------|
| W5 | 数据权限(行级/列级) + 血缘解析引擎 |
| W6 | 版本管理 + 对标分析 + 报告生成 |
| W7 | 指标市场 + 消费统计 + 订阅推送 |
| W8 | AI训练Pipeline + 模型注册 + 性能优化 |

### Phase 3: 生产化 (4周)

| 周 | 任务 |
|----|------|
| W9 | K8s部署 + CI/CD + 监控告警 |
| W10 | 安全加固(审计/加密/合规) + 压测 |
| W11 | 元数据采集(Ingestion) + 数据源连接器 |
| W12 | 用户验收测试 + 文档 + 上线 |
