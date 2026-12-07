import { darwinPlatform } from './darwin.mjs';

export function getPlatformAdapter() {
  if (process.platform === 'darwin') return darwinPlatform;
  throw new Error(`当前版本暂未适配 ${process.platform} 平台（可在 lib/platform/ 中扩展适配器）。`);
}
