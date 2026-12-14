// CloudGuard · 云哨助手 (Manifest V3 Service Worker)
// 仅在浏览器内存中 (chrome.storage.session) 暂存捕获到的 OpenAI Session Key 与组织列表，
// 绝不落盘、绝不上传任何第三方服务器；关闭 Chrome 后自动销毁。

const SESS_RE = /^Bearer\s+(sess-[A-Za-z0-9_-]{16,})$/i;
const JWT_RE = /^Bearer\s+(eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;
const ORG_RE = /^(org-[A-Za-z0-9_-]{8,})$/i;
const PROJ_RE = /^(proj_[A-Za-z0-9_-]{8,})$/i;
const X_ACCOUNT_RE = /\/api\/accounts\/([0-9]{6,32})(?:\/|$|\?)/;

let inflightDiscoveryForToken = "";

/**
 * Decodes ONLY the non-secret OpenAI profile claims (`email`, `name`, `user_id`) from a transient
 * `Bearer eyJ...` Auth0 JWT header (e.g. `POST /v1/dashboard/onboarding/login`).
 * The JWT itself is NEVER stored, cached, or forwarded anywhere.
 */
function decodeJwtProfile(jwt) {
  try {
    const parts = jwt.split(".");
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder("utf-8").decode(bytes));
    if (!payload || typeof payload !== "object") return null;

    const prof = (payload["https://api.openai.com/profile"] && typeof payload["https://api.openai.com/profile"] === "object")
      ? payload["https://api.openai.com/profile"]
      : {};
    const auth = (payload["https://api.openai.com/auth"] && typeof payload["https://api.openai.com/auth"] === "object")
      ? payload["https://api.openai.com/auth"]
      : {};

    const email = (typeof prof.email === "string" && prof.email.trim())
      || (typeof payload.email === "string" && payload.email.trim())
      || "";
    const name = (typeof prof.name === "string" && prof.name.trim())
      || (typeof payload.name === "string" && payload.name.trim())
      || "";
    const userId = (typeof auth.user_id === "string" && auth.user_id.trim()) || "";
    if (!email && !name) return null;
    return { email, name, userId };
  } catch (_) {
    return null;
  }
}

async function getSessionState() {
  const data = await chrome.storage.session.get([
    "sessionKey",
    "activeOrgId",
    "activeProjectId",
    "capturedAt",
    "orgs",
    "accountEmail",
    "accountName",
    "accountId",
    "identityCapturedAt",
    "xAccountId",
    "xCsrfToken",
    "xTwid",
    "xCapturedAt"
  ]);
  return {
    sessionKey: data.sessionKey || "",
    activeOrgId: data.activeOrgId || "",
    activeProjectId: data.activeProjectId || "",
    capturedAt: data.capturedAt || 0,
    orgs: Array.isArray(data.orgs) ? data.orgs : [],
    accountEmail: data.accountEmail || "",
    accountName: data.accountName || "",
    accountId: data.accountId || "",
    identityCapturedAt: data.identityCapturedAt || 0,
    xAccountId: data.xAccountId || "",
    xCsrfToken: data.xCsrfToken || "",
    xTwid: data.xTwid || "",
    xCapturedAt: data.xCapturedAt || 0
  };
}

async function readXConsoleCookies() {
  try {
    const list = await chrome.cookies.getAll({ url: "https://console.x.com" });
    const byName = new Map();
    for (const c of list || []) {
      if (c && c.name && typeof c.value === "string") {
        byName.set(c.name, c.value);
      }
    }
    const pairs = [];
    for (const [k, v] of byName.entries()) {
      pairs.push(`${k}=${v}`);
    }
    const ct0 = byName.get("ct0") || "";
    const authToken = byName.get("auth_token") || "";
    const cfClearance = byName.get("cf_clearance") || "";
    const rawTwid = byName.get("twid") || "";
    const twidMatch = decodeURIComponent(rawTwid).match(/u=([0-9]+)/);
    return {
      cookieHeader: pairs.join("; "),
      ct0,
      authToken,
      hasAuthToken: Boolean(authToken),
      hasCt0: Boolean(ct0),
      hasCfClearance: Boolean(cfClearance),
      twid: twidMatch ? twidMatch[1] : ""
    };
  } catch (_) {
    return { cookieHeader: "", ct0: "", authToken: "", hasAuthToken: false, hasCt0: false, hasCfClearance: false, twid: "" };
  }
}

