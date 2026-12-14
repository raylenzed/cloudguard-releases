const BILLING_URL = "https://platform.openai.com/settings/organization/billing/overview";
const X_CONSOLE_URL = "https://console.x.com/";

let activeTabMode = "openai"; // "openai" | "xapi"
let currentState = {
  sessionKey: "",
  activeOrgId: "",
  activeProjectId: "",
  capturedAt: 0,
  orgs: [],
  accountEmail: "",
  accountName: "",
  accountId: "",
  xAccountId: "",
  xCsrfToken: "",
  xTwid: "",
  xCapturedAt: 0
};
let isRevealed = false;
let toastTimer = null;

const statusPill = document.getElementById("statusPill");
const tabOpenAI = document.getElementById("tabOpenAI");
const tabXAPI = document.getElementById("tabXAPI");
const openaiPanel = document.getElementById("openaiPanel");
const xapiPanel = document.getElementById("xapiPanel");
const openConsoleLink = document.getElementById("openConsoleLink");

const emptyView = document.getElementById("emptyView");
const capturedView = document.getElementById("capturedView");
const accountAvatar = document.getElementById("accountAvatar");
const accountNameEl = document.getElementById("accountName");
const accountEmailEl = document.getElementById("accountEmail");
const reloadIdentityBtn = document.getElementById("reloadIdentityBtn");
const copyEmailBtn = document.getElementById("copyEmailBtn");
const orgStrip = document.getElementById("orgStrip");
const balanceValue = document.getElementById("balanceValue");
const balanceMeta = document.getElementById("balanceMeta");
const expiryBadge = document.getElementById("expiryBadge");
const sessPreview = document.getElementById("sessPreview");
const orgPreview = document.getElementById("orgPreview");
const projRow = document.getElementById("projRow");
const projPreview = document.getElementById("projPreview");
const toggleRevealBtn = document.getElementById("toggleRevealBtn");

const xEmptyView = document.getElementById("xEmptyView");
const xCapturedView = document.getElementById("xCapturedView");
const xBalanceValue = document.getElementById("xBalanceValue");
const xBalanceMeta = document.getElementById("xBalanceMeta");
const xExpiryBadge = document.getElementById("xExpiryBadge");
const xAccountPreview = document.getElementById("xAccountPreview");
const xCookieStatus = document.getElementById("xCookieStatus");

const toastEl = document.getElementById("toast");

function maskToken(tok) {
  if (!tok || tok.length <= 12) return "—";
  return `${tok.slice(0, 9)}••••••${tok.slice(-4)}`;
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2400);
}

function activeOrgTitle() {
  const found = (currentState.orgs || []).find((o) => o.id === currentState.activeOrgId);
  return found && found.title && found.title !== found.id ? found.title : "";
}

function buildClipboardBundle() {
  const lines = [`Authorization: Bearer ${currentState.sessionKey}`];
  if (currentState.activeOrgId) {
    lines.push(`OpenAI-Organization: ${currentState.activeOrgId}`);
  }
  if (currentState.activeProjectId) {
    lines.push(`OpenAI-Project: ${currentState.activeProjectId}`);
  }
  return lines.join("\n");
}

function setActiveTabMode(mode) {
  activeTabMode = mode === "xapi" ? "xapi" : "openai";
  tabOpenAI.classList.toggle("active", activeTabMode === "openai");
  tabXAPI.classList.toggle("active", activeTabMode === "xapi");
  openaiPanel.classList.toggle("hidden", activeTabMode !== "openai");
  xapiPanel.classList.toggle("hidden", activeTabMode !== "xapi");
  if (activeTabMode === "xapi") {
    openConsoleLink.href = X_CONSOLE_URL;
    openConsoleLink.textContent = "X 开发者台 ↗";
  } else {
    openConsoleLink.href = BILLING_URL;
    openConsoleLink.textContent = "OpenAI 账单台 ↗";
  }
  renderState();
}

