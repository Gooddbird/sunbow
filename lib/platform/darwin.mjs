import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const APP = '/Applications/ChatGPT.app';
const EXECUTABLE = APP + '/Contents/MacOS/ChatGPT';

function listProcesses() {
  return execFileSync('/bin/ps', ['-axo', 'pid=,command='], {
    encoding: 'utf8',
    timeout: 2000,
  }).trim().split('\n').map(row => {
    const match = row.trim().match(/^(\d+)\s+(.+)$/);
    return { pid: Number(match?.[1]), command: match?.[2] ?? '' };
  });
}

export const darwinPlatform = {
  id: 'darwin',
  quitHint: '⌘Q',
  startHint: '「启动 Arclight.command」或 Arclight for Codex.app',

  verifyHostApp() {
    execFileSync('/usr/bin/codesign', [
      '--verify',
      '--strict',
      '-R=anchor apple generic and identifier "com.openai.codex" and certificate leaf[subject.OU] = "2DC432GLL2"',
      APP,
    ], {
      timeout: 8000,
      stdio: 'ignore',
    });
  },

  defaultProfileDir() {
    return join(homedir(), 'Library', 'Application Support', 'Codex');
  },

  existingHosts() {
    return listProcesses().filter(
      row => row.command === EXECUTABLE || row.command.startsWith(EXECUTABLE + ' ')
    );
  },

  hasProfileProcess(profileArgument) {
    return listProcesses().some(row => row.command.includes(profileArgument));
  },

  launchHost({ preview, profile, executionHome, profileArgument }) {
    const args = ['-n'];
    if (preview) {
      args.push('--env', `CODEX_ELECTRON_USER_DATA_PATH=${profile}`, '--env', `CODEX_HOME=${executionHome}`);
    }
    args.push(APP, '--args', profileArgument, '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0');
    execFileSync('/usr/bin/open', args, { timeout: 8000, stdio: 'ignore' });
  },

  terminatePid(pid) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  },

  verifyListener(port, appPid) {
    let listing;
    try {
      listing = execFileSync('/usr/sbin/lsof', [
        '-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-Fpn',
      ], { encoding: 'utf8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return false;
    }

    const parents = new Map(execFileSync('/bin/ps', ['-axo', 'pid=,ppid='], {
      encoding: 'utf8',
      timeout: 2000,
    }).trim().split('\n').map(row => row.trim().split(/\s+/).map(Number)));
    const pids = [...listing.matchAll(/^p(\d+)$/gm)].map(match => Number(match[1]));
    const addresses = [...listing.matchAll(/^n(.+)$/gm)].map(match => match[1]);
    const owned = pid => {
      for (let depth = 0; pid > 1 && depth < 20; depth += 1, pid = parents.get(pid)) {
        if (pid === appPid) return true;
      }
      return false;
    };
    if (!pids.length || !addresses.length) return false;

    if (pids.some(pid => !owned(pid))) {
      throw new Error('检测到其他进程正在使用该调试端口。');
    }
    if (addresses.some(address => address !== `127.0.0.1:${port}` && address !== `[::1]:${port}`)) {
      throw new Error('调试端口未限制在本机回环地址。请退出本次调试启动的 Codex。');
    }
    return true;
  },
};
