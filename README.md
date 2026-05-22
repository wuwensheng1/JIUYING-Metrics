# 数据中台指标平台

企业级智能数据中台原型，基于 React + TypeScript + Vite + Tailwind CSS 构建。

## 🚀 快速开始

### 方式一：使用启动脚本（推荐）

```bash
chmod +x start.sh
./start.sh
```

### 方式二：手动启动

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

## 📁 项目结构

```
qyzk/
├── src/
│   ├── components/         # 组件目录
│   │   ├── common/        # 通用组件
│   │   │   ├── Badge.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Pagination.tsx
│   │   │   ├── Select.tsx
│   │   │   └── Table.tsx
│   │   └── layout/        # 布局组件
│   │       ├── Header.tsx
│   │       ├── MainLayout.tsx
│   │       └── Sidebar.tsx
│   ├── pages/             # 页面组件
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Ask.tsx
│   │   ├── AtomicMetric.tsx
│   │   ├── DerivedMetric.tsx
│   │   ├── MetricTag.tsx
│   │   ├── DataSource.tsx
│   │   ├── Schedule.tsx
│   │   └── Profile.tsx
│   ├── stores/            # 状态管理
│   │   ├── authStore.ts
│   │   └── appStore.ts
│   ├── types/            # TypeScript 类型定义
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/
├── .trae/
│   └── documents/        # 项目文档
│       ├── PRD.md
│       └── 技术架构文档.md
└── package.json
```

## 🎨 设计规范

### 色彩系统

| 用途 | 色值 | 说明 |
|------|------|------|
| 主色 | `#10B981` | 按钮、强调元素 |
| 主色悬停 | `#059669` | 按钮悬停状态 |
| 背景色 | `#FFFFFF` | 页面背景 |
| 侧边栏背景 | `#1F2937` | 深灰色侧边栏 |
| 文本主色 | `#111827` | 主要文字 |
| 文本次色 | `#6B7280` | 次要文字 |
| 边框色 | `#E5E7EB` | 分割线和边框 |

### 字体

- 主字体：Inter, system-ui
- 代码字体：JetBrains Mono, monospace

## 📱 功能模块

1. **工作台** - 首页数据概览和快捷入口
2. **智能问数** - 自然语言查询和分析
3. **原始指标管理** - 原始指标CRUD
4. **衍生指标管理** - 衍生指标CRUD
5. **指标标签** - 标签字典管理
6. **数据源管理** - 数据源配置和管理
7. **调度任务** - 任务调度管理
8. **个人中心** - 个人信息设置

## 🛠️ 技术栈

- **框架**: React 18.2.0
- **语言**: TypeScript 5.3.3
- **构建工具**: Vite 5.1.4
- **样式**: Tailwind CSS 3.4.1
- **路由**: React Router 6.22.0
- **状态管理**: Zustand 4.5.0
- **图标**: Lucide React 0.344.0
- **提示**: React Hot Toast 2.4.1

## 📝 开发命令

```bash
# 开发环境
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview

# 代码检查
npm run lint
```

## 📄 许可证

MIT License
