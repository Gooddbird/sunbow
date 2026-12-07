#!/usr/bin/env node
import { setTimeout as delay } from 'node:timers/promises';
import { attachExistingHost, createHost } from './lib/host.mjs';
import { getPlatformAdapter } from './lib/platform/index.mjs';
import { watchHost } from './lib/watcher.mjs';

const command = process.argv[2];
const args = process.argv.slice(3);
const seconds = args.length === 1 ? Number(args[0].match(/^--seconds=(\d+)$/)?.[1]) : 35;
const preview = command === 'preview';
const daemon = command === 'daemon';
const usage = '用法  node arclight.mjs start | daemon | preview [--seconds=35]';

if (command === '--help' || command === undefined) {
  console.log(usage);
} else if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error('Arclight 需要 Node.js 22 或更新版本。');
  process.exitCode = 1;
} else if ((!preview && !daemon && (command !== 'start' || args.length)) ||
    (daemon && args.length) ||
    (preview && (args.length > 1 || !Number.isInteger(seconds) || seconds < 3 || seconds > 120))) {
  console.error(usage);
  process.exitCode = 1;
} else if (daemon) {
  const lifetime = new AbortController();
  const stop = () => lifetime.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  process.once('SIGHUP', stop);
  const platform = getPlatformAdapter();
  let failures = 0;

  console.log('Sunbow 后台守护已启动，等待 Codex 启动。');
  while (!lifetime.signal.aborted) {
    try {
      const hosts = platform.existingHosts();
      if (!hosts.length) {
        failures = 0;
        await delay(1200, undefined, { signal: lifetime.signal });
        continue;
      }

      const debugHost = hosts.find(row => row.command.includes('--remote-debugging-port=0'));
      if (debugHost) {
        const attached = await attachExistingHost(lifetime.signal);
        if (attached) {
          failures = 0;
          await watchHost({
            host: attached.host,
            ...attached.endpoint,
            preview: false,
            signal: lifetime.signal,
            onMount(health) {
              console.log(`Sunbow 已挂载 · ${health.palette ?? '主题'}`);
            },
            onWaiting() {},
            onRendererError(message) {
              console.warn(message);
            },
          });
          continue;
        }
        await delay(800, undefined, { signal: lifetime.signal });
        continue;
      }

      await delay(600, undefined, { signal: lifetime.signal });
      const currentHosts = platform.existingHosts();
      if (!currentHosts.length || currentHosts.some(row => row.command.includes('--remote-debugging-port=0'))) {
        continue;
      }

      console.log('检测到原生 Codex 启动，正在接管并开启本地调试端口…');
      for (const row of currentHosts) platform.terminatePid(row.pid);
      for (let i = 0; i < 24 && platform.existingHosts().length; i += 1) {
        await delay(250, undefined, { signal: lifetime.signal });
      }
      if (platform.existingHosts().length) {
        throw new Error('原生 Codex 进程未能及时退出。');
      }

      const host = await createHost(false);
      const endpoint = await host.launch(lifetime.signal);
      failures = 0;
      await watchHost({
        host,
        ...endpoint,
        preview: false,
        signal: lifetime.signal,
        onMount(health) {
          console.log(`Sunbow 已挂载 · ${health.palette ?? '主题'}`);
        },
        onWaiting() {},
        onRendererError(message) {
          console.warn(message);
        },
      });
    } catch (error) {
      if (error.name === 'AbortError') break;
      failures += 1;
      console.warn(`守护轮询异常: ${error.message}`);
      await delay(failures >= 3 ? 12000 : 4000, undefined, { signal: lifetime.signal }).catch(() => {});
    }
  }
  console.log('Sunbow 后台守护已停止并撤回效果。');
} else {
  let host;
  let timer;
  let mounted = false;
  const lifetime = new AbortController();
  const stop = () => lifetime.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  process.once('SIGHUP', stop);

  try {
    host = await createHost(preview);
    const endpoint = await host.launch(lifetime.signal);
    console.log(preview
      ? '已启动独立预览窗口。'
      : 'Codex 已启动。右上角的「Sunbow」可打开效果设置。按 Ctrl+C 撤回效果。');
    let pending = 0;
    try {
      pending = await watchHost({
        host, ...endpoint, preview, signal: lifetime.signal,
        onMount(health) {
          console.log(`Arclight 已挂载 · ${health.palette ?? '主题'}`);
          if (!mounted && preview) {
            clearTimeout(timer);
            timer = setTimeout(stop, seconds * 1000);
          }
          mounted = true;
        },
        onWaiting() {
          console.log('等待 Codex 主窗口加载。');
          if (preview && !mounted && !timer) timer = setTimeout(stop, 18000);
        },
        onRendererError(message) {
          console.warn(message);
        },
      });
    } finally {
      clearTimeout(timer);
    }
    if (!mounted && !lifetime.signal.aborted) throw new Error('退出前未找到可挂载的主窗口。');
    if (!mounted && preview) throw new Error('预览结束前没有成功挂载 Arclight。');
    if (pending) console.log('连接中断。页面恢复活动后，Arclight 的会话计时器会撤回效果。');
    else console.log('Arclight 已撤回。');
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error(error.message);
      process.exitCode = 1;
    }
  } finally {
    clearTimeout(timer);
    await host?.cleanup().catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
  }
}
