# 镜界 · Aperture (v2.0)

<p align="center">
  <img src="docs/images/komari-spatial-glass-showcase.png" alt="镜界 · Aperture — Komari 液态玻璃双主题" width="100%">
</p>

<p align="center">
  <strong>专为 Komari 打造的液态玻璃与深浅双空间服务器监控主题</strong><br>
  深炭毛玻璃 × 青绿光学高光 · 苹果空间浅灰画廊 · WebGL2 液态玻璃控件 · 3D 交互地球 · 三端自适应 Bento 布局
</p>

<p align="center">
  <a href="README-EN.md">🌐 English</a>
  ·
  <a href="https://github.com/JettHayes/komari-aperture/releases/latest">📦 下载 v2.0 主题安装包</a>
  ·
  <a href="LICENSE">📜 CC BY-NC-SA 4.0 许可协议</a>
</p>

---

## ✨ v2.0 核心特性

**镜界 · Aperture** 是一套面向开源服务器监控平台 [Komari](https://github.com/komari-monitor/komari) 打造的现代液态玻璃前端主题。v2.0 完成了从视觉体系、品牌资产、交互动效到工程架构的全面重构：

- **深浅双空间玻璃美学**：
  - **深色模式**：Raycast 风格深炭毛玻璃（`#111113` / `#1C1C22` / `#2E2E38`）搭配青绿光学高光（`#27F4D2` / `#00A19B`）与 1px 顶部玻璃高光边。
  - **浅色模式**：Apple Spatial 空间画廊浅灰（`#F5F5F7`）与通透白雾毛玻璃卡片，搭配大圆角柔和弥散阴影；支持 `dark / light / system` 跟随系统切换与圆形扩散转场动效。
- **WebGL2 液态玻璃交互控件**：基于 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) 打造按钮、分段切换、搜索框、下拉菜单、弹窗与 Toast 提示，配合真实 DOM 光学焦散壁纸实现实时折射质感。
- **桌面 / 平板 / 手机三端原生适配**：
  - 桌面端左右 12 栏非对称 Bento 看板（3D 地球 + 集群概览左 2×2 右竖向流量配额条 + 四宫格状态卡片）；
  - 平板竖屏自动重排为顶置概览 → 居中地球 → 2×2 模块；
  - 手机端优先呈现关键指标与横向滑动概览条，3D 地球与详情页规格栏支持平滑折叠，并对触控设备（含平板桌面模式）独立优化触控热区与交互细节。
- **VPS 详情页深度升级**：
  - 自动读取实时心跳中的 **多线路实时延迟与丢包速览卡**（点击直达历史曲线）；
  - Hero 升级为 6 宫格实时 Bento（CPU/温度、内存、磁盘、1m/5m/15m 系统负载、实时上下行网速、TCP/UDP 连接与进程数 + Swap 占比）；
  - 右侧吸顶硬件信息栏完整呈现物理核/逻辑核、流量统计口径与余量、折合月费/预估残值/长期标识、接入时间、探针版本及一键复制节点 ID / IP；
  - 负载与延迟图表采用扁平 Bento 子面板与柔和渐变填充，补齐系统负载趋势图并修复高进程数截断问题。
- **GPU 合成层动效系统**：进度条、卡片悬停、视图切换、折叠栏与左下角访客浮窗均运行在合成层，流畅无卡顿，并完整遵循 `prefers-reduced-motion`。
- **轻量现代技术栈**：升级至 Next.js 16.5 + React 19.2 + Tailwind CSS v4.3 + TypeScript 5.9，全套原创视觉资产，主题包精简至约 **4.8 MB**。

> 💡 **说明**：本仓库为纯前端主题层，不包含监控 Agent 与后端服务。直接下载 Release 中的 `komari-aperture-theme.zip` 上传至 Komari 后台即可启用。

---

## 🧩 核心功能模块

| 模块 | 功能说明 | 亮点体验 |
| :--- | :--- | :--- |
| 🌐 **3D 交互全球地球** | 节点地理空间分布与在线状态标注 | 支持拖拽浏览、悬停暂停、自动旋转开关与侧边引线卡片 |
| 📊 **集群概览** | 在线率、平均 CPU/内存、上下行速率与竖向流量配额柱 | 左 2×2 对称区 + 右侧竖长条双色流量比例柱，层级清晰 |
| ⚠️ **节点告警与系统时钟** | 离线、高负载、7 天内临期预警 + ISO 周 / UTC 时钟 | 无异常时静默展示健康状态，异常项即时置顶提醒 |
| 🗂️ **三密度节点阵列** | 大卡片、小卡片、紧凑列表与自动模式自由切换 | 支持分组、地区与关键词（名称 / 地区 / 系统 / 标签 / IP）即时检索 |
| 📈 **单节点深度监控** | 实时链路延迟速览、历史负载曲线、多线路 Ping 丢包统计 | 支持削峰平滑、曲线一键显隐与多时间窗口回溯 |
| 💱 **剩余价值计算器** | 多币种在线汇率换算、月均成本与节点持有残值计算 | 自动联动后台游客显示权限 |
| 📡 **左下角访客信息浮窗** | 展示客户端形态（含平板桌面模式识别）、浏览器与公网 IP | 左下角原点流畅开合，点击 IP 一键复制，后台可随时关闭 |

