# 镜界 · Aperture (v2.0)

<p align="center">
  <img src="docs/images/komari-spatial-glass-showcase.png" alt="镜界 · Aperture — Liquid Glass Dual-Theme for Komari" width="100%">
</p>

<p align="center">
  <strong>Liquid Glass & Spatial Dual-Theme Server Monitoring Frontend for Komari</strong><br>
  Raycast Dark Glass × Teal Optics · Apple Spatial Light Gallery · WebGL2 Liquid Glass Controls · 3D Interactive Globe · Responsive Bento Layout
</p>

<p align="center">
  <a href="README.md">🇨🇳 简体中文</a>
  ·
  <a href="https://github.com/JettHayes/komari-aperture/releases/latest">📦 Download v2.0 Theme Package</a>
  ·
  <a href="LICENSE">📜 CC BY-NC-SA 4.0 License</a>
</p>

---

## ✨ Highlights in v2.0

**镜界 · Aperture** is a bespoke liquid-glass frontend theme crafted for the open-source server monitor [Komari](https://github.com/komari-monitor/komari). Rebuilt from the ground up for v2.0 with original optical artwork, dual spatial themes, and a modern React 19 / Next.js 16 stack:

- **Dual Spatial Glass Aesthetics**:
  - **Dark Mode**: Raycast-inspired deep charcoal frosted glass (`#111113` / `#1C1C22` / `#2E2E38`) paired with luminous teal optics (`#27F4D2` / `#00A19B`) and 1px top rim highlights.
  - **Light Mode**: Apple Spatial Gallery canvas (`#F5F5F7`) with translucent white frosted Bento cards and diffused shadows — supporting `dark / light / system` OS preference and circular View Transition reveals.
- **WebGL2 Liquid Glass Controls**: Features liquid-glass buttons, segmented tabs, search inputs, dropdowns, popovers, dialogs, switches, and toasts refracting over a real-DOM optical caustic backdrop.
- **Native Desktop / Tablet / Mobile Architecture**:
  - Desktop 12-column asymmetric Bento deck (3D globe + paired 2×2 Cluster Overview with a tall vertical traffic bar + 2×2 status widgets), defaulting to Large cards;
  - Tablet portrait reflow (top KPI → centered globe → 2×2 widgets), defaulting to Compact cards (including landscape tablets and browser PC/Desktop mode);
  - Mobile-first KPI & horizontal snap widget strip defaulting to compact List view, with smooth collapsible globe/spec disclosures and touch-aware ergonomics.
- **Upgraded Node Detail Analytics**:
  - Surfaces real-time carrier latency & packet-loss summary cards straight from Komari's live heartbeat (one click jumps to Ping history);
  - 6-tile realtime Hero Bento (CPU & temp, RAM, Disk, 1m/5m/15m Load Average, live network speed, TCP/UDP connections, processes & Swap);
  - Sticky hardware & billing rail featuring physical vs logical cores, traffic metering mode & remaining quota, monthly cost / estimated remaining value / long-term label, added date, agent version, and click-to-copy Node ID / IP;
  - Flattened Bento Load & Ping charts with subtle gradient fills, an added Load Average chart, and fixed Y-axis scaling for nodes with >100 processes.
- **GPU-Composited Motion System**: Smooth compositor-only transforms across progress meters, card interactions, view switches, collapsible sections, and the bottom-left visitor info widget, fully honoring `prefers-reduced-motion`.
- **Modern Stack & Lean Archive**: Powered by Next.js 16.5 + React 19.2 + Tailwind CSS v4.3 + TypeScript 5.9 with original artwork and a lean **~4.8 MB** theme archive.

> 💡 **Notice**: This repository delivers the frontend theme layer only (no backend server or agent). Upload `komari-aperture-theme.zip` from Releases directly in Komari Admin.

---

## 🧩 Featured Modules

| Module | Purpose | Highlights |
| :--- | :--- | :--- |
| 🌐 **3D Interactive Globe** | Global node distribution and health pins | Drag to explore, hover to pause, toggleable auto-rotate, and side leader callouts |
| 📊 **Cluster Overview** | Online ratio, avg CPU/RAM, live network speed, and traffic bar | Paired 2×2 metrics on left + tall vertical dual-tone traffic bar on right |
| ⚠️ **Node Alerts & System Clock** | Offline, high-load, and expiring-soon alerts + ISO week / UTC clock | Clean healthy state when clear; urgent warnings surface immediately |
| 🗂️ **3-Density Node Array** | Large cards, compact cards, list view, and responsive auto mode | Instant search by group, region, name, OS, tags, or IP |
| 📈 **Node Detail Telemetry** | Live latency summary, load curves, and multi-target Ping charts | Peak smoothing, toggleable series, and multi-window history |
| 💱 **Remaining Value Calculator** | Live FX conversion, monthly cost, and remaining lease value | Automatically synced with guest visibility controls |
| 📡 **Visitor Status Widget** | Client form factor (including tablet PC-mode detection), browser, and public IP | Smooth bottom-left morph animation, one-click IP copy, toggleable from admin |

---

## ⚙️ Komari Admin Theme Settings (4 Sections · 20 Options)

Configure site-wide defaults in Komari Admin → **Settings** → **Theme Settings** ([komari-theme.json](komari-theme.json)). Visitors can personalize locally via the top-right popover, and logged-in admins can preview freely or publish via **Save current as site default**:

| Section | Options |
| :--- | :--- |
| **General** | Custom Brand Name (falls back to Komari site name, then `镜界 · Aperture`) · Default Appearance (`system` by default, or `dark` / `light`) · Default Language (`auto` browser detection / `zh-CN` / `zh-TW` / `en`) · Default Node View (`auto` by default: Large on desktop, Compact on tablet, List on mobile) · Offline Server Position · Show Total RAM & Disk on Large Cards |
| **Backdrop & Wallpaper** | Custom Wallpaper URL (graceful fallback to built-in Aperture optical backdrop) · Wallpaper Visibility (`off` / `subtle` / `balanced` / `vivid`) |
| **Overview & Widgets** | Cluster Overview · 3D Global Map · Auto-rotate 3D Globe by Default · System Time · Alerts · Network Speed · Region Overview · Visitor Info Widget (zero external IP requests when off) · Live Latency Card on Details Page |
| **Guest Display** | Show Prices to Guests · Show Expiration to Guests · Show Node IP to Guests (always visible to logged-in admins) |

---

## 🚀 Installation & Deployment

1. Download the latest `komari-aperture-theme.zip` from the [Releases page](https://github.com/JettHayes/komari-aperture/releases/latest).
2. Open Komari Admin → **Settings** → **Themes**.
3. Upload the `.zip` archive and activate **镜界 · Aperture**.
4. Refresh your dashboard.

> ⚠️ **Note**: Do not upload GitHub's auto-generated *Source code (zip)*, which lacks the compiled `dist/` static export required by Komari.

---

## 🛠️ Technology Stack

- **Framework**: Next.js 16.5 (App Router, Static HTML Export)
- **Runtime & Language**: React 19.2 · TypeScript 5.9
- **Styling & Liquid Glass**: Tailwind CSS v4.3 · WebGL2 Liquid Glass · Motion 12
- **UI & Charts**: Radix UI · shadcn/ui · Recharts · D3-Geo · TopoJSON
- **Transport**: JSON-RPC 2.0 (WebSocket with automatic HTTP fallback)

---

## 📜 License

This project is licensed under **[CC BY-NC-SA 4.0 (Attribution-NonCommercial-ShareAlike 4.0 International)](LICENSE)**:

- ✅ **Allowed**: Reading source code, non-commercial use, modification, and sharing with attribution (adapted material shared publicly must use the same or a compatible license).
- ❌ **Prohibited**: Unauthorized commercial use, selling packages, or embedding into paid commercial products.

> Copyright © 2026 **Jett Hayes** ([GitHub @JettHayes](https://github.com/JettHayes/komari-aperture))
