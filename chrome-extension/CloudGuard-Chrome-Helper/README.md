# CloudGuard · 云哨助手 (Chrome Extension MV3)

用于在 Chrome 浏览 `https://platform.openai.com` 时免 F12 自动提取当前账号的 **Session Key (`sess-…`)** 与全部 **Organization ID (`org-…`)**，实时预览 `/v1/dashboard/billing/credit_grants` 可用余额及赠金到期时间，并**一键唤醒 macOS 端 `CloudGuard.app` 同步入库与扫描**。

## 安全设计
- **纯内存暂存**：仅使用 `chrome.storage.session`（浏览器 RAM 内存），不落盘、不同步云端，关闭 Chrome 即自动销毁。
- **URL 零密钥传输**：唤醒 `cloudguard://import-openai-clipboard` 时，URL 参数仅传递非敏感组织标识，`sess-…` 仅通过本机剪贴板传递并写入 `~/.config/cloudguard/providers.json`（`0600` 权限）。
- **最小权限**：仅声明 `https://api.openai.com/*` 与 `https://platform.openai.com/*`。

## 安装步骤（5 秒拖入安装）
1. 在 **CloudGuard · 云哨** → `OpenAI API` → `配置密钥` 中点击 **「Chrome 提取插件」**（会在 Finder 自动高亮定位 `CloudGuard-Chrome-Helper` 文件夹，并复制 `chrome://extensions`）。
2. 在登录了 OpenAI 的 Chrome 窗口地址栏粘贴打开 `chrome://extensions`，打开右上角 **「开发者模式」**。
3. 将 Finder 中高亮的 **`CloudGuard-Chrome-Helper`** 文件夹直接拖入页面（或点击「加载已解压的扩展程序」选中该目录）。
4. 访问或刷新 `https://platform.openai.com/settings/organization/billing/overview`，右上角云哨图标出现绿色 `OK` 角标后点击，即可预览精确余额并点 **「一键同步到 CloudGuard · 云哨并扫描」**。
