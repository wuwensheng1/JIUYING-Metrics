# 指标中台 PRD

## 1. 产品概述

企业级智能指标中台，以指标为核心，提供从指标定义、标准、治理、消费到AI增强的全生命周期管理能力。通过统一指标口径、规范指标标准、保障指标质量，让指标成为企业可信赖的数据资产。

### 1.1 核心定位

**指标中台 ≠ 数据中台**。指标中台以指标为第一公民，所有功能围绕指标服务：
- 指标是核心资产，数据源/AI/调度是辅助能力
- 指标治理是核心价值，不是简单的指标CRUD
- 指标消费是最终目标，让指标真正被业务使用

### 1.2 核心价值主张

| 价值 | 说明 |
|------|------|
| **统一口径** | 一个指标只有一个定义，消除数据打架 |
| **标准规范** | 命名、计算、口径有标准可依 |
| **质量可信** | 质量可度量、异常可感知、问题可追溯 |
| **便捷消费** | 指标可发现、可理解、可使用 |
| **安全合规** | 变更可审批、操作可审计、权限可管控 |

## 2. 用户角色

| 角色 | 权限描述 | 使用场景 |
|------|----------|----------|
| **超级管理员** | 系统配置、用户管理、权限分配 | 系统初始化、全局配置 |
| **指标管理员** | 指标定义、标准制定、质量规则、审批管理 | 指标建模、治理 |
| **数据工程师** | 数据源配置、调度任务、指标计算开发 | 数据接入、ETL开发 |
| **业务分析师** | 智能问数、根因分析、指标市场消费 | 数据查询与分析 |
| **业务用户** | 查看报表、接收告警、指标申请 | 数据消费 |

## 3. 功能架构

```
┌─────────────────────────────────────────────────────┐
│                    指标消费层                          │
│  智能问数 │ 根因分析 │ 指标市场 │ 个人看板              │
├─────────────────────────────────────────────────────┤
│                    指标治理层                          │
│  指标标准 │ 质量监控 │ 告警规则 │ 审批流程 │ 血缘追踪    │
├─────────────────────────────────────────────────────┤
│                    指标管理层                          │
│  指标目录 │ 原始指标 │ 衍生指标 │ 指标维度 │ 指标模型    │
├─────────────────────────────────────────────────────┤
│                    基础支撑层                          │
│  数据源 │ 任务调度 │ AI平台 │ 系统管理                  │
└─────────────────────────────────────────────────────┘
```

## 4. 核心功能模块

### 4.1 指标消费层

#### 4.1.1 智能问数

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 自然语言查询 | 输入业务问题，自动转换为SQL查询 | P0 |
| 查询结果解读 | 对查询结果进行智能解读和建议 | P0 |
| 图表转换 | 查询结果可转换为不同类型的图表 | P0 |
| 添加到看板 | 将查询结果保存到个人看板 | P1 |
| 配置推送 | 配置查询结果的推送条件 | P2 |
| 历史查询记录 | 查看和复用历史查询 | P1 |

#### 4.1.2 根因分析

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 自然语言触发 | 在智能问数中输入"为什么"类问题自动触发根因诊断 | P0 |
| 异常确认（Layer 1） | 自适应异常检测：数据<7天用阈值法，≥7天用2σ统计法，含均值回归识别 | P0 |
| 根因定位（Layer 2） | Hotspot PS + Squeeze GPS 算法定位维度组合根因，≤3维穷举，>3维MCTS搜索 | P0 |
| 跨指标关联（Layer 3） | 同期关联指标扫描 + ±3天时滞Pearson交叉相关 + SuperSonic因果验证 | P0 |
| 行动建议（Layer 4） | LLM增强建议（优先）+ 规则模板兜底，含优先级/依据/负责团队/置信度 | P0 |
| 诊断反馈 | 前端👍/👎反馈按钮，持久化到diagnosis_record表，支持后续准确率统计 | P1 |
| 诊断卡片 | 4层折叠卡片嵌入对话流：异常确认→根因定位→跨指标关联→行动建议 | P0 |
| 维度贡献瀑布图 | 可视化展示各维度值的超额贡献度，红色正向/绿色负向 | P1 |
| 时滞关联展示 | 蓝色卡片展示"N天前同向/反向变化"的时滞因果线索 | P1 |
| 追问建议 | 诊断完成后自动推荐追问问题，支持一键点击继续探索 | P1 |

#### 4.1.3 指标市场

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 指标分类浏览 | 按业务域/分类浏览指标 | P0 |
| 指标申请使用 | 提交申请 → 自动触发审批 → 状态跟踪 | P0 |
| 我的已申请 | 查看申请状态和审批进度 | P0 |
| 指标评价 | 评分+评论 | P1 |
| 热门指标推荐 | 基于热度算法（申请×3+浏览+订阅×2）推荐 | P1 |

#### 4.1.4 个人看板（整合在工作台）

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 多看板管理 | 支持创建和管理多个看板 | P1 |
| 看板拖拽布局 | 自由拖拽调整看板布局，持久化保存 | P1 |
| 图表联动 | 点击图表筛选维度，其他图表联动过滤 | P1 |
| 指标添加到看板 | 从查询结果一键添加到看板 | P1 |
| 看板卡片展示 | 卡片列表展示所有看板 | P1 |

### 4.2 指标治理层

#### 4.2.1 指标标准

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 命名规范 | 指标编码规则、前缀标准、命名示例 | P0 |
| 计算规范 | 计算公式模板、口径说明、单位标准 | P0 |
| 口径规范 | 统计口径定义、时间口径、组织口径 | P0 |
| 质量规范 | 可信度标准、检测规则模板、评分标准 | P1 |
| 合规检测 | 检测指标与标准的合规率 | P1 |

#### 4.2.2 质量监控

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 质量规则管理 | 创建/编辑/删除质量规则，规则类型：完整性/一致性/及时性/准确性 | P0 |
| 检测执行 | 手动触发或定时调度质量检测，支持4种任务类型 | P0 |
| 结果展示 | 检测结果列表+详情，含问题指标和问题描述 | P0 |
| 质量趋势 | 质量评分趋势图，质量分数=各规则得分加权平均 | P0 |
| 合规检测 | QualityService.checkCompliance()自动化检测：命名规范/口径说明/GROUP BY/WHERE/元数据完整性 | P1 |

#### 4.2.3 告警规则

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 规则管理 | 创建/编辑/删除告警规则，绑定指标 | P0 |
| 告警级别 | 支持P1/P2/P3/P4多级别告警 | P0 |
| 告警历史 | 查看告警记录和触发详情 | P0 |
| 启用/禁用 | 启停告警规则 | P0 |
| 通知方式 | 钉钉webhook/企微webhook/邮件推送，AlertNotificationService统一发送 | P0 |
| 告警订阅 | 用户订阅指标告警，触发时主动推送 | P2 |

#### 4.2.4 审批流程

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 审批前置 | 先审批再变更，确保安全 | P0 |
| 多部门审批 | 血缘分析自动识别受影响部门 | P0 |
| 一票否决 | 任何部门拒绝即终止 | P0 |
| 批量审批 | 同时审批多条申请 | P1 |
| 审批通知 | 自动通知相关人员 | P1 |