function renderState() {
  const hasSess = Boolean(currentState.sessionKey);
  const hasX = Boolean(currentState.xAccountId);

  if (activeTabMode === "xapi") {
    if (!hasX) {
      statusPill.textContent = "待捕获 X";
      statusPill.className = "pill pill-idle";
      xEmptyView.classList.remove("hidden");
      xCapturedView.classList.add("hidden");
      return;
    }
    statusPill.textContent = "X 已就绪";
    statusPill.className = "pill pill-ok";
    xEmptyView.classList.add("hidden");
    xCapturedView.classList.remove("hidden");
    const twidText = currentState.xTwid ? ` (UID ${currentState.xTwid})` : "";
    xAccountPreview.textContent = `${currentState.xAccountId}${twidText}`;
    return;
  }

  if (!hasSess) {
    statusPill.textContent = "待捕获";
    statusPill.className = "pill pill-idle";
    emptyView.classList.remove("hidden");
    capturedView.classList.add("hidden");
    return;
  }

  const orgCount = (currentState.orgs || []).length;
  statusPill.textContent = orgCount > 1 ? `已就绪 · ${orgCount} 组织` : "已捕获会话";
  statusPill.className = "pill pill-ok";
  emptyView.classList.add("hidden");
  capturedView.classList.remove("hidden");

  sessPreview.textContent = isRevealed ? currentState.sessionKey : maskToken(currentState.sessionKey);
  toggleRevealBtn.textContent = isRevealed ? "隐藏" : "显示";

  const title = activeOrgTitle();
  const email = (currentState.accountEmail || "").trim();
  const displayName = (currentState.accountName || "").trim();
  if (email) {
    const initialSrc = displayName || email;
    accountAvatar.textContent = initialSrc.slice(0, 1).toUpperCase();
    accountNameEl.textContent = displayName || email.split("@")[0];
    accountEmailEl.textContent = email;
    copyEmailBtn.classList.remove("hidden");
    reloadIdentityBtn.classList.add("hidden");
  } else {
    accountAvatar.textContent = "O";
    accountNameEl.textContent = title ? `OpenAI (${title})` : "当前 OpenAI 会话";
    accountEmailEl.textContent = "点击右侧刷新页面，从登录接口识别邮箱";
    copyEmailBtn.classList.add("hidden");
    reloadIdentityBtn.classList.remove("hidden");
  }

  orgPreview.textContent = currentState.activeOrgId
    ? (title ? `${currentState.activeOrgId} (${title})` : currentState.activeOrgId)
    : "默认组织（未指定 Header）";

  if (currentState.activeProjectId) {
    projRow.classList.remove("hidden");
    projPreview.textContent = currentState.activeProjectId;
  } else {
    projRow.classList.add("hidden");
  }

  // Render organization switcher strip when >= 2 organizations exist
  orgStrip.innerHTML = "";
  if (orgCount > 1) {
    orgStrip.classList.remove("hidden");
    for (const org of currentState.orgs) {
      const btn = document.createElement("button");
      btn.className = `org-chip${org.id === currentState.activeOrgId ? " active" : ""}`;
      btn.textContent = org.title && org.title !== org.id ? `${org.title}` : org.id;
      btn.title = org.id;
      btn.addEventListener("click", async () => {
        currentState = await chrome.runtime.sendMessage({ type: "select_org", orgId: org.id });
        renderState();
        probeBalance();
      });
      orgStrip.appendChild(btn);
    }
  } else {
    orgStrip.classList.add("hidden");
  }
}

async function probeBalance() {
  if (!currentState.sessionKey) return;
  balanceValue.textContent = "查询中…";
  balanceMeta.textContent = "正在直查官方 credit_grants …";
  expiryBadge.classList.add("hidden");

  const res = await chrome.runtime.sendMessage({
    type: "probe_balance",
    orgId: currentState.activeOrgId
  });

  if (!res || !res.ok) {
    balanceValue.textContent = "会话可能已过期";
    balanceMeta.textContent = (res && res.error) ? res.error : "请刷新 OpenAI 账单页重新捕获";
    return;
  }

  balanceValue.textContent = `$${res.totalAvailable.toFixed(4)}`;
  const parts = [
    `总授信 $${res.totalGranted.toFixed(2)}`,
    `已用 $${res.totalUsed.toFixed(4)}`
  ];
  if (typeof res.monthSpend === "number") {
    parts.push(`本月 $${res.monthSpend.toFixed(4)}`);
  }
  balanceMeta.textContent = parts.join(" · ");

  if (res.nearestExpiresAt) {
    const expDate = new Date(res.nearestExpiresAt * 1000).toISOString().slice(0, 10);
    const daysLeft = Math.max(0, Math.floor((res.nearestExpiresAt * 1000 - Date.now()) / 86400000));
    expiryBadge.textContent = `剩 ${daysLeft} 天到期 (${expDate})`;
    expiryBadge.classList.remove("hidden");
  }
}

