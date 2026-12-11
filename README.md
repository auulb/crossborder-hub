# CrossBorder Hub · 跨境电商多平台运营中台

一个面向「跨境电商后端开发工程师」岗位的**全栈求职实战项目**。用 Next.js 15 全栈能力复刻真实业务场景：多平台店铺 OAuth 授权、商品同步、订单聚合、物流发货、社媒内容自动化、同步日志与故障排查。

> 单仓库同时包含前端页面与 Node.js 后端 API，零配置即可本地运行，可一键部署到 Vercel，配套免费数据库方案。

## 🔗 在线演示

- **Vercel 线上地址**：https://crossborder-hub.vercel.app/
- **GitHub 仓库**：https://github.com/auulb/crossborder-hub
- 已部署到生产环境，6 个页面与全部 API 均返回 200，看板自动灌入演示数据（8 店铺 / 24 商品 / 46 订单）。

---

## 1. 为什么选这个项目（面试对照点）

| 职位 JD 要求 | 本项目对应实现 |
| --- | --- |
| Node.js 后端开发、全栈 Vibe Coding | Next.js App Router + TypeScript + API Routes，前后端同仓 |
| 对接 TikTok / 亚马逊 / 独立站接口 | `src/lib/platforms/` 统一适配器模式，含鉴权、重试、限流、响应归一化 |
| 店铺授权 | OAuth 模拟授权建店、Token 脱敏存储与自动刷新 |
| 商品同步 / 订单同步 / 物流接口 | 幂等 Upsert 同步逻辑 + 发货时回传物流单号 |
| 社媒自动化流程、AI 生成内容 | 内容工厂：结构化 AI 文案生成 + 批量发布状态管理 |
| MySQL / Redis / Git / Nginx 基础 | 使用 libSQL（SQLite 协议）演示关系型建模与索引设计；README 提供 Redis 与 Nginx 扩展方案 |
| 故障排查、性能优化、开发文档 | 同步日志模块、耗时统计、重试退避、本文件与代码注释 |
| 电商 ERP / 业务逻辑 | GMV、客单价、库存预警、订单状态机、平台 GMV 占比 |

**面试亮点话术：**「我用适配器模式把三个平台的 API 差异收敛到统一接口，业务层只依赖 `PlatformAdapter`；同步逻辑用平台商品 ID + 店铺 ID 做幂等，重复同步不会产生脏数据；API 调用封装了指数退避重试和错误分级，失败会落到日志表并区分 warning / failed。」

---

## 2. 技术栈

- **框架**：Next.js 15（App Router）、React 19、TypeScript
- **样式**：Tailwind CSS 4、Lucide 图标、Recharts 图表
- **后端**：Next.js Route Handlers（Node.js Runtime）、Zod 参数校验
- **数据库**：Drizzle ORM + libSQL
  - 本地：`file:./data/crossborder.db`（SQLite 文件，零成本）
  - 生产：Turso 免费云（无需信用卡）
  - 兜底：Vercel 未配置数据库时自动使用内存库，演示站仍可运行
- **部署**：GitHub 仓库 → Vercel 自动构建部署

---

## 3. 功能模块

| 页面 | 功能 |
| --- | --- |
| `/` 数据看板 | GMV / 订单 / 商品 / 店铺统计、7 日订单趋势图、平台 GMV 占比、最新订单与同步动态 |
| `/stores` 店铺授权 | 8 家演示店铺、模拟 OAuth 授权建店、Token 脱敏展示、启用/暂停 |
| `/products` 商品同步 | 多条件筛选、分页、一键同步（幂等 Upsert）、库存预警 |
| `/orders` 订单管理 | 多平台订单聚合、状态筛选、同步订单、发货并回传物流单号 |
| `/content` 内容工厂 | AI 生成短视频脚本 / 图文笔记 / 广告文案，复制与发布状态 |
| `/logs` 同步日志 | 按平台 / 结果筛选，成功率与平均耗时统计 |

### API 一览

```
GET  /api/dashboard             统计聚合
GET  /api/stores                店铺列表
POST /api/stores                模拟 OAuth 授权建店
PATCH|DELETE /api/stores/[id]   更新状态 / 删除店铺
GET  /api/products              商品列表（搜索、筛选、分页）
POST /api/products/sync         商品同步
GET  /api/orders                订单列表
POST /api/orders                订单同步
PATCH /api/orders/[id]          发货
GET  /api/content               内容列表
PATCH /api/content              标记发布
POST /api/content/generate      AI 生成内容
GET  /api/logs                  同步日志
```

---

## 4. 本地运行

要求 Node.js ≥ 20。

```bash
git clone <你的仓库地址>
cd crossborder-hub
npm install
npm run dev
```

打开 http://localhost:3000 。首次启动会**自动建表并灌入演示数据**（8 家店铺、24 件商品、48 笔订单、24 条日志、6 条内容），无需手动迁移。

可选命令：

```bash
npm run typecheck   # 类型检查
npm run build       # 生产构建
npm run db:seed     # 重置演示数据
```

---

## 5. 数据库方案（全部免费）

### 方案 A：本地 SQLite（默认）

