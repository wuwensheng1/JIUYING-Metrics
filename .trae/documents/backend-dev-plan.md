# 指标中台后端 - 详细开发计划

## 技术选型确认

| 项目 | 选择 |
|------|------|
| 项目位置 | /Users/wensheng/Documents/trae_projects/qyzk/backend |
| Java版本 | JDK 17 |
| 构建工具 | Maven |
| 开发节奏 | 先做最小可用版本(MVP) |

## 技术栈

| 组件 | 版本 | 说明 |
|------|------|------|
| Spring Boot | 3.2.x | 核心框架 |
| Spring Security | 6.x | 认证授权 |
| MyBatis-Plus | 3.5.x | ORM |
| MySQL | 8.0 | 主数据库 |
| Redis | 7.x | 缓存/会话 |
| JWT (jjwt) | 0.12.x | Token生成 |
| Knife4j | 4.x | API文档 |
| Hutool | 5.8.x | 工具库 |
| Lombok | 最新 | 代码简化 |

## MVP范围定义

MVP目标：前端能跑通核心业务流程（登录→查看指标→创建指标→审批→查看画像）

### MVP包含功能

| # | 功能 | 说明 |
|---|------|------|
| 1 | 项目骨架 | Spring Boot多模块项目 + 配置文件 + 公共组件 |
| 2 | 用户认证 | 登录/注册/JWT Token/刷新Token |
| 3 | 用户管理CRUD | 用户列表/创建/编辑/删除/状态管理 |
| 4 | 角色管理CRUD | 角色列表/创建/编辑/删除/权限分配 |
| 5 | 权限管理 | 权限列表/创建/分配 |
| 6 | 指标管理CRUD | 原始指标/衍生指标的增删改查 |
| 7 | 指标目录 | 搜索/筛选/分页/收藏 |
| 8 | 指标画像 | 指标详情API |
| 9 | 指标维度 | 维度树管理 |
| 10 | 审批流程 | 提交审批/审批/拒绝 |
| 11 | 数据源管理 | 数据源CRUD + 连接测试 |
| 12 | 系统配置 | 配置项CRUD |

### MVP不包含（Phase 2）

- 质量规则引擎（需要定时任务引擎）
- 告警规则（需要消息推送）
- NL2SQL（需要LLM API集成）
- 血缘解析（需要SQL解析器）
- 数据权限（需要拦截器+SQL注入）
- ES搜索（先用MySQL LIKE）
- 对标分析/报告/市场

## 详细开发计划

### Step 1: 项目骨架搭建

**产出物：**
- 多模块Maven项目结构
- pom.xml依赖配置
- application.yml配置文件(dev/prod)
- 统一响应格式(Result<T>)
- 全局异常处理(GlobalExceptionHandler)
- 跨域配置(CorsConfig)
- MyBatis-Plus配置
- Redis配置
- Knife4j API文档配置

**验证方式：** 项目能启动，访问 http://localhost:8080/doc.html 能看到API文档

**预计文件数：** ~15个

---

### Step 2: 用户认证模块

**产出物：**
- 数据库表：sys_user, sys_role, sys_user_role, sys_permission, sys_role_permission
- Entity/Mapper/Service/Controller
- 登录接口：POST /api/v1/auth/login
- 注册接口：POST /api/v1/auth/register
- 刷新Token：POST /api/v1/auth/refresh
- 获取当前用户：GET /api/v1/auth/me
- JWT工具类(JwtUtil)
- Spring Security配置(SecurityConfig)
- 认证过滤器(JwtAuthenticationFilter)
- 密码加密(BCrypt)

**验证方式：** 用curl/Postman测试登录获取Token，携带Token访问受保护接口

**预计文件数：** ~20个

---

### Step 3: 系统管理模块

**产出物：**
- 用户管理CRUD：GET/POST/PUT/DELETE /api/v1/system/users
- 角色管理CRUD：GET/POST/PUT/DELETE /api/v1/system/roles
- 权限管理：GET/POST /api/v1/system/permissions, PUT /api/v1/system/roles/{id}/permissions
- 审计日志：GET /api/v1/system/audit-logs
- 系统配置：GET/PUT /api/v1/system/config
- 数据初始化SQL(init-data.sql)：管理员账号、默认角色、默认权限

**验证方式：** 通过API文档测试所有接口，验证RBAC权限控制

**预计文件数：** ~25个

---

### Step 4: 指标管理核心模块