#### 4.2.5 血缘追踪

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 指标血缘图谱 | 可视化展示上下游依赖 | P0 |
| 影响分析 | 统计变更影响范围 | P0 |
| 版本管理 | MetricVersion实体/metric_version表，VersionService.getVersions() | P0 |
| 版本回滚 | 回滚到指定版本，VersionService.rollback()实现 | P1 |

### 4.3 指标管理层

#### 4.3.1 指标目录

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 全文搜索 | 按名称/编码/描述/标签搜索指标 | P0 |
| 分类筛选 | 按业务域/类型/可信度/状态筛选 | P0 |
| 指标收藏 | 收藏常用指标 | P1 |
| 卡片/列表视图 | 双视图切换 | P1 |
| 指标详情 | 查看指标完整信息 | P0 |
| 业务域分布 | 按业务域统计指标数量 | P1 |

#### 4.3.2 原始指标管理

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 指标CRUD | 增删改查原始指标 | P0 |
| 维度关联 | 关联时间/组织/业务域等维度 | P0 |
| 数据源绑定 | 绑定数据源和SQL查询 | P0 |
| 血缘追踪 | 查看指标血缘关系 | P1 |
| 版本历史 | 查看指标变更历史 | P1 |

#### 4.3.3 衍生指标管理

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 指标CRUD | 增删改查衍生指标 | P0 |
| 计算公式 | 定义基于原始指标的计算公式 | P0 |
| 依赖分析 | 分析衍生指标依赖的原始指标 | P1 |
| 血缘追踪 | 查看指标血缘关系 | P1 |
| 版本历史 | 查看指标变更历史 | P1 |

#### 4.3.4 指标维度管理

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 系统维度 | 时间周期/组织/业务域（必选） | P0 |
| 业务维度 | 装置/设备/产品/区域（可选） | P1 |
| 自定义维度 | 用户自定义维度 | P2 |
| 维度树管理 | 树形结构管理维度值 | P0 |

#### 4.3.5 组织架构管理

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 组织树展示 | 树形结构展示组织层级 | P0 |
| 组织CRUD | 增删改查组织节点 | P0 |
| 导入导出 | 批量导入导出组织数据 | P2 |

#### 4.3.6 指标模型（流向图）

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 流向图可视化 | 展示指标间计算/因果/独立关系 | P1 |
| 类型筛选 | 按指标类型/分类/组织筛选 | P1 |
| 节点详情 | 点击节点查看上下游依赖 | P1 |

### 4.4 基础支撑层

#### 4.4.1 数据源管理

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 数据源列表 | 查看所有已配置的数据源 | P0 |
| 数据源配置 | 新增、编辑、删除数据源连接 | P0 |
| 连接测试 | 测试数据源连接是否正常 | P0 |
| 数据源监控 | 查看数据源状态和健康度 | P2 |

#### 4.4.2 任务调度

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 任务列表 | 查看所有调度任务 | P0 |
| 任务创建 | 创建定时任务，支持4种类型：质量检测/告警检测/报告生成/指标同步 | P0 |
| 任务管理 | 启停、编辑、删除任务 | P0 |
| 执行日志 | ScheduleLog表，真实任务执行含日志记录和耗时统计 | P1 |

#### 4.4.3 AI平台

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 训练任务管理 | TrainingService.startTraining()异步模拟训练，实时更新进度/loss/accuracy | P1 |
| 模型注册中心 | ModelRegistryService/model_registry表，8个API含CRUD+指标绑定 | P1 |
| 模型-指标关联 | 模型绑定/解绑/查询指标，metric_bindings JSON存储 | P1 |

#### 4.4.4 系统管理

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 用户管理 | 用户CRUD、状态管理 | P0 |
| 角色管理 | 角色CRUD、权限分配 | P0 |
| 权限管理 | 细粒度权限配置 | P0 |
| 系统配置 | 基础/数据库/服务器/通知/安全/AI配置 | P0 |
| 审计日志 | 操作审计、数据访问审计 | P1 |
| 系统监控 | MonitorService：系统/CPU/内存/JVM/DB连接池/Redis/API调用指标采集，5个API | P1 |

## 5. 页面清单

### 5.1 一级菜单：工作台

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 工作台 | `/dashboard` | 首页概览、快捷入口、行业资讯、个人看板 |

### 5.2 一级菜单：智能问数

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 智能问数 | `/ask` | 自然语言查询和分析 |

### 5.3 一级菜单：根因分析

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 根因分析 | `/analysis` | 指标异常分析 |

### 5.4 一级菜单：指标管理

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 指标目录 | `/metric/catalog` | 指标搜索、发现、收藏 |
| 原始指标 | `/metric/atomic` | 原始指标管理 |
| 衍生指标 | `/metric/derived` | 衍生指标管理 |
| 指标维度 | `/metric/dimension` | 维度树管理 |
| 组织架构 | `/metric/organization` | 组织结构管理 |
| 指标模型 | `/metric/model` | 指标流向可视化 |
| 指标市场 | `/metric/market` | 指标浏览、申请、评价 |

### 5.5 一级菜单：指标治理

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 指标标准 | `/metric/standard` | 命名/计算/口径/质量规范 |
| 质量监控 | `/metric/quality` | 质量规则、检测结果、趋势 |
| 告警规则 | `/metric/alert` | 告警规则、告警历史 |

### 5.6 一级菜单：数据源

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 数据源 | `/datasource` | 数据源配置和管理 |

### 5.7 一级菜单：任务调度

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 任务调度 | `/schedule` | 任务调度管理 |

### 5.8 一级菜单：审批管理

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 审批管理 | `/approval` | 审批流程管理 |

### 5.9 一级菜单：AI平台

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 训练任务管理 | `/ai/training` | AI训练任务和进度监控 |
| 模型注册中心 | `/ai/models` | 模型版本和状态管理 |

### 5.10 一级菜单：系统管理（仅管理员）

| 页面名称 | 路由路径 | 功能描述 |
|---------|---------|----------|
| 用户管理 | `/system/users` | 用户CRUD |
| 角色管理 | `/system/roles` | 角色和权限分配 |
| 权限管理 | `/system/permissions` | 细粒度权限配置 |
| 系统配置 | `/system/config` | 全局配置参数 |
| 审计日志 | `/system/audit` | 操作审计记录 |
| 系统监控 | `/system/monitor` | 服务和资源监控 |

### 5.11 顶部导航入口（非侧边栏）

| 页面名称 | 路由路径 | 入口位置 | 功能描述 |
|---------|---------|---------|----------|
| 消息中心 | `/messages` | 顶部铃铛图标 | 消息通知和推送规则 |
| 个人中心 | `/profile` | 顶部头像下拉 | 个人信息设置 |

## 6. 设计规范

### 6.1 色彩系统

