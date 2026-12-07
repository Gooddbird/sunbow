import { mkdtemp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { verifyListener } from './cdp.mjs';
import { getPlatformAdapter } from './platform/index.mjs';

export async function createHost(preview) {
  const platform = getPlatformAdapter();
  platform.verifyHostApp();
  if (!preview && platform.existingHosts().length) {
    throw new Error(`Codex 还在运行。请保存工作，用 ${platform.quitHint} 退出，再打开 ${platform.startHint}。`);
  }

  const scratch = preview ? await mkdtemp(join(tmpdir(), 'arclight-codex-preview.')) : null;
  const profile = scratch ? join(scratch, 'profile') : platform.defaultProfileDir();
  const executionHome = scratch ? join(scratch, 'codex') : null;
  if (scratch) {
    await Promise.all([mkdir(profile), mkdir(executionHome)]);
  }
  const profileArgument = `--user-data-dir=${profile}`;
  const portFile = join(profile, 'DevToolsActivePort');
  const previousPids = new Set(platform.existingHosts().map(row => row.pid));
  const findHost = () => platform.existingHosts().find(row =>
    !previousPids.has(row.pid) && row.command.includes(profileArgument) &&
    row.command.includes('--remote-debugging-port=0'));
  let launchedAt = Date.now();
  let endpoint;

  return {
    async launch(signal) {
      signal.throwIfAborted();
      if (!preview && platform.existingHosts().length) throw new Error('请先完全退出正在运行的 Codex。');
      launchedAt = Date.now();
      platform.launchHost({ preview, profile, executionHome, profileArgument });

      for (let attempt = 0; attempt < 60; attempt += 1) {
        signal.throwIfAborted();
        const host = findHost();
        if (host) {
          const metadata = await stat(portFile).catch(() => null);
          if (metadata?.isFile() && metadata.mtimeMs >= launchedAt - 100) {
            const rawPort = (await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0];
            const port = Number(rawPort);
            if (/^\d+$/.test(rawPort) && port > 0 && port < 65536 && verifyListener(port, host.pid)) {
              endpoint = { port, pid: host.pid };
              return endpoint;
            }
          }
        }
        await delay(350, undefined, { signal });
      }
      throw new Error('Codex 启动后没有出现可验证的主窗口调试端口。');
    },

    isRunning() {
      return Boolean(endpoint && findHost()?.pid === endpoint.pid);
    },

    async cleanup() {
      if (!scratch) return;
      const host = findHost();
      if (host) {
        platform.terminatePid(host.pid);
        for (let attempt = 0; attempt < 16 && findHost()?.pid === host.pid; attempt += 1) {
          await delay(150);
        }
      }
      if (findHost() || platform.hasProfileProcess(profileArgument)) {
        throw new Error('预览窗口仍在退出，已保留临时配置目录。');
      }
      await rm(scratch, { recursive: true, force: true });
    },
  };
}

export async function attachExistingHost(signal) {
  const platform = getPlatformAdapter();
  platform.verifyHostApp();
  const profile = platform.defaultProfileDir();
  const profileArgument = `--user-data-dir=${profile}`;
  const portFile = join(profile, 'DevToolsActivePort');
  const findHost = () => platform.existingHosts().find(row =>
    row.command.includes(profileArgument) &&
    row.command.includes('--remote-debugging-port=0'));

  let endpoint;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    signal?.throwIfAborted?.();
    const host = findHost();
    if (!host) break;
    const rawPort = await readFile(portFile, 'utf8').then(text => text.split(/\r?\n/, 1)[0]).catch(() => '');
    const port = Number(rawPort);
    if (/^\d+$/.test(rawPort) && port > 0 && port < 65536 && verifyListener(port, host.pid)) {
      endpoint = { port, pid: host.pid };
      break;
    }
    await delay(250, undefined, { signal });
  }
  if (!endpoint) return null;

  return {
    endpoint,
    host: {
      isRunning() {
        return Boolean(findHost()?.pid === endpoint.pid);
      },
      async cleanup() {},
    },
  };
}