function updateBadge(captured) {
  if (captured) {
    chrome.action.setBadgeText({ text: "OK" });
    chrome.action.setBadgeBackgroundColor({ color: "#188A3A" });
  } else {
    chrome.action.setBadgeText({ text: "" });
  }
}

function parseOrgList(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((item) => item && typeof item.id === "string" && item.id.startsWith("org-"))
    .map((item) => ({
      id: item.id,
      title: item.title || item.name || item.id,
      name: item.name || "",
      isDefault: Boolean(item.is_default)
    }));
}

function pickPrimaryOrgMember(membersData, preferredUserId) {
  if (!Array.isArray(membersData)) return null;
  const humans = membersData.filter((m) =>
    m && !m.is_service_account && m.user && typeof m.user.email === "string" && m.user.email.trim()
  );
  if (humans.length === 0) return null;
  const pick = (preferredUserId && humans.find((m) => m.user.id === preferredUserId))
    || humans.find((m) => m.is_default && m.role === "owner")
    || humans.find((m) => m.role === "owner")
    || humans.find((m) => m.is_default)
    || humans[0];
  return {
    email: pick.user.email.trim(),
    name: typeof pick.user.name === "string" ? pick.user.name.trim() : "",
    userId: typeof pick.user.id === "string" ? pick.user.id.trim() : ""
  };
}