async function probeXCredits() {
  if (!currentState.xAccountId) return;
  xBalanceValue.textContent = "查询中…";
  xBalanceMeta.textContent = "正在直查 console.x.com /credits …";
  xExpiryBadge.classList.add("hidden");

  const res = await chrome.runtime.sendMessage({
    type: "probe_x_credits",
    accountId: currentState.xAccountId
  });

  if (res && typeof res.hasAuthToken === "boolean") {
    const flags = [];
    flags.push(res.hasAuthToken ? "auth_token ✓" : "缺 auth_token");
    flags.push(res.hasCt0 ? "ct0 ✓" : "缺 ct0");
    if (res.hasCfClearance) flags.push("cf_clearance ✓");
    xCookieStatus.textContent = flags.join(" · ");
  }

  if (!res || !res.ok) {
    xBalanceValue.textContent = "会话可能已过期";
    xBalanceMeta.textContent = (res && res.error) ? res.error : "请刷新 console.x.com 重新捕获";
    return;
  }

  if (res.twid) {
    currentState.xTwid = res.twid;
    xAccountPreview.textContent = `${currentState.xAccountId} (UID ${res.twid})`;
  }
  xBalanceValue.textContent = `$${res.totalBalance.toFixed(2)}`;
  const metaParts = [
    `免费赠金 $${res.freeBalance.toFixed(2)}`,
    `充值 $${res.paidBalance.toFixed(2)}`
  ];
  if (res.billingCycleSpendCap > 0) {
    metaParts.push(`周期上限 $${res.billingCycleSpendCap.toFixed(2)}`);
  }
  xBalanceMeta.textContent = metaParts.join(" · ");

  if (res.nearestExpiresAtMs) {
    const expDate = new Date(res.nearestExpiresAtMs).toISOString().slice(0, 10);
    const daysLeft = Math.max(0, Math.floor((res.nearestExpiresAtMs - Date.now()) / 86400000));
    xExpiryBadge.textContent = `剩 ${daysLeft} 天到期 (${expDate})`;
    xExpiryBadge.classList.remove("hidden");
  }
}

async function refreshStateAndProbe(autoSelectTab = false) {
  currentState = await chrome.runtime.sendMessage({ type: "get_state" });
  if (autoSelectTab) {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const activeUrl = (tabs[0] && tabs[0].url) || "";
      if (activeUrl.startsWith("https://console.x.com/")) {
        activeTabMode = "xapi";
      } else if (activeUrl.startsWith("https://platform.openai.com/")) {
        activeTabMode = "openai";
      } else if (!currentState.sessionKey && currentState.xAccountId) {
        activeTabMode = "xapi";
      }
    } catch (_) {}
  }
  setActiveTabMode(activeTabMode);
  if (activeTabMode === "xapi") {
    if (currentState.xAccountId) probeXCredits();
  } else if (currentState.sessionKey) {
    probeBalance();
  }
}

tabOpenAI.addEventListener("click", () => {
  setActiveTabMode("openai");
  if (currentState.sessionKey) probeBalance();
});

tabXAPI.addEventListener("click", () => {
  setActiveTabMode("xapi");
  if (currentState.xAccountId) probeXCredits();
});

document.getElementById("openXConsoleBtn").addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const active = tabs[0];
  if (active && active.url && active.url.startsWith("https://console.x.com/")) {
    await chrome.tabs.reload(active.id);
    showToast("正在刷新当前 X Console 页面捕获会话…");
  } else {
    await chrome.tabs.create({ url: X_CONSOLE_URL });
  }
});

document.getElementById("copyXAccBtn").addEventListener("click", async () => {
  if (!currentState.xAccountId) return;
  await navigator.clipboard.writeText(currentState.xAccountId);
  showToast(`已复制 Account ID: ${currentState.xAccountId}`);
});

document.getElementById("copyXBundleBtn").addEventListener("click", async () => {
  const res = await chrome.runtime.sendMessage({ type: "export_x_bundle" });
  if (!res || !res.ok) {
    showToast((res && res.error) || "导出 X 凭据失败");
    return;
  }
  await navigator.clipboard.writeText(res.bundle);
  showToast("已复制完整 X Console cURL（可直接粘贴到 Mac / iOS 云哨）");
});