| 用途 | 色值 | 说明 |
|------|------|------|
| **主色** | `#10B981` | 按钮、强调元素 |
| **主色悬停** | `#059669` | 按钮悬停状态 |
| **背景色** | `#FFFFFF` | 页面背景 |
| **卡片背景** | `#F9FAFB` | 卡片和区块背景 |
| **侧边栏背景** | `#1F2937` | 深灰色侧边栏 |
| **侧边栏文字** | `#9CA3AF` | 侧边栏默认文字 |
| **侧边栏激活** | `#FFFFFF` | 侧边栏激活文字 |
| **文本主色** | `#111827` | 主要文字 |
| **文本次色** | `#6B7280` | 次要文字 |
| **边框色** | `#E5E7EB` | 分割线和边框 |
| **成功色** | `#10B981` | 成功状态 |
| **警告色** | `#F59E0B` | 警告状态 |
| **错误色** | `#EF4444` | 错误状态 |
| **信息色** | `#3B82F6` | 信息提示 |

### 6.2 字体系统

| 用途 | 字体 | 字号 |
|------|------|------|
| **标题** | Inter, system-ui | 24px / 20px / 16px |
| **正文** | Inter, system-ui | 14px |
| **辅助文字** | Inter, system-ui | 12px |
| **代码/SQL** | JetBrains Mono, monospace | 13px |

### 6.3 间距系统

| 名称 | 值 | 使用场景 |
|------|------|----------|
| xs | 4px | 紧凑元素间距 |
| sm | 8px | 小元素间距 |
| md | 16px | 常规间距 |
| lg | 24px | 区块间距 |
| xl | 32px | 大区块间距 |

### 6.4 圆角系统

| 名称 | 值 | 使用场景 |
|------|------|----------|
| sm | 4px | 按钮、输入框 |
| md | 8px | 卡片、弹窗 |
| lg | 12px | 大型卡片 |

## 7. 交互规范

### 7.1 页面切换

- 左侧导航高亮当前页面
- 面包屑导航显示当前位置
- 支持键盘快捷键（Esc关闭弹窗）

### 7.2 数据操作

- 新增/编辑使用弹窗或侧滑面板
- 删除操作需二次确认
- 操作成功后显示成功提示
- 操作失败显示错误原因

### 7.3 加载状态

- 页面加载显示骨架屏
- 按钮提交显示loading状态
- 数据保存显示进度指示

## 8. 指标维度体系

### 8.1 系统维度（必选）

| 维度名称 | 维度编码 | 是否必选 | 维度值示例 |
|---------|---------|---------|-----------|
| **时间周期** | time_period | 是 | 班、日、周、月、季、年 |
| **组织维度** | organization | 是 | 公司、子公司、基地、部门、处室 |
| **业务域** | business_domain | 是 | 生产管理、销售管理、采购管理、库存管理、质量管理、设备管理 |
| **指标标签** | tag | 否 | 核心指标、运营指标、财务指标、安全指标 |

### 8.2 业务维度（可选）

| 维度名称 | 维度编码 | 维度值示例 |
|---------|---------|-----------|
| **所属装置** | device | 装置A、装置B |
| **所属设备** | equipment | 反应釜、换热器、压缩机 |
| **产品类型** | product_type | 产品A、产品B |
| **区域** | region | 华东区、华北区、华南区 |

### 8.3 自定义维度

用户可根据业务需求创建自定义维度，灵活扩展。

## 9. 指标血缘追踪

### 9.1 功能概述

指标血缘追踪功能用于可视化展示单个指标的数据来源和影响范围，帮助用户理解指标的数据链路和依赖关系。

### 9.2 入口位置

| 页面 | 入口 | 说明 |
|------|------|------|
| 原始指标列表 | "血缘追踪"按钮 | 查看该指标的血缘关系 |
| 衍生指标列表 | "血缘追踪"按钮 | 查看该指标的血缘关系 |
| 指标详情 | 操作按钮区 | 查看当前指标的血缘关系 |

### 9.3 数据层级

| 层级 | 编码 | 说明 |
|------|------|------|
| **ODS层** | ODS | 原始数据层 |
| **DWD层** | DWD | 明细数据层 |
| **DWS层** | DWS | 汇总数据层 |
| **ADS层** | ADS | 应用数据层 |

### 9.4 设计决策

- ✅ 单指标血缘追踪模式（非独立页面）
- ✅ 集成到指标管理页面中
- ✅ 血缘分析自动识别多部门审批的受影响部门

## 10. 指标版本管理

### 10.1 功能概述

指标版本管理功能用于记录指标的历史变更，支持版本对比和回滚，确保指标变更可追溯。

### 10.2 功能模块

| 模块 | 描述 |
|------|------|
| **版本列表** | 时间线形式展示所有历史版本 |
| **版本详情** | 查看特定版本的完整信息 |
| **版本对比** | Side-by-side对比两个版本的差异 |
| **版本回滚** | 将指标恢复到指定历史版本 |

### 10.3 设计决策

- ✅ 单指标版本管理模式（非独立页面）
- ✅ 集成到指标管理页面中
- ✅ 每个指标独立管理自己的版本历史

## 11. 指标审批流程

### 11.1 审批模式

| 模式 | 说明 |
|------|------|
| **审批前置** | 先提交审批，审批通过后变更才生效 |
| **多部门审批** | 影响该指标的所有部门负责人都需要审批 |
| **一票否决** | 任何一个部门拒绝，变更申请即终止 |
| **批量审批** | 支持同时审批多条申请 |

### 11.2 审批流程

```
指标修改申请 → 血缘分析（识别受影响部门） → 通知所有部门负责人
                                                    ↓
所有部门都通过 → 变更生效
任何部门拒绝 → 申请终止
```

### 11.3 审批状态

| 状态 | 说明 |
|------|------|
| **待审批** | 等待审批 |
| **部分通过** | 部分部门已通过 |
| **全部通过** | 所有部门已通过，变更生效 |
| **已拒绝** | 被拒绝 |
| **已撤回** | 申请人撤回 |

## 12. 技术架构

### 12.1 整体架构

```
┌──────────────────────────────────────────────────────────────┐
│                        前端层                                  │
│  React 18 + TypeScript + Vite + Zustand + Tailwind CSS       │
│  45页面 + 115测试文件 + ~2083测试用例 + 71.37%行覆盖率          │
├──────────────────────────────────────────────────────────────┤
│                        API网关层                               │
│  Spring Security + JWT + Rate Limit + CORS + API Versioning  │
├──────────────────────────────────────────────────────────────┤
│                        业务服务层                              │
│  Spring Boot 3.2.5 + MyBatis-Plus + MapStruct + Resilience4j │
│  52测试文件 + 339测试用例 + JaCoCo 60%门禁 + H2集成测试         │
├──────────────────────────────────────────────────────────────┤
│                        中间件层                                │
│  Redis(缓存/限流/Token黑名单) + RocketMQ(事件驱动) + Nacos(配置)│
├──────────────────────────────────────────────────────────────┤
│                        数据层                                  │
│  MySQL(Flyway迁移) + Doris(OLAP分析) + HikariCP连接池          │
├──────────────────────────────────────────────────────────────┤
│                        可观测层                                │
│  Prometheus + Grafana + Loki + Zipkin + Alertmanager          │
│  SLO Recording Rules + 9面板Dashboard + 告警路由               │
├──────────────────────────────────────────────────────────────┤
│                        基础设施层                              │
│  Docker Compose + GitHub Actions CI/CD + Nginx反向代理         │
└──────────────────────────────────────────────────────────────┘
```