async function fetchOrgMemberIdentity(sessionKey, orgId, preferredUserId) {
  if (!sessionKey || !orgId || !orgId.startsWith("org-")) return null;
  try {
    const resp = await fetch(
      `https://api.openai.com/v1/organizations/${encodeURIComponent(orgId)}/users?invite_limit=0&user_limit=50`,
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${sessionKey}`,
          "OpenAI-Organization": orgId,
          "Accept": "application/json"
        }
      }
    );
    if (!resp.ok) return null;
    const body = await resp.json().catch(() => null);
    const list = body && body.members && Array.isArray(body.members.data) ? body.members.data : [];
    return pickPrimaryOrgMember(list, preferredUserId);
  } catch (_) {
    return null;
  }
}

async function discoverAccountAndOrganizations(sessionKey, fallbackOrgId) {
  if (!sessionKey || inflightDiscoveryForToken === sessionKey) {
    return;
  }
  inflightDiscoveryForToken = sessionKey;
  try {
    const headers = {
      "Authorization": `Bearer ${sessionKey}`,
      "Accept": "application/json"
    };

    const orgsResp = await fetch("https://api.openai.com/v1/organizations", {
      method: "GET",
      headers
    }).catch(() => null);

    let orgs = [];
    if (orgsResp && orgsResp.ok) {
      const body = await orgsResp.json().catch(() => null);
      if (body && Array.isArray(body.data)) {
        orgs = parseOrgList(body.data);
      }
    }

    const current = await getSessionState();
    // Guard against race if user switched accounts mid-fetch
    if (current.sessionKey !== sessionKey) {
      return;
    }

    let resolvedOrgId = current.activeOrgId || fallbackOrgId || "";
    if (orgs.length > 0 && (!resolvedOrgId || !orgs.some((o) => o.id === resolvedOrgId))) {
      const def = orgs.find((o) => o.isDefault) || orgs[0];
      resolvedOrgId = def.id;
    }

    let accountEmail = current.accountEmail || "";
    let accountName = current.accountName || "";
    let accountId = current.accountId || "";

    // Primary `sess-...` identity lookup: GET /v1/organizations/{org_id}/users?invite_limit=0&user_limit=50
    if (!accountEmail && resolvedOrgId) {
      const member = await fetchOrgMemberIdentity(sessionKey, resolvedOrgId, accountId);
      if (member) {
        accountEmail = member.email;
        accountName = member.name || accountName;
        accountId = member.userId || accountId;
      }
    }

    // Re-check session hasn't changed while fetching org users
    const latest = await getSessionState();
    if (latest.sessionKey !== sessionKey) {
      return;
    }

    const patch = {};
    if (accountEmail && !latest.accountEmail) {
      patch.accountEmail = accountEmail;
      patch.identityCapturedAt = Date.now();
    }
    if (accountName && !latest.accountName) patch.accountName = accountName;
    if (accountId && !latest.accountId) patch.accountId = accountId;

    if (orgs.length > 0) {
      patch.orgs = orgs;
      patch.activeOrgId = resolvedOrgId;
    }

    if (Object.keys(patch).length > 0) {
      await chrome.storage.session.set(patch);
    }
  } catch (_) {
    // Ignore transient network errors; captured header orgId still works.
  } finally {
    if (inflightDiscoveryForToken === sessionKey) {
      inflightDiscoveryForToken = "";
    }
  }
}

chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    const headers = details.requestHeaders || [];
    let sessionKey = "";
    let jwtProfile = null;
    let orgId = "";
    let projectId = "";

    for (const h of headers) {
      if (!h || !h.name || !h.value) continue;
      const name = h.name.toLowerCase();
      if (name === "authorization") {
        const raw = h.value.trim();
        const sm = raw.match(SESS_RE);
        if (sm) {
          sessionKey = sm[1];
        } else {
          const jm = raw.match(JWT_RE);
          if (jm) {
            // Transient decode in RAM only — JWT itself is immediately discarded, never stored.
            jwtProfile = decodeJwtProfile(jm[1]);
          }
        }
      } else if (name === "openai-organization") {
        const m = h.value.trim().match(ORG_RE);
        if (m) orgId = m[1];
      } else if (name === "openai-project") {
        const m = h.value.trim().match(PROJ_RE);
        if (m) projectId = m[1];
      }
    }

    if (!sessionKey && !jwtProfile) {
      return;
    }

    (async () => {
      const prev = await getSessionState();
      const now = Date.now();

      // 1. Auth0 JWT seen (e.g. `POST /v1/dashboard/onboarding/login` with `{"app":"api"}`):
      //    capture the exact logged-in OpenAI email + display name cleanly without saving the JWT.
      if (jwtProfile && !sessionKey) {
        const patch = { identityCapturedAt: now };
        if (jwtProfile.email) patch.accountEmail = jwtProfile.email;
        if (jwtProfile.name) patch.accountName = jwtProfile.name;
        if (jwtProfile.userId) patch.accountId = jwtProfile.userId;
        await chrome.storage.session.set(patch);
        return;
      }

      // 2. Dashboard Session Key (`sess-...`) seen:
      const tokenChanged = prev.sessionKey !== sessionKey;
      const nextOrgId = orgId || (tokenChanged ? "" : prev.activeOrgId) || "";
      const nextProjId = projectId || (tokenChanged ? "" : prev.activeProjectId) || "";
      let nextOrgs = tokenChanged ? [] : prev.orgs;

      if (nextOrgId && !nextOrgs.some((o) => o.id === nextOrgId)) {
        nextOrgs = [
          ...nextOrgs,
          { id: nextOrgId, title: nextOrgId, name: "", isDefault: nextOrgs.length === 0 }
        ];
      }

      const nextState = {
        sessionKey,
        activeOrgId: nextOrgId,
        activeProjectId: nextProjId,
        capturedAt: now,
        orgs: nextOrgs
      };
      // Preserve an identity freshly decoded from `onboarding/login` during the same page load (< 20s ago).
      // Only clear stale identity when switching accounts later without a fresh JWT decode.
      const hasFreshIdentity = Boolean(prev.accountEmail) && (now - (prev.identityCapturedAt || 0) < 20000);
      if (tokenChanged && !hasFreshIdentity) {
        nextState.accountEmail = "";
        nextState.accountName = "";
        nextState.accountId = "";
        nextState.identityCapturedAt = 0;
      }

      await chrome.storage.session.set(nextState);
      updateBadge(true);

      const needIdentity = !(hasFreshIdentity || (!tokenChanged && prev.accountEmail));
      if (tokenChanged || needIdentity || nextOrgs.length === 0 || nextOrgs.every((o) => o.title === o.id)) {
        await discoverAccountAndOrganizations(sessionKey, nextOrgId);
      }
    })();
  },
  { urls: ["https://api.openai.com/*"] },
  ["requestHeaders"]
);

chrome.runtime.onInstalled.addListener(async () => {
  const st = await getSessionState();
  updateBadge(Boolean(st.sessionKey));
});

chrome.runtime.onStartup.addListener(async () => {
  const st = await getSessionState();
  updateBadge(Boolean(st.sessionKey));
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg.type !== "string") {
    return false;
  }

  if (msg.type === "get_state") {
    (async () => {
      let st = await getSessionState();
      if (st.sessionKey && (!st.accountEmail || st.orgs.length === 0)) {
        await discoverAccountAndOrganizations(st.sessionKey, st.activeOrgId);
        st = await getSessionState();
      }
      sendResponse(st);
    })();
    return true;
  }

  if (msg.type === "select_org") {
    (async () => {
      const nextOrgId = msg.orgId || "";
      await chrome.storage.session.set({ activeOrgId: nextOrgId });
      let st = await getSessionState();
      if (st.sessionKey && nextOrgId && !st.accountEmail) {
        const member = await fetchOrgMemberIdentity(st.sessionKey, nextOrgId, st.accountId);
        if (member) {
          await chrome.storage.session.set({
            accountEmail: member.email,
            accountName: member.name || st.accountName,
            accountId: member.userId || st.accountId,
            identityCapturedAt: Date.now()
          });
          st = await getSessionState();
        }
      }
      sendResponse(st);
    })();
    return true;
  }

  if (msg.type === "clear_state") {
    chrome.storage.session.clear().then(() => {
      updateBadge(false);
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === "probe_balance") {
    (async () => {
      const st = await getSessionState();
      const sessionKey = st.sessionKey;
      const orgId = msg.orgId || st.activeOrgId || "";
      if (!sessionKey) {
        sendResponse({ ok: false, error: "尚未捕获到 sess-… 会话令牌" });
        return;
      }
      const headers = {
        "Authorization": `Bearer ${sessionKey}`,
        "Accept": "application/json"
      };
      if (orgId) {
        headers["OpenAI-Organization"] = orgId;
      }

      try {
        const now = new Date();
        const yyyy = now.getUTCFullYear();
        const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
        const startDate = `${yyyy}-${mm}-01`;
        const tomorrow = new Date(now.getTime() + 86400 * 1000);
        const endDate = `${tomorrow.getUTCFullYear()}-${String(tomorrow.getUTCMonth() + 1).padStart(2, "0")}-${String(tomorrow.getUTCDate()).padStart(2, "0")}`;

        const [grantsResp, usageResp] = await Promise.all([
          fetch("https://api.openai.com/v1/dashboard/billing/credit_grants", { headers }),
          fetch(`https://api.openai.com/v1/dashboard/billing/usage?start_date=${startDate}&end_date=${endDate}`, { headers }).catch(() => null)
        ]);

        if (!grantsResp.ok) {
          const errText = await grantsResp.text();
          sendResponse({
            ok: false,
            status: grantsResp.status,
            error: `HTTP ${grantsResp.status}: ${errText.slice(0, 140)}`
          });
          return;
        }

        const grants = await grantsResp.json();
        let monthSpend = null;
        if (usageResp && usageResp.ok) {
          const usage = await usageResp.json();
          if (usage && typeof usage.total_usage === "number") {
            monthSpend = usage.total_usage / 100.0;
          }
        }

        const nowSec = Date.now() / 1000;
        let nearestExpiresAt = null;
        let expiringAmount = 0;
        if (grants && grants.grants && Array.isArray(grants.grants.data)) {
          for (const g of grants.grants.data) {
            const rem = (Number(g.grant_amount) || 0) - (Number(g.used_amount) || 0);
            const exp = Number(g.expires_at) || 0;
            if (rem > 0.005 && exp > nowSec) {
              if (nearestExpiresAt === null || exp < nearestExpiresAt) {
                nearestExpiresAt = exp;
                expiringAmount = rem;
              } else if (exp === nearestExpiresAt) {
                expiringAmount += rem;
              }
            }
          }
        }

        sendResponse({
          ok: true,
          totalAvailable: Number(grants.total_available) || 0,
          totalGranted: Number(grants.total_granted) || 0,
          totalUsed: Number(grants.total_used) || 0,
          monthSpend,
          nearestExpiresAt,
          expiringAmount
        });
      } catch (err) {
        sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    })();
    return true;
  }

  if (msg.type === "clear_x_state") {
    chrome.storage.session.remove(["xAccountId", "xCsrfToken", "xTwid", "xCapturedAt"]).then(async () => {
      const st = await getSessionState();
      updateBadge(Boolean(st.sessionKey || st.xAccountId));
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === "probe_x_credits") {
    (async () => {
      const st = await getSessionState();
      const ck = await readXConsoleCookies();
      const accountId = msg.accountId || st.xAccountId || "";
      const csrf = ck.ct0 || st.xCsrfToken || "";
      if (!accountId) {
        sendResponse({ ok: false, error: "尚未捕获到 X Console Account ID，请打开或刷新 console.x.com" });
        return;
      }
      if (!ck.hasAuthToken || !csrf) {
        sendResponse({ ok: false, error: "当前浏览器未登录 console.x.com（缺少 auth_token / ct0）" });
        return;
      }
      try {
        const resp = await fetch(`https://console.x.com/api/accounts/${encodeURIComponent(accountId)}/credits`, {
          method: "GET",
          credentials: "include",
          headers: {
            "Accept": "application/json, text/plain, */*",
            "x-csrf-token": csrf
          }
        });
        if (!resp.ok) {
          const errText = await resp.text().catch(() => "");
          sendResponse({
            ok: false,
            status: resp.status,
            error: `HTTP ${resp.status}: ${errText.slice(0, 140)}`,
            hasAuthToken: ck.hasAuthToken,
            hasCt0: ck.hasCt0,
            hasCfClearance: ck.hasCfClearance,
            twid: ck.twid || st.xTwid
          });
          return;
        }
        const data = await resp.json();
        const freeBal = Math.max(0, Number(data?.freeCredits?.balance) || 0);
        const paidBal = Math.max(0, Number(data?.credits?.balance) || 0);
        const totalBal = freeBal + paidBal;

        const nowMs = Date.now();
        let nearestExpiresAtMs = null;
        let expiringBalance = 0;
        const pools = Array.isArray(data?.freeCredits?.pools) ? data.freeCredits.pools : [];
        for (const p of pools) {
          const b = Number(p?.balance) || 0;
          const exp = Number(p?.expiresAtMs) || 0;
          if (b > 0.0001 && exp > nowMs) {
            if (nearestExpiresAtMs === null || exp < nearestExpiresAtMs) {
              nearestExpiresAtMs = exp;
              expiringBalance = b;
            } else if (exp === nearestExpiresAtMs) {
              expiringBalance += b;
            }
          }
        }
        if (nearestExpiresAtMs === null && freeBal > 0.0001) {
          const topExp = Number(data?.freeCredits?.expiresAtMs) || 0;
          if (topExp > nowMs) {
            nearestExpiresAtMs = topExp;
            expiringBalance = freeBal;
          }
        }
        if (ck.twid && ck.twid !== st.xTwid) {
          await chrome.storage.session.set({ xTwid: ck.twid });
        }
        sendResponse({
          ok: true,
          accountId,
          twid: ck.twid || st.xTwid,
          freeBalance: freeBal,
          paidBalance: paidBal,
          totalBalance: totalBal,
          nearestExpiresAtMs,
          expiringBalance,
          autoRechargeThreshold: Number(data?.settings?.autoRechargeThreshold) || 0,
          billingCycleSpendCap: Number(data?.settings?.billingCycleSpendCap) || 0,
          hasAuthToken: ck.hasAuthToken,
          hasCt0: ck.hasCt0,
          hasCfClearance: ck.hasCfClearance
        });
      } catch (err) {
        sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    })();
    return true;
  }

  if (msg.type === "export_x_bundle") {
    (async () => {
      const st = await getSessionState();
      const ck = await readXConsoleCookies();
      const accountId = st.xAccountId || "";
      const csrf = ck.ct0 || st.xCsrfToken || "";
      if (!accountId || !ck.cookieHeader || !csrf) {
        sendResponse({ ok: false, error: "缺少完整的 X Console 会话，请先刷新 console.x.com" });
        return;
      }
      const sq = (s) => String(s).replace(/'/g, "'\\''");
      const ua = navigator.userAgent || "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
      const curlCmd = [
        `curl --url 'https://console.x.com/api/accounts/${accountId}/credits'`,
        `  -b '${sq(ck.cookieHeader)}'`,
        `  -H 'x-csrf-token: ${sq(csrf)}'`,
        `  -H 'user-agent: ${sq(ua)}'`
      ].join(" \\\n");
      sendResponse({
        ok: true,
        accountId,
        twid: ck.twid || st.xTwid || "",
        bundle: curlCmd
      });
    })();
    return true;
  }

  return false;
});

// Capture X Developer Console (`console.x.com/api/accounts/<id>/...`) account ID & CSRF token passively
chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    const m = (details.url || "").match(X_ACCOUNT_RE);
    if (!m) return;
    const xAccountId = m[1];
    let xCsrfToken = "";
    for (const h of details.requestHeaders || []) {
      if (h && h.name && h.name.toLowerCase() === "x-csrf-token" && h.value) {
        xCsrfToken = h.value.trim();
      }
    }
    (async () => {
      const ck = await readXConsoleCookies();
      const patch = {
        xAccountId,
        xCapturedAt: Date.now()
      };
      if (xCsrfToken || ck.ct0) patch.xCsrfToken = xCsrfToken || ck.ct0;
      if (ck.twid) patch.xTwid = ck.twid;
      await chrome.storage.session.set(patch);
      updateBadge(true);
    })();
  },
  { urls: ["https://console.x.com/api/accounts/*"] },
  ["requestHeaders"]
);
