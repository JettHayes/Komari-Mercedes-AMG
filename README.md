<a id="top"></a>

<p align="center">
  <img src="docs/images/komari-spatial-glass-showcase.png" alt="镜界 · Aperture 主题预览" width="100%">
</p>

<h1 align="center">镜界 · Aperture</h1>

<p align="center">
  <img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-00A19B?style=for-the-badge" alt="简体中文">
  &nbsp;
  <a href="README-EN.md"><img src="https://img.shields.io/badge/English-1C1C22?style=for-the-badge" alt="English"></a>
</p>

<p align="center">
  <a href="https://github.com/JettHayes/komari-aperture/releases/latest"><img src="https://img.shields.io/github/v/release/JettHayes/komari-aperture?label=Aperture&amp;color=00A19B&amp;style=flat-square" alt="最新版本"></a>
  <a href="https://github.com/komari-monitor/komari"><img src="https://img.shields.io/badge/Komari-Theme-1C1C22?style=flat-square" alt="Komari Theme"></a>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-00A19B?style=flat-square&amp;logo=nextdotjs&amp;logoColor=white" alt="Next.js"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-1C1C22?style=flat-square&amp;logo=react&amp;logoColor=white" alt="React"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.9-00A19B?style=flat-square&amp;logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-1C1C22?style=flat-square&amp;logo=tailwindcss&amp;logoColor=white" alt="Tailwind CSS"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-CC_BY--NC--SA_4.0-00A19B?style=flat-square" alt="CC BY-NC-SA 4.0"></a>
</p>

<p align="center">
  <a href="#features">主要功能</a> &nbsp;·&nbsp; <a href="#interface">界面与设备</a> &nbsp;·&nbsp; <a href="#install">安装部署</a> &nbsp;·&nbsp; <a href="#settings">主题配置</a> &nbsp;·&nbsp; <a href="#license">许可协议</a>
</p>

---

**镜界 · Aperture** 是面向开源服务器监控平台 [Komari](https://github.com/komari-monitor/komari) 的前端主题，提供全球节点 3D 视图、集群状态概览、三密度节点阵列、单节点详情监控与残值计算功能。

主题包含深炭毛玻璃与空间浅灰画廊两套外观，结合 WebGL2 液态玻璃交互控件（不支持时自动回退 CSS 毛玻璃），默认跟随系统深浅色并按设备形态自适应布局，覆盖桌面、平板与手机端访问。

> [!IMPORTANT]
> 本仓库仅提供 Komari 前端主题层，不包含监控服务端与 Agent。需配合已部署的 [Komari](https://github.com/komari-monitor/komari) 使用（建议服务端 `≥ 1.0.7`；后台托管主题设置需 `≥ 1.0.5`）。

<a id="features"></a>

## 🧭 主要功能

| 模块 | 说明 |
| --- | --- |
| 3D 全球地球 | 展示节点地理分布与在线状态，支持拖拽浏览、悬停暂停、自动旋转开关及侧边引线信息卡片 |
| 集群概览 | 汇总在线率、平均 CPU／内存、实时上下行速率与流量配额，配额主数值、百分比与各节点计费口径保持一致 |
| 告警与时钟 | 离线、高负载及 7 天内临期节点自动置顶提醒，搭配本地时间、UTC 与 ISO 周时钟 |
| 三密度节点视图 | 支持大卡片、小卡片、列表与 `auto` 自动模式，按分组、地区及名称、系统、标签、IP 即时筛选 |
| 流量与账单 | 节点卡片与详情页展示流量配额、计费方式（双向／单向取大等）、累计上下行明细，支持多币种汇率换算与残值计算 |
| 单节点详情 | 实时心跳多线路延迟与丢包速览、6 宫格实时指标、历史负载与 Ping 曲线（支持削峰平滑）及吸顶硬件信息栏 |
| 访客信息浮窗 | 左下角可开合浮窗，显示客户端形态（含平板桌面模式识别）、浏览器与公网 IP，点击一键复制，可在后台关闭 |

<a id="interface"></a>

## 🎨 界面与设备

桌面端采用 12 栏非对称 Bento 看板布局，默认使用大卡片视图；平板端自动重排模块顺序并默认切换为小卡片视图（兼容平板横屏与桌面模式）；手机端优先展示关键指标，3D 地球与详情页规格栏支持平滑折叠，默认使用三行紧凑列表，并为底部安全区与触控操作单独适配。

界面默认跟随系统深浅色，可在右上角切换「跟随系统／浅色／深色」并附带圆形扩散过渡。深色模式使用深炭毛玻璃（`#111113`／`#1C1C22`）搭配青绿高光（`#27F4D2`／`#00A19B`）与 1px 顶部高光边；浅色模式使用浅灰画廊（`#F5F5F7`）与通透白雾卡片。按钮、分段切换、搜索框、菜单与弹窗采用 WebGL2 液态玻璃折射，不支持 WebGL2 时保持 CSS 毛玻璃回退；所有动效遵循系统「减少动态效果」偏好。

<a id="install"></a>

## 🚀 安装与部署

1. 前往 [Releases](https://github.com/JettHayes/komari-aperture/releases/latest) 下载最新的 `komari-aperture-theme.zip`。
2. 登录 Komari 管理后台，进入 **设置 → 主题管理**。
3. 上传 `komari-aperture-theme.zip` 并启用 **镜界 · Aperture**。
4. 刷新监控页面即可生效（覆盖升级后建议强制刷新浏览器缓存）。

> [!WARNING]
> 请勿上传 GitHub 自动生成的 `Source code (zip)`。源码压缩包不包含静态导出目录 `dist/`，Komari 无法直接加载。

<a id="settings"></a>

## ⚙️ 主题配置

管理员可在 Komari 后台 **设置 → 主题管理** 调整全站默认配置（字段定义见 [komari-theme.json](komari-theme.json)）。访客在前台右上角面板的更改仅保存于当前浏览器；管理员登录后可实时预览并一键「保存当前为全站默认」。

| 分区 | 配置项 |
| --- | --- |
| 基础设置 | 自定义品牌名称 · 默认外观（默认 `system`，可选 `dark`／`light`） · 默认语言（`auto`／简中／繁中／英文） · 默认节点视图（默认 `auto`，可选大卡片／小卡片／列表） · 离线节点位置 · 大卡片显示总内存与磁盘 |
| 背景与壁纸 | 自定义背景图 URL（加载失败自动回退内置光学壁纸） · 背景图显影风格（`off`／`subtle`／`balanced`／`vivid`） |
| 概览与浮窗 | 集群概览 · 3D 地球 · 3D 地球默认自动旋转 · 系统时间 · 告警面板 · 网速趋势 · 地区分布 · 左下角访客信息浮窗（关闭后零外部 IP 请求） · 详情页实时链路延迟卡 |
| 游客显示 | 向游客显示价格 · 向游客显示到期时间 · 向游客显示节点 IP（关闭后仅对未登录游客隐藏，管理员始终可见） |

<a id="license"></a>

## 📄 许可协议

镜界 · Aperture © 2026 [JettHayes](https://github.com/JettHayes)。本项目采用 **[CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享）](LICENSE)** 许可协议：允许阅读源码、非商业使用、修改与分享，须保留署名，公开分享衍生作品时须采用相同或兼容协议；未经授权禁止用于商业用途或打包转售。

<p align="center"><a href="#top">↑ 回到顶部</a></p>
