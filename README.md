<div align="center">

<img src="build/icon.png" width="128" height="128" alt="EasyStream" />

# EasyStream

**Turn your console's Twitch broadcast into a full OBS production.**

[![License: Noncommercial](https://img.shields.io/badge/License-Noncommercial-9146FF?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-4B1D8F?style=flat-square)](https://github.com)
[![Electron](https://img.shields.io/badge/Electron-28-1a0933?style=flat-square&logo=electron&logoColor=white)](https://electronjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-4B1D8F?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

</div>

---

## Overview

PlayStation and Xbox ship with native Twitch broadcasting, but you get zero control over how your stream looks — no overlays, no alerts, no scene switching, no branding. EasyStream reroutes that broadcast through your PC so OBS can see it as a plain video source. You add your layout in OBS, then push the polished result to Twitch yourself.

It does this without any console modification, capture card, or account manipulation. A local DNS server redirects the Twitch ingest hostname to your PC, and a local RTMP server accepts the console's stream for OBS to consume.

<h2 style="color:red">***Tested only on the PS5***</h2>

<br/>

## How it works

```
  ┌──────────┐      DNS query      ┌───────────────┐
  │  PS5     │ ──────────────────► │  EasyStream   │
  │          │    RTMP broadcast   │   DNS + RTMP  │
  └──────────┘ ──────────────────► │   on your PC  │
                                   └───────┬───────┘
                                           │
                                           ▼
                                     ┌──────────┐
                                     │   OBS    │  add overlays,
                                     │  Studio  │  banners, alerts
                                     └────┬─────┘
                                          │
                                          ▼
                                      Twitch.tv
```

<br/>

## Installation

<table>
<tr>
<td width="50%" valign="top">

### Windows

Download `EasyStream-Setup-X.Y.Z.exe` from the [latest release](../../releases/latest).

Run the installer. A UAC prompt appears on first launch — required to bind DNS port 53.

```
Installer size:  ~78 MB
Runtime:         Electron 28 (bundled)
Admin required:  Yes (port 53)
```

</td>
<td width="50%" valign="top">

### Linux

Download the AppImage or `.deb` from the [latest release](../../releases/latest).

**AppImage**
```bash
chmod +x EasyStream-*.AppImage
sudo ./EasyStream-*.AppImage
```

**Debian / Ubuntu**
```bash
sudo dpkg -i easystream_*.deb
sudo easystream
```

</td>
</tr>
</table>

<br/>

## Quick Start

<table>
<tr>
<td width="60" align="center"><strong>1</strong></td>
<td>Launch EasyStream. Start the DNS server and the RTMP relay from the dashboard. Both indicators turn green.</td>
</tr>
<tr>
<td align="center"><strong>2</strong></td>
<td>On your console, open network settings. Set primary and secondary DNS to the IP shown in EasyStream's header.</td>
</tr>
<tr>
<td align="center"><strong>3</strong></td>
<td>Fully power-cycle the console (not rest mode). PS5 caches DNS and will not refresh otherwise.</td>
</tr>
<tr>
<td align="center"><strong>4</strong></td>
<td>Start broadcasting from the console. When EasyStream detects the stream, the dashboard shows a copyable OBS URL.</td>
</tr>
<tr>
<td align="center"><strong>5</strong></td>
<td>In OBS, add a <strong>Media Source</strong>, uncheck "Local File", paste the URL, set input format to <code>rtmp</code>. The console feed appears as a regular source.</td>
</tr>
<tr>
<td align="center"><strong>6</strong></td>
<td>Arrange overlays, alerts, webcam. Configure OBS to stream to Twitch with your real stream key. Go live.</td>
</tr>
</table>

Detailed console-specific DNS instructions are available in the in-app **Setup Guide** tab.

<br/>

## Features

| Dashboard | Networking | Production |
|---|---|---|
| Live bitrate monitor | Custom DNS port | OBS Media Source URL auto-detected |
| Stream source / received bytes | Configurable intercept domains | Forward RTMP to Twitch directly |
| DNS query log with filters | Upstream DNS override | Low-latency RTMP (no GOP cache) |
| Per-session stream stats | Windows firewall auto-config | Works with any OBS version |

<br/>

## Build from source

Requires Node.js 20 or newer.

```bash
git clone https://github.com/YOUR_USER/easystream.git
cd easystream
npm install

npm run icons       # regenerate build/icon.ico + build/icon.png
npm run dev         # development (hot reload)
npm run package     # Windows installer  -> dist/
npm run package:linux   # AppImage + deb -> dist/
```

### Continuous builds

Push a tag matching `v*` and GitHub Actions builds both platforms and attaches them to a release:

```bash
git tag v1.0.0
git push origin v1.0.0
```

<br/>

## Architecture

<details>
<summary><strong>Project structure</strong></summary>

```
src/
├── main/                     Electron main process
│   ├── main.ts               app lifecycle, elevation, firewall
│   ├── preload.ts            contextBridge, IPC surface
│   ├── ipc-handlers.ts       channel routing
│   └── services/
│       ├── dns-server.ts     dns2-based local resolver
│       ├── rtmp-relay.ts     node-media-server wrapper
│       ├── stream-monitor.ts bitrate/session tracking
│       ├── settings-store.ts electron-store persistence
│       └── network-utils.ts  IP detection, firewall, admin
│
└── renderer/                 React UI
    └── src/
        ├── App.tsx
        ├── components/       Header, StatusPanel, Settings…
        ├── hooks/            useIpc, useStreamStatus
        └── lib/              types, constants
```

</details>

<details>
<summary><strong>Stack</strong></summary>

- **Electron 28** — desktop shell with native OS access for port 53
- **React 18 + TypeScript** — UI
- **Tailwind CSS** — styling
- **dns2** — embedded DNS server
- **node-media-server** — RTMP ingest
- **electron-store** — persistence
- **electron-builder** — packaging (NSIS / AppImage / deb)

</details>

<details>
<summary><strong>Intercepted domains</strong></summary>

By default only Twitch's RTMP ingest infrastructure is redirected:

```
*.live-video.net
```

All other Twitch domains (`api.twitch.tv`, `id.twitch.tv`, `gql.twitch.tv`, `ingest.twitch.tv` for the ingest-list API, etc.) resolve normally through upstream DNS so login, chat and API calls keep working.

</details>

<br/>

## Caveats

- **Twitch only.** YouTube, Facebook Gaming and others use RTMPS with certificate pinning. Intercepting those requires a custom CA installed on the console, which consoles don't allow without modification.
- **Latency is 500–800 ms** through the RTMP → OBS → Twitch chain. If latency matters more than overlays, a capture card sits around 100 ms.
- **PS5 DNS cache is stubborn.** Only a full power cycle reliably refreshes it. Rest mode retains the cache.
- **Port 53 needs elevation.** Windows requests UAC automatically; Linux requires `sudo` or `setcap cap_net_bind_service`.

<br/>

## License

Released under the [PolyForm Noncommercial License 1.0.0](LICENSE).

Free to use, modify and distribute for any non-commercial purpose (personal
use, hobby projects, education, research, non-profits). Commercial use —
including selling the software, bundling it in paid products, or offering
it as a paid service — is not permitted without a separate commercial
license from the author.