document.getElementById("syncXAppBtn").addEventListener("click", async () => {
  const res = await chrome.runtime.sendMessage({ type: "export_x_bundle" });
  if (!res || !res.ok) {
    showToast((res && res.error) || "未获取到完整 X Console 会话");
    return;
  }
  await navigator.clipboard.writeText(res.bundle);
  const params = new URLSearchParams();
  if (res.accountId) params.set("account_id", res.accountId);
  if (res.twid) params.set("twid", res.twid);

  // URL 本身绝不携带任何 Cookie / Token（仅走本机剪贴板）
  const deepLink = `cloudguard://import-xapi-clipboard?${params.toString()}`;
  const link = document.createElement("a");
  link.href = deepLink;
  document.body.appendChild(link);
  link.click();
  link.remove();
  showToast("已唤醒 CloudGuard · 云哨导入 X API 额度并扫描！");
});

document.getElementById("refreshXBtn").addEventListener("click", () => {
  probeXCredits();
});

document.getElementById("clearXBtn").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "clear_x_state" });
  await refreshStateAndProbe(false);
  showToast("已清空浏览器内存中的 X 会话缓存");
});

document.getElementById("openBillingBtn").addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const active = tabs[0];
  if (active && active.url && active.url.startsWith("https://platform.openai.com/")) {
    await chrome.tabs.reload(active.id);
    showToast("正在刷新当前 OpenAI 页面捕获会话…");
  } else {
    await chrome.tabs.create({ url: BILLING_URL });
  }
});

toggleRevealBtn.addEventListener("click", () => {
  isRevealed = !isRevealed;
  renderState();
});

reloadIdentityBtn.addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const active = tabs[0];
  if (active && active.url && active.url.startsWith("https://platform.openai.com/")) {
    await chrome.tabs.reload(active.id);
    showToast("正在刷新当前 OpenAI 页面以捕获账号邮箱…");
  } else {
    const openTabs = await chrome.tabs.query({ url: "https://platform.openai.com/*" });
    if (openTabs.length > 0) {
      await chrome.tabs.reload(openTabs[0].id);
      showToast("正在刷新 OpenAI 控制台标签页以捕获邮箱…");
    } else {
      await chrome.tabs.create({ url: BILLING_URL });
    }
  }
});

copyEmailBtn.addEventListener("click", async () => {
  if (!currentState.accountEmail) return;
  await navigator.clipboard.writeText(currentState.accountEmail);
  showToast(`已复制账号邮箱 ${currentState.accountEmail}`);
});

document.getElementById("copySessBtn").addEventListener("click", async () => {
  if (!currentState.sessionKey) return;
  await navigator.clipboard.writeText(currentState.sessionKey);
  showToast("已复制 Session Key (sess-…)");
});

document.getElementById("copyOrgBtn").addEventListener("click", async () => {
  if (!currentState.activeOrgId) {
    showToast("当前账号使用默认组织，无需单独填 org-…");
    return;
  }
  await navigator.clipboard.writeText(currentState.activeOrgId);
  showToast(`已复制 ${currentState.activeOrgId}`);
});

document.getElementById("copyBundleBtn").addEventListener("click", async () => {
  if (!currentState.sessionKey) return;
  await navigator.clipboard.writeText(buildClipboardBundle());
  showToast("已复制 sess-… + org-…（可直接粘贴到 Mac / iOS 云哨）");
});

document.getElementById("syncAppBtn").addEventListener("click", async () => {
  if (!currentState.sessionKey) return;
  await navigator.clipboard.writeText(buildClipboardBundle());
  const params = new URLSearchParams();
  if (currentState.activeOrgId) params.set("org", currentState.activeOrgId);
  const title = activeOrgTitle();
  if (title) params.set("title", title);
  if (currentState.accountEmail) params.set("email", currentState.accountEmail);
  if (currentState.accountName) params.set("name", currentState.accountName);
  if (currentState.activeProjectId) params.set("proj", currentState.activeProjectId);

  // URL 本身绝不携带任何密钥（sess-… 仅走本机系统剪贴板）
  const deepLink = `cloudguard://import-openai-clipboard?${params.toString()}`;
  const link = document.createElement("a");
  link.href = deepLink;
  document.body.appendChild(link);
  link.click();
  link.remove();
  showToast("已唤醒 CloudGuard · 云哨自动导入并扫描！");
});

document.getElementById("refreshBtn").addEventListener("click", () => {
  probeBalance();
});

document.getElementById("clearBtn").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "clear_state" });
  isRevealed = false;
  await refreshStateAndProbe();
  showToast("已清空浏览器内存中的会话缓存");
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "session" && (changes.sessionKey || changes.orgs || changes.activeOrgId || changes.accountEmail || changes.accountName || changes.xAccountId || changes.xCsrfToken)) {
    refreshStateAndProbe(false);
  }
});

refreshStateAndProbe(true);
