# CloudGuard · 云哨 (Releases, Issues & Plugin SDK)

> **默认只读 · 零云端中转 · 100% Pure AppKit 原生丝滑体验 · 44+ 云厂商与 AI 额度哨台**
>
> - 🌐 项目官网：[https://cloudguard.openrowan.com](https://cloudguard.openrowan.com)
> - 📖 API 凭据配置教程：[https://cloudguard.openrowan.com/guide.html](https://cloudguard.openrowan.com/guide.html)
> - 🧩 第三方插件开发文档：[https://cloudguard.openrowan.com/plugins.html](https://cloudguard.openrowan.com/plugins.html)（或查看本仓库 [`PLUGINS.md`](./PLUGINS.md)）
> - 🔒 安全与隐私架构说明：[https://cloudguard.openrowan.com/privacy.html](https://cloudguard.openrowan.com/privacy.html)

---

## 📦 下载安装 (macOS 14.0+ · Apple Silicon)

前往 [**GitHub Releases ↗**](https://github.com/raylenzed/cloudguard-releases/releases) 下载最新 `.dmg` 安装包，双击打开并将 **`CloudGuard.app`** 拖入 `/Applications` 即可使用。

---

## ✨ 核心特性（v7.6）

- **100% Pure AppKit 原生架构**：零 Electron / 零 WebView / 零 SwiftUI 桥接开销，支持 Keep-Alive 毫秒级切页、双击窗口边缘快速平铺/还原（`⌃⌥↩`）、浅色/深色与 Liquid Glass 材质。
- **一键隐私打码模式（`⇧⌘H`）**：点击侧边栏小眼睛或按 `⇧⌘H`，全界面邮箱、公网 IP、项目/结算/组织/账号 ID、域名与工作目录一键自动脱敏，安心截图分享。
- **AI 工具防顶号与登录分布矩阵**：实时解析 `Antigravity`、`agy CLI`（含 `antigravity-oauth-token` 非敏感身份与各目录会话足迹）、`Gemini CLI`、`Colab`、`gcloud`、`GitHub CLI (gh)`、`Claude Code`、`Codex CLI` 登录状态。
- **44+ 内置云厂商、域名商与多 Key AI 额度监控**：
  - **公有云与海外 VPS**：GCP、AWS & Lightsail、阿里云、腾讯云、Oracle Cloud (免装 CLI 纯 Go 直连)、Azure、华为云、火山引擎、OVHcloud、Scaleway、Hetzner、DigitalOcean、Vultr、Linode、搬瓦工、Netcup、SolusVM
  - **边缘与 Serverless**：Cloudflare、Vercel、Railway、Render、Fly.io、Supabase、Neon、Upstash
  - **域名到期日历、实时比价与 SSL 巡检**：Spaceship、Porkbun、Namecheap、Namesilo、GoDaddy、Dynadot、Name.com、Gandi、Netim
  - **多账号 / 多 API Key 额度聚合**：OpenAI (Official Admin & OneAPI/NewAPI 兼容网关)、Google Gemini、Anthropic Claude、xAI Grok、Groq、Mistral、DeepSeek、OpenRouter、硅基流动 (SiliconFlow)、Moonshot (Kimi)
- **开放 `.cgplugin` 第三方插件生态**：支持拖拽、本地选择或 HTTPS URL 一键安装第三方插件包（沙箱凭证隔离 + `STDIN` JSON 传参 + 自带 `icon.svg/png` 矢量渲染）。

---

## 💡 提交新功能需求 / Bug 反馈 / 社区插件

本仓库专门用于发布正式版安装包、收集用户反馈与托管开放插件规范：

- [✨ **提交新云厂商或新功能需求 (Feature Request)**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=feature_request.yml)
- [🐛 **反馈 Bug 或界面问题 (Bug Report)**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=bug_report.yml)
- [🧩 **分享你开发的 `.cgplugin` 第三方插件**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=plugin_submission.yml)

---

## 🛡️ 可验证的安全承诺

1. **零后台服务器 / 零遥测上传**：软件不连接任何自有后端（你随时可用 Surge / Little Snitch 抓包验证：网络请求仅直连你亲自配置的各大云官方 HTTPS API）。
2. **默认只读护栏**：一切启停电源、DNS 修改或续费操作均需弹窗显式确认后才临时放行，并记录本地脱敏审计日志 `~/.local/state/cloudguard/audit.jsonl`。
3. **第三方插件凭证隔离**：外部插件仅能通过 `STDIN` 接收其自身插件 ID 名下的配置项，绝无法读取其他厂商密钥。
