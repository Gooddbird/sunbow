import { open, readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { listNativePages, PageSession, verifyListener } from './cdp.mjs';
import { mountArclightEffects } from '../renderer/effects.mjs';
import { mountArclightRuntime } from '../renderer/runtime.mjs';

let cachedQuota = null;
let lastQuotaRead = 0;
let lastThreadKey = null;
const threadFileCache = new Map();

async function readTailLines(filePath, maxBytes = 131072) {
  const fh = await open(filePath, 'r').catch(() => null);
  if (!fh) return [];
  try {
    const info = await fh.stat();
    const size = Math.min(info.size, maxBytes);
    const buf = Buffer.alloc(size);
    await fh.read(buf, 0, size, Math.max(0, info.size - size));
    return buf.toString('utf8').split('\n').reverse();
  } finally {
    await fh.close();
  }
}

function codexHomeDir() {
  return process.env.CODEX_HOME || join(homedir(), '.codex');
}

async function findThreadFile(threadId) {
  if (!threadId) return null;
  if (threadFileCache.has(threadId)) return threadFileCache.get(threadId);
  const suffix = `-${threadId}.jsonl`;
  const codexHome = codexHomeDir();
  const roots = [join(codexHome, 'sessions'), join(codexHome, 'archived_sessions')];
  for (const rootDir of roots) {
    const entries = await readdir(rootDir).catch(() => []);
    for (const name of entries) {
      if (name.endsWith(suffix)) {
        const hit = join(rootDir, name);
        threadFileCache.set(threadId, hit);
        return hit;
      }
    }
    const years = entries.filter(n => /^\d{4}$/.test(n)).sort().reverse();
    for (const y of years) {
      const months = (await readdir(join(rootDir, y)).catch(() => [])).filter(n => /^\d{2}$/.test(n)).sort().reverse();
      for (const m of months) {
        const days = (await readdir(join(rootDir, y, m)).catch(() => [])).filter(n => /^\d{2}$/.test(n)).sort().reverse();
        for (const d of days) {
          const dir = join(rootDir, y, m, d);
          const files = await readdir(dir).catch(() => []);
          const match = files.find(f => f.endsWith(suffix));
          if (match) {
            const hit = join(dir, match);
            threadFileCache.set(threadId, hit);
            return hit;
          }
        }
      }
    }
  }
  return null;
}

async function readThreadContext(threadId) {
  const filePath = await findThreadFile(threadId);
  if (!filePath) return null;
  const lines = await readTailLines(filePath, 262144);
  for (const line of lines) {
    if (!line.includes('"token_count"')) continue;
    try {
      const obj = JSON.parse(line);
      const tc = obj?.payload?.info || obj?.info;
      if (tc?.last_token_usage) {
        return { last: tc.last_token_usage, window: tc.model_context_window || null };
      }
    } catch {}
  }
  return null;
}

async function readLatestQuota(threadId) {
  const now = Date.now();
  const threadChanged = threadId !== lastThreadKey;
  if (!threadChanged && now - lastQuotaRead < 4000) return cachedQuota;
  lastQuotaRead = now;
  lastThreadKey = threadId;
  let foundQuota = cachedQuota ? { plan: cachedQuota.plan, primary: cachedQuota.primary, secondary: cachedQuota.secondary } : null;
  try {
    const sessionsRoot = join(codexHomeDir(), 'sessions');
    const years = (await readdir(sessionsRoot).catch(() => [])).filter(n => /^\d{4}$/.test(n)).sort().reverse();
    const candidates = [];
    for (const y of years.slice(0, 2)) {
      const months = (await readdir(join(sessionsRoot, y)).catch(() => [])).filter(n => /^\d{2}$/.test(n)).sort().reverse();
      for (const m of months.slice(0, 3)) {
        const days = (await readdir(join(sessionsRoot, y, m)).catch(() => [])).filter(n => /^\d{2}$/.test(n)).sort().reverse();
        for (const d of days.slice(0, 10)) {
          const dir = join(sessionsRoot, y, m, d);
          const files = (await readdir(dir).catch(() => [])).filter(n => n.endsWith('.jsonl'));
          for (const f of files) {
            const p = join(dir, f);
            const info = await stat(p).catch(() => null);
            if (info) candidates.push({ p, mtime: info.mtimeMs });
          }
          if (candidates.length >= 30) break;
        }
        if (candidates.length >= 30) break;
      }
      if (candidates.length >= 30) break;
    }
    candidates.sort((a, b) => b.mtime - a.mtime);
    for (const item of candidates.slice(0, 20)) {
      const lines = await readTailLines(item.p, 131072);
      for (const line of lines) {
        if (!line.includes('"rate_limits"')) continue;
        try {
          const obj = JSON.parse(line);
          const rl = obj?.payload?.rate_limits || obj?.rate_limits;
          if (rl && (rl.primary || rl.secondary)) {
            foundQuota = {
              plan: rl.plan_type || null,
              primary: rl.primary || null,
              secondary: rl.secondary || null,
            };
            break;
          }
        } catch {}
      }
      if (foundQuota?.primary || foundQuota?.secondary) break;
    }
  } catch {}
  const foundCtx = threadId ? await readThreadContext(threadId).catch(() => null) : null;
  cachedQuota = {
    ...(foundQuota || {}),
    context: foundCtx,
  };
  return cachedQuota;
}

const VERSION = '0.1.0';
const IDENTIFIER = '__arclightCodexRuntimeV1';
const nativeOrigin = "window.top === window.self && location.protocol === 'app:' && location.hostname === '-'";

function qualifyRenderer() {
  if (window.top !== window.self || location.protocol !== 'app:' || location.hostname !== '-') return false;
  if (location.pathname !== '/' && location.pathname !== '/index.html') return false;
  if (!document.querySelector('#root') || !document.head || !document.body) return false;
  return {
    workbench: Boolean(document.querySelector('[data-app-shell-workspace], [data-sidebar-navigation-root], [data-codex-composer-root]')),
    visible: document.visibilityState === 'visible',
  };
}

const QUALIFY = `(${qualifyRenderer})()`;
const renewScript = quota => `(${nativeOrigin}) ? globalThis.${IDENTIFIER}?.renew?.(${JSON.stringify(quota)}) ?? null : null`;
const DISPOSE = `(${nativeOrigin}) ? globalThis.${IDENTIFIER}?.dispose?.() ?? true : true`;
const INJECT = `(() => {
  if (!(${qualifyRenderer})()) return null;
  globalThis.${IDENTIFIER}?.dispose?.();
  const runtime = (${mountArclightRuntime})((${mountArclightEffects}), ${JSON.stringify(VERSION)});
  if (!runtime) return null;
  let lease;
  const instance = {
    renew(quota) {
      clearTimeout(lease);
      lease = setTimeout(() => instance.dispose(), 12000);
      if (quota !== undefined) runtime.setQuota?.(quota);
      return runtime.health();
    },
    dispose() {
      clearTimeout(lease);
      try { runtime.dispose(); }
      finally {
        if (globalThis.${IDENTIFIER} === instance) delete globalThis.${IDENTIFIER};
      }
      return true;
    },
  };
  globalThis.${IDENTIFIER} = instance;
  return instance.renew();
})()`;

export async function watchHost({ host, port, pid, preview, signal, onMount, onWaiting, onRendererError }) {
  const sessions = new Map();
  let lastWarning = 0;
  let awaitingWindow = false;
  let pending = 0;
  let activeThreadId = null;
  try {
    while (!signal.aborted && host.isRunning()) {
      if (!verifyListener(port, pid)) break;
      let pages;
      try {
        pages = await listNativePages(port);
      } catch (error) {
        if (Date.now() - lastWarning > 5000) {
          onRendererError(error.message);
          lastWarning = Date.now();
        }
        await delay(1200, undefined, { signal }).catch(() => {});
        continue;
      }
      const current = new Set(pages.map(page => page.id));
      for (const [id, session] of sessions) {
        if (!current.has(id) || !session.connected) {
          session.close();
          sessions.delete(id);
        }
      }

      let active = false;
      for (const page of pages) {
        if (signal.aborted) break;
        let session = sessions.get(page.id);
        try {
          if (!session) {
            session = await PageSession.connect(page.webSocketDebuggerUrl);
            sessions.set(page.id, session);
          }
          const state = await session.evaluate(QUALIFY);
          if (!state || (!state.workbench && !(preview && state.visible && pages.length === 1))) continue;

          const quota = await readLatestQuota(activeThreadId);
          let health = await session.evaluate(renewScript(quota));
          if (!health) {
            health = await session.evaluate(INJECT);
            if (health?.mounted) {
              activeThreadId = health.threadId || null;
              const freshQuota = await readLatestQuota(activeThreadId);
              await session.evaluate(renewScript(freshQuota)).catch(() => {});
              onMount(health);
            }
          } else if ((health.threadId || null) !== activeThreadId) {
            activeThreadId = health.threadId || null;
            const freshQuota = await readLatestQuota(activeThreadId);
            await session.evaluate(renewScript(freshQuota)).catch(() => {});
          }
          if (health?.mounted) active = true;
        } catch (error) {
          if (Date.now() - lastWarning > 5000) {
            onRendererError(error.message);
            lastWarning = Date.now();
          }
        }
      }
      if (!active && !awaitingWindow) onWaiting();
      awaitingWindow = !active;
      await delay(1100, undefined, { signal }).catch(() => {});
    }
  } finally {
    await Promise.all([...sessions.values()].map(async session => {
      try {
        if (session.connected && !await session.evaluate(DISPOSE)) pending += 1;
      } catch {
        pending += 1;
      } finally {
        session.close();
      }
    }));
  }
  return pending;
}