---

## ⚙️ Komari 后台主题配置（4 大分区 · 20 项）

管理员可在 Komari 后台 **「设置」→「主题管理」** 精细配置全站默认行为（[komari-theme.json](komari-theme.json)），前台右上角弹窗支持访客本地偏好与管理员一键「保存当前为全站默认」：

| 分区 | 可配置项 |
| :--- | :--- |
| **基础设置** | 自定义品牌名称（留空优先用 Komari 站点名，再回落「镜界 · Aperture」） · 默认外观（`dark / light / system`） · 默认语言（`auto` 自动识别浏览器语言 / 简中 / 繁中 / 英文） · 默认节点视图 · 离线节点位置 · 大卡片显示总内存和磁盘 |
| **背景与壁纸** | 自定义背景图 URL（加载失败自动回退内置镜界光学壁纸） · 背景图显影风格（`off / subtle / balanced / vivid`） |
| **概览与浮窗** | 集群概览 · 3D 地球 · 3D 地球默认自动旋转 · 系统时间 · 告警面板 · 网速趋势 · 地区分布 · 左下角访客信息浮窗（关闭后零外部 IP 请求） · 详情页实时链路延迟卡 |
| **游客显示** | 向游客显示价格 · 向游客显示到期时间 · 向游客显示节点 IP（关闭后仅隐藏游客视图，管理员登录后始终可见） |

---

## 🚀 安装与部署

### 方式 A：直接上传主题包（推荐）

1. 前往 [Releases 页面](https://github.com/JettHayes/komari-aperture/releases/latest) 下载最新的 `komari-aperture-theme.zip`。
2. 登录 Komari 管理后台，进入 **「设置」→「主题」**。
3. 上传该 `.zip` 文件并启用 **镜界 · Aperture**。
4. 刷新页面即可生效。

> ⚠️ **注意**：请勿上传 GitHub 自动生成的 *Source code (zip)*，源码包不含静态构建产物 `dist/`，Komari 无法直接加载。

---

### 方式 B：本地开发与自定义打包

#### 1. 环境要求
- **Node.js** 22.0 及以上
- `npm` 或 `pnpm`

#### 2. 连接真实 Komari 后端本地调试
```bash
# 1. 安装依赖
npm install

# 2. 复制环境变量模板并填入你的 Komari 地址
cp .env.example .env.local
# 修改 .env.local 中的 KOMARI_UPSTREAM_TARGET=https://你的Komari域名

# 3. 终端 1：启动本地 Origin 重写代理（自动兼容 Komari 的 CORS Origin 校验）
npm run dev:proxy

# 4. 终端 2：启动 Next.js 本地开发服务
npm run dev
```
访问 `http://localhost:3000` 即可实时预览真实节点数据与热更新效果。

#### 3. 生产构建与打包主题 zip
```bash
# 静态导出并执行 Komari 占位符保护
npm run build

# Windows PowerShell 一键生成 komari-aperture-theme.zip（Linux 正斜杠路径）
powershell -NoProfile -ExecutionPolicy Bypass -File ./script/pack-theme.ps1
```

制作分发包时，请同时保留 `LICENSE`、`LICENSE-MIT`、适用的第三方版权及许可声明，以及随包分发的字体许可证（`script/pack-theme.ps1` 已自动随包打包）。

---

## 🛠️ 技术栈

- **框架核心**：Next.js 16.5（App Router + Static HTML Export）
- **语言与运行时**：React 19.2 · TypeScript 5.9
- **样式与液态玻璃**：Tailwind CSS v4.3 · [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass)（WebGL2）· Motion 12
- **组件与可视化**：Radix UI · shadcn/ui · Recharts · D3-Geo · TopoJSON
- **通讯层**：JSON-RPC 2.0（WebSocket / HTTP 双模自动回退）

---

## 📜 许可协议与致谢

[Jett Hayes](https://github.com/JettHayes) © 2026。作者有权授权的原创新增与修改部分采用 **[CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享）](LICENSE)**。允许非商业使用、修改与分享，但须遵守署名条件；公开分享衍生作品时须采用相同或兼容的许可证。上述贡献的商业使用须另行取得授权；此前已合法授予的许可不受影响。

本主题基于 [Komari 官方前端](https://github.com/komari-monitor/komari-web) 开发，感谢 [Komari](https://github.com/komari-monitor/komari) 项目。上游 MIT 授权代码保留原许可证及版权声明，详见 [LICENSE-MIT](LICENSE-MIT)。

- **液态玻璃控件**：基于 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass)（MIT License），原样保留其源码与版权头。
- **字体**：[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) 与 [Titillium Web](https://github.com/google/fonts/tree/main/ofl/titilliumweb) 采用 SIL OFL 1.1，详见 [JetBrains Mono 许可](public/fonts/JetBrainsMono-OFL.txt) 和 [Titillium Web 许可](public/fonts/TitilliumWeb-OFL.txt)。
- **第三方图标与素材**：国旗、操作系统及厂商标志等继承素材直接来源于 Komari 官方前端，各自遵循原有许可，权利归各自权利人所有，本仓库许可证不改变其原有授权条件。