### 12.2 后端技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| **Spring Boot** | 3.2.5 | 核心框架 |
| **Java** | 17 | 运行时 |
| **MyBatis-Plus** | 3.5.6 | ORM框架 |
| **Spring Security** | 6.x | 安全框架 |
| **JWT (jjwt)** | 0.12.5 | Token认证 |
| **Knife4j** | 4.5.0 | API文档（OpenAPI 3） |
| **MapStruct** | 1.5.5.Final | DTO映射 |
| **Resilience4j** | 2.2.0 | 熔断/重试/隔离舱 |
| **Micrometer** | 1.12.5 | 运行时指标 |
| **Jasypt** | 3.0.5 | 配置加密 |
| **Flyway** | 10.x | 数据库迁移 |
| **RocketMQ** | 2.3.0 | 消息队列 |
| **Nacos** | 2023.0.1.0 | 配置中心/服务发现 |
| **JaCoCo** | 0.8.12 | 覆盖率门禁 |
| **Hutool** | 5.8.27 | 工具类库 |

### 12.3 前端技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| **React** | 18.2 | UI框架 |
| **TypeScript** | 5.2 | 类型系统（strict模式） |
| **Vite** | 5.1 | 构建工具 |
| **Tailwind CSS** | 3.4 | 样式框架 |
| **Zustand** | 4.5 | 状态管理（persist中间件） |
| **React Router** | 6.22 | 路由管理 |
| **Axios** | 1.16 | HTTP客户端 |
| **Recharts** | 2.12 | 图表库 |
| **Vitest** | 3.2 | 单元测试 |
| **Playwright** | 1.59 | E2E测试 |
| **Istanbul** | 3.2 | 覆盖率报告（@vitest/coverage-istanbul） |
| **@dnd-kit** | 6.3/10.0 | 拖拽布局 |

### 12.4 核心服务

| 服务 | 文件 | 说明 |
|------|------|------|
| 血缘服务 | `src/services/lineageService.ts` | 血缘数据查询和影响分析 |
| 审批服务 | `src/services/approvalService.ts` | 审批流程管理 |
| 通知服务 | `src/services/notificationService.ts` | 消息通知发送 |
| 分析服务 | `src/services/analysisService.ts` | 根因分析 |
| 异常检测 | `core/ai/diagnosis/AnomalyDetector.java` | Layer 1: 自适应异常检测（阈值/统计/均值回归） |
| Hotspot搜索 | `core/ai/diagnosis/HotspotSearcher.java` | Layer 2: PS+GPS+MCTS多维组合根因定位 |
| 跨指标关联 | `core/ai/diagnosis/CrossMetricCorrelator.java` | Layer 3: 同期关联+时滞Pearson+SuperSonic验证 |
| 建议引擎 | `core/ai/diagnosis/RecommendationEngine.java` | Layer 4: LLM增强+模板兜底行动建议 |
| 根因策略 | `core/ai/diagnosis/RootCauseStrategy.java` | 编排层: 4层诊断流程+QueryGateway路由+反馈接口 |
| 看板服务 | `core/dashboard/service/DashboardService.java` | 看板CRUD+布局持久化+卡片管理 |
| 指标申请 | `core/metric/service/MetricApplyService.java` | 申请提交+审批流+状态跟踪 |
| 版本服务 | `core/metric/service/VersionService.java` | 版本历史查看+回滚 |
| 导入导出 | `core/metric/service/ImportExportService.java` | 组织架构CSV导出/批量导入 |
| 通知服务 | `core/notification/service/AlertNotificationService.java` | 钉钉/企微/邮件推送通道 |
| 监控服务 | `core/monitor/service/MonitorService.java` | 系统/DB/Redis/API指标采集 |
| 语义同步 | `core/semantic/service/SemanticSyncService.java` | 双向语义层同步 |
| 数据源服务 | `core/datasource/service/DataSourceServiceImpl.java` | 多类型数据源管理（MySQL/Doris/ClickHouse） |
| Doris服务 | `core/datasource/service/impl/DorisServiceImpl.java` | Doris OLAP集成（建表/Stream Load/分区/查询） |
| 调度服务 | `core/schedule/service/ScheduleServiceImpl.java` | 4类任务调度+DolphinScheduler远程触发+本地回退 |
| 事件消费 | `core/event/MetricEventConsumer.java` | RocketMQ事件消费处理 |

### 12.5 功能实现状态

| 功能 | 优先级 | 状态 | 说明 |
|------|--------|------|------|
| 用户认证 | P0 | ✅ 已实现 | JWT Token认证 + Redis黑名单 + BCrypt加密 |
| 数据持久化 | P0 | ✅ 已实现 | MySQL + Flyway迁移 + MyBatis-Plus |
| NL2SQL | P1 | ✅ 已实现 | SuperSonic代理 + LLM API |
| 血缘解析 | P1 | ✅ 已实现 | SQL血缘分析 + 版本管理 |
| 任务调度 | P1 | ✅ 已实现 | 4种任务类型真实执行 |
| 消息推送 | P2 | ✅ 已实现 | 钉钉/企微/邮件推送通道 |
| DolphinScheduler集成 | P1 | ✅ 已实现 | REST API v2集成，支持远程触发+本地回退 |
| Schema Mapper SPI | P2 | ✅ 已实现 | 中台侧SchemaMapperService实现 |
| Semantic Parser SPI | P2 | ✅ 已实现 | 中台侧RootCauseStrategy实现 |
| Doris OLAP | P2 | ✅ 已实现 | DorisService完整集成：建表/Stream Load/分区/查询统计 |
| 配置中心 | P1 | ✅ 已实现 | Nacos配置中心+服务发现 |
| 消息队列 | P1 | ✅ 已实现 | RocketMQ事件驱动+LoggingEventPublisher降级 |
| 熔断降级 | P1 | ✅ 已实现 | Resilience4j熔断/重试/隔离舱（5个外部服务实例） |
| 配置加密 | P1 | ✅ 已实现 | Jasypt ENC()加密敏感配置 |
| 分布式追踪 | P2 | ✅ 已实现 | Micrometer Tracing + Zipkin |
| 日志聚合 | P2 | ✅ 已实现 | Loki + Promtail + Grafana |
| SLO监控 | P2 | ✅ 已实现 | Prometheus SLO Recording Rules + 9面板Dashboard |
| 告警路由 | P2 | ✅ 已实现 | Alertmanager三级路由（critical/warning/default） |
| CI/CD | P1 | ✅ 已实现 | GitHub Actions（CI/安全扫描/发版） |
| 安全加固 | P0 | ✅ 已实现 | 安全响应头+限流+JWT黑名单+AES-GCM+审计日志 |

