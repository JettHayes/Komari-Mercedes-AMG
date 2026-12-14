<a id="top"></a>

<p align="center">
  <img src="docs/images/komari-spatial-glass-showcase.png" alt="镜界 · Aperture theme showcase" width="100%">
</p>

<h1 align="center">镜界 · Aperture</h1>

<p align="center">
  <img src="https://img.shields.io/badge/English-00A19B?style=for-the-badge" alt="English">
  &nbsp;
  <a href="README.md"><img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-1C1C22?style=for-the-badge" alt="简体中文"></a>
</p>

<p align="center">
  <a href="https://github.com/JettHayes/komari-aperture/releases/latest"><img src="https://img.shields.io/github/v/release/JettHayes/komari-aperture?label=Aperture&amp;color=00A19B&amp;style=flat-square" alt="Latest Release"></a>
  <a href="https://github.com/komari-monitor/komari"><img src="https://img.shields.io/badge/Komari-Theme-1C1C22?style=flat-square" alt="Komari Theme"></a>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-00A19B?style=flat-square&amp;logo=nextdotjs&amp;logoColor=white" alt="Next.js"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-1C1C22?style=flat-square&amp;logo=react&amp;logoColor=white" alt="React"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.9-00A19B?style=flat-square&amp;logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-1C1C22?style=flat-square&amp;logo=tailwindcss&amp;logoColor=white" alt="Tailwind CSS"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-CC_BY--NC--SA_4.0-00A19B?style=flat-square" alt="CC BY-NC-SA 4.0"></a>
</p>

<p align="center">
  <a href="#features">Features</a> &nbsp;·&nbsp; <a href="#interface">Interface &amp; devices</a> &nbsp;·&nbsp; <a href="#install">Installation</a> &nbsp;·&nbsp; <a href="#settings">Settings</a> &nbsp;·&nbsp; <a href="#license">License</a>
</p>

---

**镜界 · Aperture** is a frontend theme for the open-source server monitor [Komari](https://github.com/komari-monitor/komari), providing an interactive 3D node globe, cluster overview, three-density node views, per-node telemetry details, and lease value calculation.

It pairs a dark charcoal frosted theme with a spatial light gallery theme, combining WebGL2 Liquid Glass interactive controls (with automatic CSS frosted-glass fallback) and adaptive layouts across desktops, tablets, and phones.

> [!IMPORTANT]
> This repository delivers the frontend theme layer only and does not include the Komari backend or agent. Deploy [Komari](https://github.com/komari-monitor/komari) first (`≥ 1.0.7` recommended; managed theme settings require `≥ 1.0.5`).

<a id="features"></a>

## 🧭 Features

| Module | Description |
| --- | --- |
| 3D Interactive Globe | Displays global node locations and online status with drag exploration, hover-to-pause, auto-rotate toggle, and side callouts |
| Cluster Overview | Aggregates online ratio, average CPU/RAM, live network speed, and traffic quota with numerator and percentage aligned to per-node metering rules |
| Alerts & Clock | Surfaces offline, high-load, and expiring-within-7-days warnings alongside local time, UTC, and ISO week |
| Three-Density Node Views | Large cards, compact cards, list view, and responsive `auto` mode with instant filtering by group, region, name, OS, tags, or IP |
| Traffic & Billing | Shows traffic quota progress, metering mode (bidirectional, max direction, etc.), cumulative uplink/downlink breakdown, FX conversion, and remaining lease value |
| Node Detail Analytics | Live heartbeat latency & packet-loss cards, 6-tile realtime Hero metrics, historical load & Ping charts with peak smoothing, and a sticky specs/billing rail |
| Visitor Status Widget | Collapsible bottom-left widget showing client form factor (including tablet desktop mode), browser, and one-click-copy public IP; toggleable in admin |

<a id="interface"></a>

## 🎨 Interface and devices

Desktops render a 12-column asymmetric Bento dashboard defaulting to Large cards. Tablets automatically reorder overview widgets and default to Compact cards (including landscape tablets and desktop-mode UAs). Phones prioritize key metrics with collapsible 3D globe and spec panels, defaulting to a compact three-row List view with bottom safe-area clearance and touch-friendly controls.

The interface follows the system light/dark appearance by default and offers `System / Light / Dark` switching with a circular View Transition reveal. Dark mode pairs charcoal glass (`#111113` / `#1C1C22`) with teal accents (`#27F4D2` / `#00A19B`) and 1px top rim highlights; light mode uses a spatial gray canvas (`#F5F5F7`) with translucent white cards. Core controls—buttons, segmented tabs, search inputs, menus, and dialogs—use WebGL2 Liquid Glass refraction with automatic CSS fallback, while all motion respects `prefers-reduced-motion`.

<a id="install"></a>

## 🚀 Installation

1. Download the latest `komari-aperture-theme.zip` from [Releases](https://github.com/JettHayes/komari-aperture/releases/latest).
2. Open Komari Admin → **Settings** → **Theme Management**.
3. Upload `komari-aperture-theme.zip` and activate **镜界 · Aperture**.
4. Refresh the dashboard (a hard refresh is recommended after upgrading).

> [!WARNING]
> Do not upload GitHub's auto-generated `Source code (zip)`. It lacks the static `dist/` export required by Komari.

<a id="settings"></a>

## ⚙️ Theme settings

Admins can configure site-wide defaults in Komari Admin → **Settings** → **Theme Management** (schema in [komari-theme.json](komari-theme.json)). Visitor changes in the top-right popover stay local to their browser, while logged-in admins can preview changes and click **Save current as site default**.

| Section | Options |
| --- | --- |
| General | Custom Brand Name · Default Appearance (`system` by default, or `dark` / `light`) · Default Language (`auto` / `zh-CN` / `zh-TW` / `en`) · Default Node View (`auto` by default, or Large / Compact / List) · Offline Server Position · Show Total RAM & Disk on Large Cards |
| Backdrop & Wallpaper | Custom Wallpaper URL (falls back to built-in optical backdrop on error) · Wallpaper Visibility (`off` / `subtle` / `balanced` / `vivid`) |
| Overview & Widgets | Cluster Overview · 3D Global Map · Auto-rotate 3D Globe by Default · System Time · Alerts · Network Speed · Region Overview · Visitor Info Widget (zero external IP requests when off) · Live Latency Card on Details Page |
| Guest Display | Show Prices to Guests · Show Expiration to Guests · Show Node IP to Guests (hidden from guests only; always visible to logged-in admins) |

<a id="license"></a>

## 📄 License

镜界 · Aperture © 2026 [JettHayes](https://github.com/JettHayes). Licensed under **[CC BY-NC-SA 4.0 (Attribution-NonCommercial-ShareAlike 4.0 International)](LICENSE)**: non-commercial use, modification, and sharing are permitted with attribution, and publicly shared adaptations must use the same or a compatible license. Unauthorized commercial use or resale is prohibited.

<p align="center"><a href="#top">↑ Back to top</a></p>
