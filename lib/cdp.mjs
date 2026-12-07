import { getPlatformAdapter } from './platform/index.mjs';

function isLoopback(host) {
  return host === '127.0.0.1' || host === '[::1]';
}

export function verifyListener(port, appPid) {
  return getPlatformAdapter().verifyListener(port, appPid);
}

export async function listNativePages(port) {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`, {
    redirect: 'error', signal: AbortSignal.timeout(2000),
  });
  if (!response.ok) throw new Error(`CDP 页面列表返回 HTTP ${response.status}。`);
  const pages = await response.json();
  if (!Array.isArray(pages)) throw new Error('CDP 页面列表格式无效。');
  return pages.filter(page => {
    if (page.type !== 'page' || typeof page.id !== 'string') return false;
    try {
      const location = new URL(page.url);
      const endpoint = new URL(page.webSocketDebuggerUrl);
      const initialRoute = location.searchParams.get('initialRoute') ?? '';
      const alternateWindow = /^\/(?:avatar-overlay|spotlight|quick-chat|browser-sidebar|space)(?:\/|[?#]|$)/;
      return location.protocol === 'app:' && location.hostname === '-' &&
        (location.pathname === '/' || location.pathname === '/index.html') &&
        !alternateWindow.test(initialRoute) && !alternateWindow.test(location.hash.slice(1)) &&
        endpoint.protocol === 'ws:' && isLoopback(endpoint.hostname) &&
        Number(endpoint.port) === port && endpoint.pathname === `/devtools/page/${page.id}`;
    } catch {
      return false;
    }
  });
}

export class PageSession {
  #socket;
  #pending = new Map();
  #sequence = 0;

  static async connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
      const fail = () => {
        clearTimeout(timeout);
        socket.close();
        reject(new Error('CDP 页面连接失败。'));
      };
      const timeout = setTimeout(fail, 2500);
      socket.addEventListener('error', fail, { once: true });
      socket.addEventListener('open', () => {
        clearTimeout(timeout);
        socket.removeEventListener('error', fail);
        resolve();
      }, { once: true });
    });
    return new PageSession(socket);
  }

  constructor(socket) {
    this.#socket = socket;
    socket.addEventListener('message', event => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      const command = this.#pending.get(data.id);
      if (!command) return;
      this.#pending.delete(data.id);
      clearTimeout(command.timer);
      if (data.error) command.reject(new Error(`CDP 方法 ${command.method} 失败。`));
      else command.resolve(data.result);
    });
    socket.addEventListener('close', () => {
      for (const command of this.#pending.values()) {
        clearTimeout(command.timer);
        command.reject(new Error('CDP 页面连接已关闭。'));
      }
      this.#pending.clear();
    });
  }

  get connected() {
    return this.#socket.readyState === WebSocket.OPEN;
  }

  send(method, params = {}) {
    if (!this.connected) return Promise.reject(new Error('CDP 页面连接不可用。'));
    const id = ++this.#sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error(`CDP 方法 ${method} 超时。`));
      }, 2500);
      this.#pending.set(id, { method, resolve, reject, timer });
      try {
        this.#socket.send(JSON.stringify({ id, method, params }));
      } catch (error) {
        this.#pending.delete(id);
        clearTimeout(timer);
        reject(error);
      }
    });
  }

  async evaluate(expression) {
    const reply = await this.send('Runtime.evaluate', { expression, returnByValue: true });
    if (reply.exceptionDetails) throw new Error('Arclight 在桌面渲染页运行时出现错误。');
    return reply.result.value;
  }

  close() {
    this.#socket.close();
  }
}