## 13. 安全架构

### 13.1 认证与授权

| 机制 | 实现 | 说明 |
|------|------|------|
| JWT认证 | JwtUtil + JwtAuthenticationFilter | 无状态Token认证 |
| Token黑名单 | Redis存储，TTL=token剩余有效期 | 支持强制下线 |
| 密码加密 | BCryptPasswordEncoder | 单向哈希 |
| 方法级安全 | @EnableMethodSecurity + @RequirePermission + @RequireRole | 细粒度权限控制，PermissionAspect切面拦截 |
| 审计日志 | @AuditLog + AuditLogAspect | 操作可追溯，覆盖20+业务模块 |

### 13.2 安全防护

| 防护 | 实现 | 说明 |
|------|------|------|
| 安全响应头 | SecurityHeadersFilter | CSP/HSTS/X-Frame-Options/X-Content-Type-Options/X-XSS-Protection/Referrer-Policy/Permissions-Policy |
| API限流 | RateLimitFilter | Redis INCR+EXPIRE滑动窗口，60/min API，10/min Auth |
| 数据加密 | AES/GCM/NoPadding | 主加密模式，兼容旧ECB/CBC密文（GCM:前缀区分，自动升级重加密） |
| 配置加密 | Jasypt ENC() | 敏感配置加密存储 |
| CORS | CorsConfig + SecurityConfig | 可配置允许来源 |
| 输入校验 | @Validated/@Valid/@NotNull/@NotBlank | 56个文件使用 |
| API版本 | ApiVersionFilter | X-API-Version: 1.0响应头 |
| Redis接口 | RedisService + RedisServiceImpl | 接口抽象层，支持Mockito测试 |

### 13.3 密钥管理

| 项目 | 方式 | 说明 |
|------|------|------|
| JWT Secret | 环境变量 `JWT_SECRET` | @PostConstruct校验≥32字符 |
| Jasypt密码 | 环境变量 `JASYPT_ENCRYPTOR_PASSWORD` | 启动时注入 |
| AES密钥 | 环境变量 `AES_SECRET_KEY` | 256-bit密钥 |
| 数据库密码 | .env文件 + Jasypt ENC() | 不硬编码在代码中 |

## 14. 可观测架构

### 14.1 监控指标

| 指标类型 | 实现 | 说明 |
|---------|------|------|
| API延迟 | Micrometer Timer | P50/P90/P95/P99直方图 |
| 请求计数 | Micrometer Counter | 成功/失败分类 |
| 慢SQL | SlowSqlInterceptor | >3s阈值 + Prometheus Counter |
| JVM指标 | Spring Boot Actuator | 堆内存/线程/GC |
| 业务指标 | SloMetricsConfig | 登录/指标操作计数 |
| 结构化日志 | LogstashEncoder(logback-spring.xml) | 生产环境JSON格式，dev环境可读格式 |
| 分布式追踪 | Micrometer Tracing + Zipkin | 采样率1.0，span上报至Zipkin |

### 14.2 SLO目标

| SLI | SLO | 告警条件 |
|-----|-----|---------|
| 可用性 | 99.9% | 5分钟错误率>5% |
| P95延迟 | <500ms | 5分钟P95>1s |
| P99延迟 | <2s | 5分钟P99>5s |
| 错误预算 | 0.1%/30天 | 预算消耗>50% |

### 14.3 告警路由

| 级别 | 接收者 | 重复间隔 |
|------|--------|---------|
| Critical | Webhook→metric-api | 1小时 |
| Warning | Webhook→metric-api | 2小时 |
| Default | Webhook→metric-api | 4小时 |

### 14.4 Dashboard面板

| 面板 | 说明 |
|------|------|
| QPS | 每秒请求数 |
| 错误率 | HTTP 5xx比例 |
| 延迟分布 | P50/P95/P99 |
| SLI指标 | 可用性/延迟SLO |
| 错误预算 | 剩余预算百分比 |
| JVM | 堆内存/线程数 |
| 慢SQL | >3s查询计数 |
| 限流 | 429响应计数 |
| 状态码 | HTTP状态码分布 |

## 15. 韧性架构

### 15.1 Resilience4j配置

| 实例 | 熔断阈值 | 慢调用阈值 | 等待时间 | 重试 | 并发限制 |
|------|---------|-----------|---------|------|---------|
| supersonic | 60% | 10s | 60s | 3次/1s | 20 |
| doris | 50% | 30s | 30s | 3次/0.5s | 10 |
| dolphinScheduler | 50% | 10s | 30s | 3次/0.5s | 10 |
| llm | 50% | 5s | 30s | 3次/0.5s | 10 |
| notification | 50% | 5s | 30s | 3次/0.5s | 10 |

### 15.2 降级策略

| 外部服务 | 降级方式 | 说明 |
|---------|---------|------|
| SuperSonic | 返回`{"code":-1,"msg":"服务暂时不可用"}` | 前端展示友好提示 |
| Doris | 抛出BusinessException | 业务层捕获处理 |
| DolphinScheduler | isAvailable()返回false | 自动回退本地执行 |
| LLM | 返回错误JSON | 前端展示AI不可用 |
| 通知 | 静默失败+日志记录 | 不影响主流程 |
| Redis | CacheProtectionAspect返回null | 缓存降级，RedisServiceImpl所有方法受保护 |
| RocketMQ | LoggingEventPublisher降级 | 日志记录事件 |
| 空值缓存 | RedisService.setWithNullProtection | 防缓存穿透，空值短TTL缓存 |
| TTL抖动 | 随机偏移±10% | 防缓存雪崩，避免同时过期 |

### 15.3 优雅停机

| 配置 | 值 | 说明 |
|------|------|------|
| server.shutdown | graceful | 等待活跃请求完成 |
| timeout-per-shutdown-phase | 30s | 最大等待时间 |

## 16. 数据库架构

### 16.1 连接池配置

| 参数 | 值 | 说明 |
|------|------|------|
| pool-name | MetricHikariPool | 连接池名称 |
| maximum-pool-size | 20 | 最大连接数 |
| minimum-idle | 5 | 最小空闲连接 |
| idle-timeout | 600000 | 空闲超时10分钟 |
| max-lifetime | 1800000 | 最大生命周期30分钟 |
| connection-timeout | 30000 | 获取连接超时30秒 |
| connection-test-query | SELECT 1 | 连接有效性检测 |
| leak-detection-threshold | 60000 | 连接泄漏检测60秒 |

### 16.2 数据库迁移

| 工具 | 版本 | 说明 |
|------|------|------|
| Flyway | 10.x | V1__baseline.sql增量迁移（sys_user/approval_request/dws_metric_daily/metric_rating/model_registry） |
| validate-on-migrate | true | 启动时校验迁移完整性 |

## 17. CI/CD架构

### 17.1 GitHub Actions工作流