**产出物：**
- 数据库表：metric, metric_dimension, metric_tag, metric_version
- 原始指标CRUD：GET/POST/PUT/DELETE /api/v1/metrics/atomic
- 衍生指标CRUD：GET/POST/PUT/DELETE /api/v1/metrics/derived
- 指标列表(统一)：GET /api/v1/metrics?type=atomic|derived
- 指标详情：GET /api/v1/metrics/{id}
- 生命周期变更：PUT /api/v1/metrics/{id}/lifecycle
- 维度管理：GET/POST/PUT/DELETE /api/v1/metrics/dimensions
- 标签管理：GET/POST/PUT/DELETE /api/v1/metrics/tags
- 批量操作：POST /api/v1/metrics/batch/classify, /batch/tag, /batch/export

**验证方式：** 创建指标→查看列表→编辑→变更生命周期→删除，全流程测试

**预计文件数：** ~30个

---

### Step 5: 指标目录与搜索

**产出物：**
- 指标目录：GET /api/v1/metrics/catalog（支持搜索/筛选/分页/排序）
- 指标收藏：POST/DELETE /api/v1/metrics/{id}/favorite
- 我的收藏列表：GET /api/v1/metrics/favorites
- 指标统计：GET /api/v1/metrics/statistics（按业务域/状态/类型统计）
- 搜索关键词建议：GET /api/v1/metrics/suggestions

**验证方式：** 搜索指标→筛选→收藏→查看收藏列表

**预计文件数：** ~10个

---

### Step 6: 审批流程模块

**产出物：**
- 数据库表：approval, approval_node
- 提交审批：POST /api/v1/approvals
- 审批列表：GET /api/v1/approvals（我的待审批/我提交的/全部）
- 审批操作：PUT /api/v1/approvals/{id}/approve, /reject
- 撤回审批：PUT /api/v1/approvals/{id}/withdraw
- 审批详情：GET /api/v1/approvals/{id}
- 审批通过后自动生效（事件驱动）

**验证方式：** 创建指标触发审批→审批通过→指标状态变更

**预计文件数：** ~15个

---

### Step 7: 数据源管理

**产出物：**
- 数据库表：data_source
- 数据源CRUD：GET/POST/PUT/DELETE /api/v1/datasources
- 连接测试：POST /api/v1/datasources/{id}/test
- 数据源类型支持：MySQL/PostgreSQL/ClickHouse

**验证方式：** 创建数据源→测试连接→编辑→删除

**预计文件数：** ~8个

---

### Step 8: 前后端联调

**产出物：**
- 前端API服务层改造（替换mock为真实API调用）
- axios拦截器（Token注入、错误处理、刷新Token）
- 跨域配置验证
- 登录流程联调
- 指标管理全流程联调

**验证方式：** 前端登录→查看指标列表→创建指标→审批→查看画像，全流程跑通

**预计文件数：** ~5个（前端修改）

---

## 文件命名规范

| 层次 | 命名规则 | 示例 |
|------|---------|------|
| Entity | 名词，对应表名驼峰 | Metric, SysUser |
| Mapper | Entity名+Mapper | MetricMapper |
| Service | Entity名+Service | MetricService |
| ServiceImpl | Entity名+ServiceImpl | MetricServiceImpl |
| Controller | 模块名+Controller | MetricController |
| DTO | 操作名+Request/Response | CreateMetricRequest, MetricDetailResponse |
| Config | 功能名+Config | SecurityConfig, RedisConfig |

## 接口规范

| 规范 | 说明 |
|------|------|
| 统一前缀 | /api/v1 |
| 认证方式 | Bearer Token (JWT) |
| 响应格式 | {"code": 200, "message": "success", "data": {...}} |
| 分页格式 | {"records": [...], "total": 100, "page": 1, "size": 20} |
| 错误码 | 401未认证, 403无权限, 404不存在, 500服务器错误 |
| 时间格式 | yyyy-MM-dd HH:mm:ss |
| 字符编码 | UTF-8 |

## 数据库初始化顺序

1. sys_user (管理员账号)
2. sys_role (超级管理员/指标管理员/数据工程师/业务分析师/业务用户)
3. sys_permission (菜单+按钮权限)
4. sys_user_role (管理员-超级管理员关联)
5. sys_role_permission (角色-权限关联)
6. data_source (默认数据源)
7. metric (示例指标数据)
8. metric_dimension (指标维度数据)