无需任何配置。数据文件位于 `data/crossborder.db`，已加入 `.gitignore`。

### 方案 B：Turso 免费云数据库（生产推荐）

1. 打开 https://turso.tech ，用 GitHub 账号登录
2. 创建数据库：`turso db create crossborder-hub`
3. 获取连接信息：
   ```bash
   turso db show crossborder-hub --url
   turso db tokens create crossborder-hub
   ```
4. 复制 `.env.example` 为 `.env.local`，填入：
   ```env
   TURSO_DATABASE_URL=libsql://your-db-name-your-org.turso.io
   TURSO_AUTH_TOKEN=eyJ...
   ```
5. 重启服务。首次请求会自动建表并灌入种子数据。

> 免费层额度足够个人演示项目使用，无需绑定信用卡。

### 方案 C：零配置云预览

什么都不填直接部署到 Vercel：应用检测到 `VERCEL` 环境变量且无 Turso 配置时，自动切换到内存数据库，页面和演示数据完全可用（写操作不跨请求持久化，适合纯展示）。

### 如果想用 Redis / MySQL（进阶扩展）

项目当前用 libSQL 演示关系型建模。面试时可主动说明扩展路径：
- Redis：缓存平台 Token 与商品热点数据，用 `ioredis` + Upstash 免费层
- MySQL：把 `drizzle-orm/libsql` 换成 `drizzle-orm/mysql2`，schema 基本复用
- Nginx：生产环境反向代理 + 静态资源缓存（Vercel 已托管 CDN，可说明原理）

---

## 6. 部署到 GitHub

```bash
cd crossborder-hub
git init
git add .
git commit -m "feat: crossborder e-commerce operations hub"
git branch -M main
git remote add origin https://github.com/<你的用户名>/crossborder-hub.git
git push -u origin main
```

> `.env.local`、`data/*.db`、`node_modules`、`.next` 已在 `.gitignore` 中，不会被提交。

---

## 7. 部署到 Vercel

1. 打开 https://vercel.com ，用 GitHub 账号登录
2. **Add New → Project**，导入刚才的 `crossborder-hub` 仓库
3. Framework Preset 选择 **Next.js**，Build Command 保持默认 `npm run build`
4. （可选）在 Environment Variables 中填入 `TURSO_DATABASE_URL` 和 `TURSO_AUTH_TOKEN`
5. 点击 **Deploy**，约 1-2 分钟即可获得 `https://crossborder-hub-xxx.vercel.app`

> 若跳过第 4 步，站点会以内存数据库模式运行，仍可完整浏览和演示。

---

## 8. 目录结构

```
src/
├── app/
│   ├── api/                    # 后端 API Routes
│   │   ├── dashboard/          # 数据聚合
│   │   ├── stores/             # 店铺授权 CRUD
│   │   ├── products/           # 商品列表 + 同步
│   │   ├── orders/             # 订单列表 + 同步 + 发货
│   │   ├── content/            # 内容列表 + AI 生成
│   │   └── logs/               # 同步日志
│   ├── stores/ products/ orders/ content/ logs/   # 前端页面
│   ├── layout.tsx  page.tsx  globals.css
├── components/                 # Sidebar 与通用 UI 组件
├── db/
│   ├── schema.ts               # Drizzle 表结构（5 张表）
│   ├── client.ts               # 数据源切换（本地 / Turso / 内存）
│   ├── bootstrap.ts            # 幂等建表
│   ├── seed.ts                 # 演示数据生成器
│   └── index.ts                # 数据库实例入口
└── lib/
    ├── platforms/              # 平台适配器（核心亮点）
    │   ├── types.ts            # 统一接口与异常类型
    │   ├── mock.ts             # TikTok / Amazon / 独立站 实现
    │   └── index.ts            # 适配器工厂
    ├── ai.ts                   # 内容生成（可替换真实 LLM）
    └── utils.ts                # 格式化与通用工具
```

---

## 9. 简历写法建议

> **CrossBorder Hub | 全栈开发 | 2026**
> - 基于 Next.js 15 + TypeScript 构建跨境电商多平台运营中台，实现店铺 OAuth 授权、商品/订单同步、物流发货与社媒内容自动化六大模块
> - 设计统一平台适配器层（Adapter Pattern），对接 TikTok Shop、Amazon SP-API、Shopify 三类接口，封装鉴权、指数退避重试、限流与错误分级
> - 使用 Drizzle ORM + libSQL 完成 5 张业务表建模与索引设计，实现平台 ID 幂等 Upsert，避免重复同步产生脏数据
> - 通过 Zod 做 API 入参校验，日志模块记录任务耗时与失败原因，支持故障快速定位
> - 项目部署于 Vercel，数据库使用 Turso 免费层，GitHub 仓库地址：xxx

---

## 10. 可继续扩展的方向

- 接入真实平台 API（需申请开发者账号）与真实 LLM（OpenAI / 通义千问）
- 增加 Redis 缓存层与定时同步任务（Vercel Cron）
- 增加基于角色的权限管理与多租户隔离
- 用 Playwright 补充端到端测试，用 GitHub Actions 做 CI