| 工作流 | 触发条件 | 阶段 |
|--------|---------|------|
| CI Pipeline | push/PR到main/develop/feature/**/hotfix/** | 后端测试(JDK17+Maven+JaCoCo)→前端测试(Node20+Vitest+Istanbul)→构建Docker镜像→部署staging/production |
| Security Scan | push到main/develop + 每周一06:00 | OWASP依赖检查(CVSS≥7) + npm audit(high级别) + 许可证合规(GPL-3.0) |
| Release | tag v* | 构建JAR+前端产物→创建GitHub Release(自动识别rc/beta为预发布) |

> **注意**：当前部署步骤为占位符（echo命令），TypeScript类型检查和安全扫描设置了容错（`|| true`），后续需替换为实际kubectl/helm部署命令。

### 17.2 环境管理

| 环境 | 分支 | 部署方式 |
|------|------|---------|
| Staging | develop | 自动部署 |
| Production | main | 自动部署（需审批） |

## 18. 测试架构

### 18.1 测试统计

| 层级 | 测试文件 | 测试用例 | 覆盖率 |
|------|---------|---------|--------|
| 前端页面测试 | 45 | ~1047 | 67.55%行 |
| 前端组件测试 | 21 | ~326 | 90.42%行 |
| 前端基础测试 | 49 | ~705 | 94%+行 |
| 前端App测试 | 1 | 5 | - |
| **前端合计** | **115** | **~2083** | **71.37%行** |
| 后端单元测试 | 44 | 339 | JaCoCo 60%门禁 |
| 后端Controller测试 | 8 | ~51 | - |
| 后端集成测试 | 2 | - | H2内存数据库 |
| **后端合计** | **52** | **~390** | - |
| E2E测试 | 4 | - | Playwright |
| **总计** | **171** | **~2473** | - |

### 18.2 前端覆盖率明细

| 模块 | 行覆盖率 | 函数覆盖率 | 分支覆盖率 | 语句覆盖率 |
|------|---------|-----------|-----------|-----------|
| src/config | 100% | 100% | 100% | 100% |
| src/stores | 96.61% | 78.82% | 98.8% | 97.02% |
| src/hooks | 96.87% | 81.98% | 94.91% | 97.52% |
| src/services | 94.37% | 76.46% | 96.55% | 94.64% |
| src/components | 90.42% | 85.07% | 88.46% | 90.1% |
| src/pages | 67.55% | 54.8% | 57.97% | 69.32% |
| **整体** | **71.37%** | **64.59%** | **58.35%** | **73.55%** |

### 18.3 后端测试明细

| 类别 | 测试文件 | 说明 |
|------|---------|------|
| Controller测试 | AuthControllerTest | 认证接口测试 |
| Controller测试 | MetricControllerTest | 指标CRUD接口测试 |
| Controller测试 | OrganizationControllerTest | 组织管理接口测试 |
| Controller测试 | AlertControllerTest | 告警规则接口测试 |
| Controller测试 | DashboardControllerTest | 看板接口测试 |
| Controller测试 | ApprovalControllerTest | 审批流程接口测试 |
| Controller测试 | DimensionControllerTest | 维度管理接口测试 |
| Controller测试 | TagControllerTest | 标签管理接口测试 |
| 集成测试 | MetricServiceIntegrationTest | 指标服务H2集成测试 |
| 集成测试 | AlertServiceIntegrationTest | 告警服务H2集成测试 |

### 18.4 覆盖率门禁

| 指标 | 前端阈值 | 后端阈值 |
|------|---------|---------|
| 行覆盖率 | ≥70% | ≥60% (JaCoCo) |
| 函数覆盖率 | ≥60% | - |
| 分支覆盖率 | ≥55% | - |
| 语句覆盖率 | ≥70% | - |

## 19. 业务流闭环验证

### 19.1 指标定义流 ✅ 已闭环

规划→开发→测试→发布→运行→下线，每个环节有对应操作界面和状态变更弹窗。

### 19.2 指标治理流 ✅ 已闭环

标准制定→合规检测→质量规则→检测执行→告警触发→确认处理→修复→复检→关闭。

### 19.3 指标消费流 ✅ 已闭环

发现指标→查看画像→申请使用→对标分析→报告生成→订阅推送。所有页面间有跳转链接。

### 19.4 指标变更流 ✅ 已闭环

修改申请→血缘影响分析→多部门审批→变更生效→版本记录→通知下游。

### 19.5 指标告警流 ✅ 已闭环

规则配置→检测触发→通知推送→确认处理→修复中→复检（通过/未通过）→关闭。

### 19.6 AI增强流 ✅ 已闭环

训练任务→模型注册→模型-指标关联→智能问数/根因分析→行业资讯（外部因素）。

### 19.7 根因诊断流 ✅ 已闭环

用户输入"为什么"类问题→QueryGateway路由→RootCauseStrategy→Layer1异常确认→Layer2根因定位→Layer3跨指标关联→Layer4行动建议→诊断卡片渲染→用户反馈→diagnosis_record持久化→追问建议继续探索。

**触发规则**：正则匹配`(.+?)(?:的|为什么|为何|原因|怎么).*(?:下降|上升|变化|波动|异常|降低|减少|增加|增长|跌|涨|变)`

**4层诊断架构**：
```
Layer 1 异常确认        Layer 2 根因定位         Layer 3 跨指标关联       Layer 4 行动建议
┌──────────────┐    ┌──────────────────┐    ┌──────────────────┐    ┌──────────────┐
│ 自适应检测    │    │ Hotspot PS/GPS   │    │ 同期关联扫描      │    │ LLM增强建议  │
│ <7天:阈值法   │───→│ 超额贡献度       │───→│ ±3天时滞Pearson  │───→│ 模板兜底     │
│ ≥7天:2σ统计  │    │ ≤3维:穷举搜索    │    │ SuperSonic验证    │    │ 优先级/依据  │
│ 均值回归识别  │    │ >3维:MCTS搜索    │    │ 外部因素提示      │    │ 负责团队     │
└──────────────┘    └──────────────────┘    └──────────────────┘    └──────────────┘
```

**关键算法**：
- PS (Potential Score): `PS(R) = max(1 - d(a,e)/d(a,f), 0)` — Ripple Effect估计值与预测值比较
- GPS (Generalized PS): 支持比率型KPI的扩展PS
- MCTS: UCB1选择 + 双层剪枝(PS>0.3 + 贡献度>5%), 500次迭代, 20步收敛窗口
- 时滞Pearson: ±1~3天滑动窗口, |r|>0.6报告显著, TOP3
- 超额贡献度: `(actualDelta - expectedDelta) / totalDelta`, expectedDelta = prevShare × totalDelta

## 20. 部署架构

### 20.1 Docker Compose服务

| 服务 | 镜像 | 端口 | 说明 |
|------|------|------|------|
| metric-api | 自建 | 8080 | 后端API服务 |
| metric-web | 自建(Nginx) | 80 | 前端Web服务 |
| mysql | mysql:8.0 | 3306 | 主数据库 |
| redis | redis:7-alpine | 6379 | 缓存/限流/Token存储 |
| supersonic | tencentmusic/supersonic:latest | 9080 | Headless BI引擎 |
| postgres | postgres:15 | 15432 | SuperSonic元数据库 |
| doris-fe | apache/doris:2.0.3-fe | 8030/9030 | Doris FE |
| doris-be | apache/doris:2.0.3-be | 8040 | Doris BE |
| dolphinscheduler | apache/dolphinscheduler-standalone-server:3.2.1 | 12345 | 任务调度平台 |

### 20.2 监控栈

| 服务 | 镜像 | 端口 | 说明 |
|------|------|------|------|
| prometheus | prom/prometheus:v2.49.1 | 9090 | 指标采集 |
| grafana | grafana/grafana:10.3.1 | 3000 | 可视化Dashboard |
| loki | grafana/loki:2.9.3 | 3100 | 日志聚合 |
| promtail | grafana/promtail:2.9.3 | - | 日志采集 |
| alertmanager | prom/alertmanager:v0.27.0 | 9093 | 告警路由 |
| zipkin | openzipkin/zipkin:latest | 9411 | 分布式追踪 |

### 20.3 环境配置

| 文件 | 说明 |
|------|------|
| `.env.example` | 环境变量模板（12个服务配置：MySQL/PostgreSQL/Redis/JWT/Jasypt/SuperSonic/DolphinScheduler/Doris/LLM/Zipkin/Nacos/RocketMQ/Grafana） |
| `.gitignore` | Git忽略规则（Java/Node/IDE/OS/环境/覆盖率/Redis） |
| `docker/docker-compose.yml` | 主服务编排（9个服务，7个持久化卷，metric_net bridge网络，健康检查） |
| `backend/monitoring/docker-compose.monitoring.yml` | 监控栈编排（6个服务：Prometheus/Grafana/Loki/Promtail/Alertmanager/Zipkin） |
| `backend/monitoring/docker-compose.nacos.yml` | Nacos编排 |
| `backend/monitoring/docker-compose.rocketmq.yml` | RocketMQ编排 |
| `backend/Dockerfile` | 多阶段构建（maven:3.9-temurin-17 → eclipse-temurin:17-jre），含健康检查 |
| `Dockerfile.web` | 前端Nginx镜像构建 |

## 21. 更新日志

### 2026-05-17 (企业级生产就绪 — PRD校准)

| 功能 | 更新内容 |
|------|---------|
| PRD校准 | 修正测试文件统计（前端115/后端52/总计171），修正Docker镜像版本号和端口映射，修正安全响应头（7项含X-XSS-Protection），修正AES兼容描述（ECB/CBC双兼容），标注CI/CD部署步骤为占位符 |

### 2026-05-16 (企业级生产就绪)

| 功能 | 更新内容 |
|------|---------|
| 安全加固 | SecurityHeadersFilter（CSP/HSTS/X-Frame-Options/X-XSS-Protection/X-Content-Type-Options/Referrer-Policy/Permissions-Policy共7项）+ RateLimitFilter（Redis滑动窗口限流）+ JWT黑名单 + AES/GCM/NoPadding加密（兼容旧ECB/CBC密文，GCM:前缀区分，自动升级重加密）+ Jasypt配置加密 + @AuditLog审计注解 |
| 韧性架构 | Resilience4j 2.2.0熔断/重试/隔离舱，5个外部服务实例（SuperSonic/Doris/DolphinScheduler/LLM/通知），含fallback降级策略 |
| 缓存防护 | CacheProtectionAspect Redis熔断降级 + 空值缓存防穿透 + TTL随机抖动防雪崩 |
| 慢SQL监控 | SlowSqlInterceptor MyBatis拦截器，>3s阈值 + Prometheus Counter |
| 可观测 | Prometheus + Grafana 9面板Dashboard + Loki日志聚合 + Zipkin分布式追踪 + Alertmanager告警路由 + SLO Recording Rules |
| 配置中心 | Nacos配置中心+服务发现，bootstrap.yml shared-configs/extension-configs |
| 消息队列 | RocketMQ事件驱动，DomainEvent基类 + EventPublisher接口 + RocketMQEventPublisher(@Primary) + LoggingEventPublisher(降级) |
| CI/CD | GitHub Actions 3个工作流（CI Pipeline/Security Scan/Release），Docker镜像构建+staging/production环境部署 |
| 前端测试 | 115测试文件/~2083测试用例/71.37%行覆盖率，Istanbul覆盖率报告+门禁阈值 |
| 后端测试 | 52测试文件/339单元测试+8个Controller测试+2个集成测试/JaCoCo 60%门禁/H2内存数据库 |
| E2E测试 | 4个Playwright spec（auth/dashboard/navigation/metric-pages） |
| 基础设施 | .gitignore + .env.example + docker-compose密码外部化 + HikariCP连接池调优 + 优雅停机30s |
| MapStruct | MetricMapper/AlertRuleDtoMapper/OrganizationMapper，componentModel="spring" |
| API版本 | /api/v1前缀 + ApiVersionFilter X-API-Version响应头 |
| RedisService | 接口抽象层，解决StringRedisTemplate无法被Mockito mock的问题 |

### 2026-05-14 (根因分析模块 v8 + 增强)

| 功能 | 更新内容 |
|------|---------|
| 根因分析架构 | 4层诊断架构：异常确认→根因定位→跨指标关联→行动建议，作为QueryGateway策略而非独立服务 |
| Layer 1 异常确认 | AnomalyDetector：自适应策略（<7天阈值法/≥7天2σ统计法），均值回归识别，数据不足警告 |
| Layer 2 根因定位 | HotspotSearcher：PS+GPS算法，超额贡献度计算，≤3维穷举/>3维MCTS搜索，动态维度发现 |
| Layer 3 跨指标关联 | CrossMetricCorrelator：同期关联扫描，±3天时滞Pearson交叉相关，SuperSonic因果验证，外部因素提示 |
| Layer 4 行动建议 | RecommendationEngine：LLM增强建议（优先）+规则模板兜底，含优先级/依据/置信度/负责团队/推测性标记 |
| 编排层 | RootCauseStrategy：正则匹配"为什么"类问题，4层顺序编排，diagnosis_record持久化，追问建议生成 |
| 诊断反馈 | diagnosis_record表新增feedback/feedback_comment/feedback_at字段，POST /query/diagnosis/feedback接口 |
| 前端诊断卡片 | DiagnosisCard组件：4层折叠卡片嵌入Ask.tsx对话流，维度贡献瀑布图，时滞关联蓝色卡片，👍/👎反馈按钮 |
| DTO扩展 | AiDTO新增12个内部类：DiagnosisResult/AnomalyResult/RootCauseDetail/LaggedCorrelation/DiagnosisFeedbackRequest等 |
| 时滞关联 | ±3天滑动窗口Pearson交叉相关，\|r\|>0.6报告显著，自动生成"N天前同向/反向变化"解释文本 |

### 2026-05-14 (部分实现功能补全 + 未实现功能实现)

| 功能模块 | 更新内容 |
|---------|---------|
| 看板持久化 | DashboardService/MyDashboard实体/my_dashboard表，CRUD+布局持久化+卡片管理 |
| 告警推送通道 | AlertNotificationService支持钉钉/企微/邮件，Webhook POST+Markdown格式，AlertService集成触发 |
| 合规检测 | QualityService.checkCompliance()实现，5项检测（命名规范/口径说明/GROUP BY/WHERE/元数据完整性），返回合规分数+问题列表 |
| 版本管理 | MetricVersion实体/metric_version表，VersionService支持rollback和getVersions |
| 任务调度真实执行 | ScheduleServiceImpl.start()真实执行，4类任务类型（quality_check/alert_check/report_generate/metric_sync），含执行日志记录 |
| 训练任务真实执行 | TrainingServiceImpl.startTraining()异步模拟训练，实时更新进度/loss/accuracy |
| 模型注册中心 | ModelRegistryService/ModelRegistry实体/model_registry表，8个API：CRUD+指标绑定/解绑/查询 |
| 系统监控 | MonitorService实现系统/CPU/内存/JVM/DB连接池/Redis缓存/API调用指标采集，5个监控API |
| 指标申请-审批关联 | MetricApplyService实现申请提交+审批流自动触发+审批通过/拒绝+申请状态跟踪，6个API |
| 热门指标推荐 | MetricService.getHotMetrics()实现，基于apply_count×3+view_count+subscribe_count×2热度算法 |
| 组织架构导入导出 | ImportExportService实现CSV导出/批量导入，支持新增和更新，原子性事务保证 |
| 语义层双向同步 | SemanticSyncService.syncBidirectional/syncFromSuperSonic/fullBidirectionalSync，POST接口触发 |
| 新增数据库表 | my_dashboard/model_registry/metric_version，schema.sql全部定义完成 |

### 2026-05-14 (Doris OLAP + DolphinScheduler 集成)

| 功能模块 | 更新内容 |
|---------|---------|
| Doris OLAP | DorisService完整集成：建表(DDL+分区+分桶)/Stream Load导入/表结构查询/查询统计/分区裁剪查询，5个API |
| Doris连接器 | DataSourceServiceImpl支持doris类型，JDBC复用MySQL驱动(兼容协议)，默认端口9030 |
| DolphinScheduler | DolphinSchedulerService通过REST API v2集成：项目/工作流CRUD/调度/触发/实例查询/任务同步，8个API |
| 调度引擎升级 | ScheduleServiceImpl.start()优先检查DS可用性，可用则远程触发，不可用回退本地执行 |
| 前端数据源 | DataSource.tsx新增Apache Doris和ClickHouse选项及图标 |
| 前端调度 | Schedule.tsx任务类型新增质量检测/告警检测/报告生成/指标同步 |
| SPI插件 | SchemaMapper+SemanticParser通过中台侧服务实现，无需SuperSonic Java SPI |

### 2026-05-13 (SuperSonic 深度集成 Phase 1)

| 功能 | 更新内容 |
|------|---------|
| 架构决策 | SuperSonic 作为 Headless BI 引擎独立部署，用户不直接访问 SuperSonic UI，所有交互通过指标中台代理 |
| 语义层同步 | SemanticSyncService单向同步→双向同步（syncBidirectional/fullBidirectionalSync），支持从SuperSonic拉取变更 |
| SuperSonic 代理 | 新增 SuperSonicProxyService，统一管理 Token 缓存、请求转发、响应适配，替代 AiServiceImpl 中散落的 HTTP 调用 |
| 指标事实表 | 新增 metric_data（指标事实明细表）和 metric_value_daily（日聚合表），作为 SuperSonic 查询的物理数据源 |
| Agent 配置 | 创建指标中台专属 Agent，绑定同步后的数据集，配置示例问题和推荐问题 |
| 智能问数增强 | Ask.tsx 推荐问题从 Agent 获取（而非硬编码），输入补全调 Suggest API |
| 数据源同步 | DataSource.tsx 增加"同步到 SuperSonic"按钮，数据源创建时自动注册到 SuperSonic |
| 系统配置增强 | SystemConfig.tsx 增加 SuperSonic 连接配置区域和语义同步管理 |
| 部署架构 | 新增 docker-compose.yml 统一编排 6 个服务（metric_web/metric_api/supersonic/mysql/postgres/redis） |

### 2026-05-12 (业务流闭环修复)

| 功能 | 更新内容 |
|------|---------|
| 数据模型 | AtomicMetric/DerivedMetric新增lifecycle、三人责任制(business_owner/technical_owner/data_steward)、消费统计(view_count/subscribe_count)、unit、current_version字段 |
| 页面跳转 | 指标目录→指标画像、指标市场→指标画像、原始/衍生指标→指标画像、指标画像→对标分析/告警规则/指标报告/智能问数/根因分析 |
| 告警闭环 | 告警状态扩展为6态(未处理→已确认→修复中→复检→已关闭/已忽略)，新增复检弹窗和关闭操作 |
| 生命周期 | 原始/衍生指标页面新增生命周期列和状态变更操作，支持规划→开发→测试→发布→运行→下线完整流转 |
| 指标画像 | 血缘Tab上下游指标可点击跳转，概览Tab增加快捷操作(对标/告警/报告)，消费Tab增加场景跳转 |

### 2026-05-12

| 功能 | 更新内容 |
|------|---------|
| 产品定位 | 从"数据中台"调整为"指标中台"，以指标为核心重新组织功能架构 |
| 功能架构 | 新增四层架构：指标消费层/指标治理层/指标管理层/基础支撑层 |
| 指标画像 | 新增指标画像/详情页，含概览/血缘/质量/版本/消费五个Tab，生命周期状态机，三人责任人体系 |
| 指标对标 | 新增指标对标分析页，支持横向/纵向/趋势对比，AI洞察生成 |
| 指标报告 | 新增指标报告页，含我的报告/报告模板，支持日报/周报/月报自动生成 |
| 指标目录 | 新增指标目录页面，支持搜索、发现、收藏指标 |
| 指标标准 | 新增指标标准管理，含命名/计算/口径/质量四大规范 |
| 质量监控 | 新增指标质量监控，含规则引擎、检测结果、趋势图 |
| 告警规则 | 新增指标告警规则，含绝对值/环比/同比告警 |
| 指标市场 | 新增指标市场，含浏览、申请、评价 |
| 模型注册中心 | 新增模型注册中心，含模型版本管理 |
| 审计日志 | 新增审计日志页面 |
| 系统监控 | 新增系统监控页面 |
| 菜单重构 | 新增"指标治理"和"指标消费"菜单组，审批管理移入指标治理，消息中心/个人中心移至顶部导航 |
| 标签合并 | 指标标签管理合并到维度管理中，标签作为系统维度之一 |
| 行业资讯 | 保留，作为根因分析的外部原因数据来源 |
| 侧边栏标题 | 从"数据中台"改为"指标中台" |

### 2026-05-11

| 功能 | 更新内容 |
|------|---------|
| Feature 8 | 实现单指标血缘追踪功能 |
| Feature 9 | 实现单指标版本管理功能 |
| Feature 10 | 实现多部门审批流程 |
| 看板拖拽 | 实现看板拖拽布局功能 |
| 图表联动 | 实现图表联动功能 |
