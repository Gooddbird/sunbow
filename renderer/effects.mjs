export function mountArclightEffects({ settings, root }) {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const composerSelector = '[data-codex-composer-root]';
  const stopPattern = /stop|停止|中止|中断/i;
  const sendPattern = /send|submit|发送|提交/i;
  const contextAttribute = 'data-arclight-codex-context';
  const fractionProperty = '--arclight-codex-context-level';
  const trackedContexts = new Set();
  const observedComposers = new Set();
  const lifecycle = new win.AbortController();
  const positionKey = 'arclight-codex:pet-stack-v3';
  const composer = ':is([data-codex-composer], [data-codex-composer-root])';
  const surface = ':is([data-composer-floating-surface], [data-composer-surface-variant])';
  const onSurface = selector => `:is(${selector}${surface}, ${selector} ${surface})`;
  const baseSurface = onSurface(composer);
  const focusSurface = onSurface(composerSelector + ':focus-within');
  const workingSurface = onSurface(composerSelector + '[data-arclight-codex-running]');
  const sentSurface = onSurface(composerSelector + '[data-arclight-codex-sent]');
  let scheduled = null;
  let sentTimer = null;
  let pet;
  let running = false;
  let composerBox = null;
  let observing = false;
  let disposed = false;

  const railHost = doc.createElement('button');
  railHost.type = 'button';
  railHost.id = 'arclight-codex-energy-rail';
  railHost.title = '点击查看上下文各部分详细占比';
  railHost.innerHTML = '<span class="rail-vial" aria-hidden="true"><span class="rail-vial-fill"></span></span><span class="rail-track"><span class="rail-fill"></span></span><span class="rail-label">--%</span>';
  doc.body.append(railHost);
  const railVialFill = railHost.querySelector('.rail-vial-fill');
  const railLabel = railHost.querySelector('.rail-label');
  const railFill = railHost.querySelector('.rail-fill');

  const ctxPopover = doc.createElement('div');
  ctxPopover.id = 'arclight-codex-ctx-popover';
  ctxPopover.hidden = true;
  ctxPopover.innerHTML = `
    <div class="pop-head"><span>上下文构成</span><span class="pop-total">--%</span></div>
    <div class="pop-bar"></div>
    <div class="pop-list"></div>
  `;
  doc.body.append(ctxPopover);
  const popTotal = ctxPopover.querySelector('.pop-total');
  const popBar = ctxPopover.querySelector('.pop-bar');
  const popList = ctxPopover.querySelector('.pop-list');
  let latestContextData = null;
  let latestDisplayPercent = null;

  function formatTokens(n) {
    if (!Number.isFinite(n)) return '0';
    if (n >= 1000000) return (n / 1000000).toFixed(2) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return String(n);
  }

  function renderCtxPopover() {
    const pct = latestDisplayPercent !== null ? Math.round(latestDisplayPercent) + '%' : '--%';
    const last = latestContextData?.last;
    const winSize = Number(latestContextData?.window || 0);
    if (!last) {
      popTotal.textContent = pct;
      popBar.innerHTML = '';
      popList.innerHTML = '<div class="pop-empty">当前会话暂无详细 Token 拆解</div>';
      return;
    }
    const cached = Math.max(0, Number(last.cached_input_tokens || 0));
    const freshIn = Math.max(0, Number(last.input_tokens || 0) - cached);
    const reason = Math.max(0, Number(last.reasoning_output_tokens || 0));
    const replyOut = Math.max(0, Number(last.output_tokens || 0) - reason);
    const total = Math.max(1, Number(last.total_tokens || (cached + freshIn + replyOut + reason)));
    const denom = winSize > 0 ? winSize : total;
    popTotal.textContent = winSize > 0
      ? `${pct} · ${formatTokens(total)} / ${formatTokens(winSize)}`
      : `${pct} · ${formatTokens(total)}`;
    const parts = [
      { label: '缓存输入', val: cached, color: '#00F0FF' },
      { label: '新增输入', val: freshIn, color: '#BAA4FC' },
      { label: '回复输出', val: replyOut, color: '#FF2E93' },
      { label: '思考推理', val: reason, color: '#F59E0B' },
    ];
    popBar.innerHTML = parts
      .filter(p => p.val > 0)
      .map(p => `<span class="pop-seg" style="width:${Math.max(1.5, (p.val / total) * 100).toFixed(2)}%;background:${p.color};"></span>`)
      .join('');
    popList.innerHTML = parts.filter(p => p.val > 0).map(p => {
      const pctNum = (p.val / total) * 100;
      const share = pctNum < 0.1 ? '<0.1%' : pctNum.toFixed(1) + '%';
      return `<div class="pop-row"><span class="pop-dot" style="background:${p.color};"></span><span class="pop-name">${p.label}</span><span class="pop-num">${formatTokens(p.val)} (${share})</span></div>`;
    }).join('') || '<div class="pop-empty">当前会话暂无详细 Token 拆解</div>';
  }

  function positionPopover() {
    if (ctxPopover.hidden || railHost.hidden) return;
    const r = railHost.getBoundingClientRect();
    const pw = 248;
    const left = Math.max(12, Math.min(r.left, win.innerWidth - pw - 12));
    ctxPopover.style.left = Math.round(left) + 'px';
    ctxPopover.style.top = Math.round(Math.max(12, r.top - ctxPopover.offsetHeight - 8)) + 'px';
  }

  railHost.addEventListener('click', event => {
    event.stopPropagation();
    quotaPopover.hidden = true;
    ctxPopover.hidden = !ctxPopover.hidden;
    if (!ctxPopover.hidden) {
      renderCtxPopover();
      positionPopover();
    }
  }, { signal: lifecycle.signal });

  doc.addEventListener('pointerdown', event => {
    if (!ctxPopover.hidden && !ctxPopover.contains(event.target) && !railHost.contains(event.target)) {
      ctxPopover.hidden = true;
    }
    if (!quotaPopover.hidden && !quotaPopover.contains(event.target) && !hudHost.contains(event.target)) {
      quotaPopover.hidden = true;
    }
  }, { signal: lifecycle.signal, capture: true });

  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      ctxPopover.hidden = true;
      quotaPopover.hidden = true;
    }
  }, { signal: lifecycle.signal });

  const hudHost = doc.createElement('button');
  hudHost.type = 'button';
  hudHost.id = 'arclight-codex-holo-hud';
  hudHost.title = '点击查看用量额度详情';
  hudHost.innerHTML = '<span class="q-dot" aria-hidden="true"></span><span class="q-label">--</span><span class="q-track"><span class="q-fill"></span></span>';
  doc.body.append(hudHost);
  const qLabel = hudHost.querySelector('.q-label');
  const qFill = hudHost.querySelector('.q-fill');

  const quotaPopover = doc.createElement('div');
  quotaPopover.id = 'arclight-codex-quota-popover';
  quotaPopover.hidden = true;
  const segs = '<span class="seg"></span>'.repeat(10);
  quotaPopover.innerHTML = `
    <div class="hud-head"><span class="hud-dot"></span><span>剩余额度</span><span class="hud-state">IDLE</span></div>
    <div class="hud-slot" data-slot="0">
      <div class="hud-row hud-dim"><span class="hud-name">5H · 剩余</span><span class="hud-val">读取中</span></div>
      <div class="hud-segs">${segs}</div>
    </div>
    <div class="hud-slot" data-slot="1" style="margin-top:6px;">
      <div class="hud-row hud-dim"><span class="hud-name">WEEK · 剩余</span><span class="hud-val">读取中</span></div>
      <div class="hud-segs">${segs}</div>
    </div>
  `;
  doc.body.append(quotaPopover);
  const hudState = quotaPopover.querySelector('.hud-state');
  const hudSlots = [...quotaPopover.querySelectorAll('.hud-slot')].map(el => ({
    el,
    row: el.querySelector('.hud-row'),
    name: el.querySelector('.hud-name'),
    val: el.querySelector('.hud-val'),
    segs: [...el.querySelectorAll('.seg')],
  }));

  function positionQuotaPopover() {
    if (quotaPopover.hidden || hudHost.hidden) return;
    const r = hudHost.getBoundingClientRect();
    const pw = 212;
    const left = Math.max(12, Math.min(r.right - pw, win.innerWidth - pw - 12));
    quotaPopover.style.left = Math.round(left) + 'px';
    quotaPopover.style.top = Math.round(Math.max(12, r.top - quotaPopover.offsetHeight - 10)) + 'px';
  }

  hudHost.addEventListener('click', event => {
    event.stopPropagation();
    ctxPopover.hidden = true;
    quotaPopover.hidden = !quotaPopover.hidden;
    if (!quotaPopover.hidden) positionQuotaPopover();
  }, { signal: lifecycle.signal });

  function formatReset(epochSec) {
    if (!Number.isFinite(epochSec)) return '';
    const diff = Math.max(0, Math.round(epochSec - Date.now() / 1000));
    const days = Math.floor(diff / 86400);
    const hours = Math.floor((diff % 86400) / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    if (days > 0) return `${days}天${hours}时`;
    if (hours > 0) return `${hours}时${String(mins).padStart(2, '0')}分`;
    return `${mins}分`;
  }

  function applyQuota(quota) {
    if (!quota) return;
    if (Object.hasOwn(quota, 'context')) {
      latestContextData = quota.context;
      if (!ctxPopover.hidden) renderCtxPopover();
    }
    const windows = [quota.primary, quota.secondary].filter(Boolean);
    if (!windows.length) return;
    hudSlots.forEach((slot, idx) => {
      const w = windows[idx];
      if (!w) {
        slot.el.hidden = true;
        return;
      }
      slot.el.hidden = false;
      slot.row.classList.remove('hud-dim');
      const mins = Number(w.window_minutes || 0);
      const tag = mins <= 360 ? '5H' : mins >= 1440 ? 'WEEK' : `${Math.round(mins / 60)}H`;
      const reset = formatReset(w.resets_at);
      slot.name.textContent = reset ? `${tag} · ${reset}` : tag;
      const pct = Math.max(0, Math.min(100, Math.round(100 - Number(w.used_percent || 0))));
      slot.val.textContent = `${pct}%`;
      const lit = Math.max(pct > 0 ? 1 : 0, Math.round(pct / 10));
      slot.segs.forEach((seg, sIdx) => seg.classList.toggle('on', sIdx < lit));
    });
    const lead = windows[0];
    if (lead) {
      const lMins = Number(lead.window_minutes || 0);
      const lTag = lMins <= 360 ? '5H' : lMins >= 1440 ? '周' : `${Math.round(lMins / 60)}H`;
      const lPct = Math.max(0, Math.min(100, Math.round(100 - Number(lead.used_percent || 0))));
      qLabel.textContent = `${lTag} ${lPct}%`;
      qFill.style.width = `${lPct}%`;
    }
  }

  const effectsStyle = doc.createElement('style');
  effectsStyle.id = 'arclight-codex-effects-style';
  effectsStyle.textContent = `
    html[data-arclight-codex-glow] ${baseSurface} {
      --arclight-effect-glow: color-mix(in srgb, var(--arclight-codex-accent,#af92ff) calc(52% * var(--arclight-codex-glow-scale, 1)), transparent);
      position: relative;
      box-shadow:
        0 0 26px -4px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) calc(32% * var(--arclight-codex-glow-scale, 1)), transparent),
        0 14px 34px -8px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) calc(34% * var(--arclight-codex-glow-scale, 1)), rgba(20,16,32,0.16)),
        0 2px 10px -2px rgba(0, 0, 0, 0.06),
        inset 0 1px 0 color-mix(in srgb, #ffffff 78%, transparent) !important;
      transition: box-shadow 220ms ease-out, border-color 220ms ease-out;
    }
    html[data-arclight-codex-glow] ${onSurface(composer)}::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 20;
      border-radius: inherit;
      pointer-events: none;
      opacity: 0;
      background: linear-gradient(110deg,
        transparent 20%,
        color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 26%, transparent) 40%,
        color-mix(in srgb, #8ee3ff 34%, transparent) 50%,
        color-mix(in srgb, #ff9fd2 28%, transparent) 60%,
        transparent 80%);
      background-size: 240% 100%;
    }
    html[data-arclight-codex-glow] ${focusSurface} {
      box-shadow:
        0 0 0 1px var(--arclight-effect-glow),
        0 14px 34px -10px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 44%, rgba(20,16,32,0.18)),
        inset 0 1px 0 color-mix(in srgb, #ffffff 72%, transparent) !important;
    }
    html[data-arclight-codex-glow] ${workingSurface} {
      border-color: color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 68%, transparent) !important;
      box-shadow:
        0 0 0 2px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 52%, transparent),
        0 12px 38px -4px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 58%, transparent) !important;
    }
    @media (prefers-reduced-motion: no-preference) {
      html[data-arclight-codex-glow] ${sentSurface} {
        animation: arclight-codex-send-pulse 900ms cubic-bezier(.16, 1, .3, 1) !important;
      }
      html[data-arclight-codex-glow] ${onSurface(composerSelector + '[data-arclight-codex-sent]')}::after {
        animation: arclight-codex-sweep 900ms cubic-bezier(.16, 1, .3, 1) !important;
      }
      html[data-arclight-codex-glow] ${workingSurface} {
        animation: arclight-codex-composer-bloom 2s ease-in-out infinite !important;
      }
      html[data-arclight-codex-glow] ${onSurface(composerSelector + '[data-arclight-codex-running]')}::after {
        opacity: 1;
        animation: arclight-codex-sweep 2.2s linear infinite !important;
      }
      html[data-arclight-codex-glow] ${onSurface(composerSelector + '[data-arclight-codex-running]')}::before {
        content: '';
        position: absolute;
        inset: 0 20px auto;
        height: 2px;
        z-index: 21;
        border-radius: 999px;
        pointer-events: none;
        background: linear-gradient(90deg, transparent, var(--arclight-codex-accent,#af92ff), #8ee3ff, #ff9fd2, transparent);
        background-size: 200% 100%;
        animation: arclight-codex-energy-bar 1.5s linear infinite;
      }
      html[data-arclight-codex-glow] [data-arclight-codex-reveal] {
        animation: arclight-codex-msg-reveal 280ms cubic-bezier(.16, 1, .3, 1);
      }
      html[data-arclight-codex-indicators] [data-arclight-codex-context]::after {
        transition: height 180ms ease-out, background-color 220ms ease;
      }
    }
    @keyframes arclight-codex-energy-bar {
      0% { background-position: 100% 0; opacity: 0.75; }
      50% { opacity: 1; }
      100% { background-position: -100% 0; opacity: 0.75; }
    }
    @keyframes arclight-codex-msg-reveal {
      0% { opacity: 0; filter: blur(3px); transform: translateY(6px); }
      100% { opacity: 1; filter: blur(0); transform: translateY(0); }
    }
    @keyframes arclight-codex-sweep {
      0% { opacity: 0.95; background-position: 120% 0; }
      70% { opacity: 0.9; }
      100% { opacity: 0; background-position: -100% 0; }
    }
    @keyframes arclight-codex-send-pulse {
      0% {
        box-shadow:
          0 0 0 0 color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 78%, transparent),
          0 12px 34px -6px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 64%, transparent);
      }
      40% {
        box-shadow:
          0 0 0 8px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 32%, transparent),
          0 16px 48px -2px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 76%, transparent);
      }
      100% {
        box-shadow:
          0 0 0 16px transparent,
          0 14px 34px -8px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 36%, transparent);
      }
    }
    @keyframes arclight-codex-composer-bloom {
      0%,100% {
        box-shadow:
          0 0 0 1.5px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 42%, transparent),
          0 10px 32px -6px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 46%, transparent);
      }
      50% {
        box-shadow:
          0 0 0 4px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 52%, transparent),
          0 16px 48px -2px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 74%, transparent);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      html[data-arclight-codex-glow][data-arclight-codex-switching] [data-app-shell-workspace] {
        animation: arclight-codex-thread-enter 380ms cubic-bezier(.16, 1, .3, 1);
      }
    }
    @keyframes arclight-codex-thread-enter {
      0% { opacity: 0.72; transform: translateY(6px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    html[data-arclight-codex-indicators] [data-arclight-codex-context] {
      position: relative; display: inline-flex; flex: 0 0 16px; width: 16px; height: 16px;
      vertical-align: middle; color: var(--arclight-codex-accent,#af92ff);
    }
    html[data-arclight-codex-indicators] [data-arclight-codex-context][data-arclight-codex-level="warn"] {
      color: #e5962c;
    }
    html[data-arclight-codex-indicators] [data-arclight-codex-context][data-arclight-codex-level="crit"] {
      color: #e05252;
      animation: arclight-codex-vial-pulse 1.4s ease-in-out infinite;
    }
    @keyframes arclight-codex-vial-pulse { 50% { transform: scale(1.1); filter: drop-shadow(0 0 4px #e0525288); } }
    html[data-arclight-codex-indicators] [data-arclight-codex-context] > * { opacity: 0; }
    html[data-arclight-codex-indicators] [data-arclight-codex-context]::before {
      content: ''; position: absolute; inset: 1px 4px; border: 1px solid currentColor;
      border-top-width: 2px; border-radius: 2px 2px 4px 4px;
      background: color-mix(in srgb,currentColor 12%,transparent); pointer-events: none;
    }
    html[data-arclight-codex-indicators] [data-arclight-codex-context]::after {
      content: ''; position: absolute; inset: auto 6px 3px;
      height: calc(9px * var(--arclight-codex-context-level,0)); border-radius: 1px 1px 2px 2px;
      background: linear-gradient(180deg, color-mix(in srgb, #fff 36%, currentColor), currentColor);
      pointer-events: none;
    }
    html[data-arclight-codex-indicators] [data-codex-composer-root] [data-reasoning-effort] {
      color: var(--arclight-codex-accent,#af92ff);
    }
    #arclight-codex-energy-rail {
      position: fixed; z-index: 30; pointer-events: auto; cursor: pointer;
      display: flex; align-items: center; gap: 5px;
      padding: 2px 5px; border: 0; border-radius: 999px; background: transparent;
      font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: var(--arclight-codex-ink, #2b2420);
      -webkit-app-region: no-drag;
      transition: background-color 150ms ease;
    }
    #arclight-codex-energy-rail:hover, #arclight-codex-holo-hud:hover {
      background: color-mix(in srgb, var(--arclight-codex-ink, #888) 7%, transparent);
    }
    #arclight-codex-energy-rail:focus-visible, #arclight-codex-holo-hud:focus-visible {
      outline: 2px solid var(--arclight-codex-accent,#af92ff); outline-offset: 2px; border-radius: 999px;
    }
    #arclight-codex-energy-rail .rail-vial {
      position: relative; flex: 0 0 9px; width: 9px; height: 13px;
      border: 1px solid currentColor; border-top-width: 2px; border-radius: 2px 2px 3px 3px;
      background: color-mix(in srgb, currentColor 12%, transparent);
      color: var(--arclight-codex-accent,#af92ff); overflow: hidden;
    }
    #arclight-codex-energy-rail .rail-vial-fill {
      position: absolute; inset: auto 1px 1px; height: 0%;
      border-radius: 1px 1px 2px 2px; background: currentColor;
      transition: height 220ms ease-out;
    }
    #arclight-codex-energy-rail[data-level="warn"] .rail-vial { color: #e5962c; }
    #arclight-codex-energy-rail[data-level="crit"] .rail-vial { color: #e05252; }
    #arclight-codex-ctx-popover, #arclight-codex-quota-popover {
      position: fixed; z-index: 70; width: 240px; padding: 10px 12px; border-radius: 12px;
      background: color-mix(in srgb, var(--arclight-codex-sidebar, #f5f2ee) 96%, var(--arclight-codex-surface, #fff));
      backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--arclight-codex-edge, rgba(175,146,255,0.28));
      box-shadow: 0 12px 28px -8px rgba(0,0,0,0.24);
      color: var(--arclight-codex-ink, #2b2420);
      font: 11px/1.4 -apple-system, BlinkMacSystemFont, sans-serif;
    }
    #arclight-codex-quota-popover { width: 212px; }
    #arclight-codex-ctx-popover[hidden], #arclight-codex-quota-popover[hidden] { display: none; }
    #arclight-codex-ctx-popover .pop-head { display: flex; justify-content: space-between; font-weight: 700; margin-bottom: 7px; }
    #arclight-codex-ctx-popover .pop-total { font-family: ui-monospace, SFMono-Regular, monospace; color: var(--arclight-codex-accent,#af92ff); }
    #arclight-codex-ctx-popover .pop-bar {
      display: flex; height: 6px; border-radius: 999px; overflow: hidden; margin-bottom: 8px; gap: 1px;
      background: color-mix(in srgb, var(--arclight-codex-ink,#888) 12%, transparent);
    }
    #arclight-codex-ctx-popover .pop-seg { display: block; height: 100%; }
    #arclight-codex-ctx-popover .pop-list { display: flex; flex-direction: column; gap: 4px; }
    #arclight-codex-ctx-popover .pop-row { display: flex; align-items: center; gap: 6px; }
    #arclight-codex-ctx-popover .pop-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto; }
    #arclight-codex-ctx-popover .pop-name { color: var(--arclight-codex-muted, #666); }
    #arclight-codex-ctx-popover .pop-num { margin-left: auto; font-family: ui-monospace, SFMono-Regular, monospace; font-variant-numeric: tabular-nums; }
    #arclight-codex-ctx-popover .pop-empty { color: var(--arclight-codex-muted, #888); padding: 4px 0; }
    #arclight-codex-energy-rail[hidden], #arclight-codex-holo-hud[hidden] { display: none; }
    #arclight-codex-energy-rail .rail-label {
      flex: 0 0 auto; font-variant-numeric: tabular-nums; letter-spacing: 0.02em;
      text-shadow: 0 1px 4px color-mix(in srgb, var(--arclight-codex-surface, #fff) 80%, transparent);
    }
    #arclight-codex-energy-rail .rail-track {
      flex: 0 0 58px; width: 58px; height: 5px; border-radius: 999px; overflow: hidden;
      background: color-mix(in srgb, var(--arclight-codex-ink, #888) 14%, transparent);
    }
    #arclight-codex-energy-rail .rail-fill {
      display: block; height: 100%; width: 0%; border-radius: 999px;
      background-image: linear-gradient(90deg, #00F0FF, var(--arclight-codex-accent,#af92ff), #FF2E93, #ffffff, #00F0FF);
      background-size: 200% 100%;
      box-shadow: 0 0 10px color-mix(in srgb, var(--arclight-codex-accent,#af92ff) 65%, transparent);
      transition: width 220ms ease-out;
      animation: arclight-codex-rail-flow 2.2s linear infinite;
    }
    #arclight-codex-energy-rail[data-level="warn"] .rail-label { color: #e5962c; }
    #arclight-codex-energy-rail[data-level="warn"] .rail-fill {
      background-image: linear-gradient(90deg, #00F0FF, #f59e0b, #ffffff, #f59e0b);
      box-shadow: 0 0 12px #f59e0b;
    }
    #arclight-codex-energy-rail[data-level="crit"] .rail-label { color: #e05252; }
    #arclight-codex-energy-rail[data-level="crit"] .rail-fill {
      background-image: linear-gradient(90deg, #f59e0b, #ef4444, #ffffff, #ef4444);
      box-shadow: 0 0 14px #ef4444;
    }
    @keyframes arclight-codex-rail-flow { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
    #arclight-codex-holo-hud {
      position: fixed; z-index: 30; pointer-events: auto; cursor: pointer;
      display: flex; align-items: center; gap: 5px;
      padding: 2px 5px; border: 0; border-radius: 999px; background: transparent;
      font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: var(--arclight-codex-ink, #2b2420);
      -webkit-app-region: no-drag;
      transition: background-color 150ms ease;
    }
    #arclight-codex-holo-hud .q-dot {
      width: 6px; height: 6px; border-radius: 50%; flex: 0 0 auto;
      background: var(--arclight-codex-accent,#00F0FF);
      box-shadow: 0 0 6px var(--arclight-codex-accent,#00F0FF);
      animation: arclight-codex-hud-pulse 1.8s ease-in-out infinite;
    }
    #arclight-codex-holo-hud .q-label { flex: 0 0 auto; font-variant-numeric: tabular-nums; }
    #arclight-codex-holo-hud .q-track {
      flex: 0 0 48px; width: 48px; height: 5px; border-radius: 999px; overflow: hidden;
      background: color-mix(in srgb, var(--arclight-codex-ink, #888) 14%, transparent);
    }
    #arclight-codex-holo-hud .q-fill {
      display: block; height: 100%; width: 0%; border-radius: 999px;
      background-image: linear-gradient(90deg, #34D399, #38BDF8, #A855F7, #ffffff, #34D399);
      background-size: 200% 100%;
      box-shadow: 0 0 8px rgba(52, 211, 153, 0.55);
      transition: width 220ms ease-out;
      animation: arclight-codex-rail-flow 2.4s linear infinite;
    }
    @keyframes arclight-codex-hud-pulse { 50% { opacity: 0.45; transform: scale(0.85); } }
    #arclight-codex-quota-popover .hud-head { display: flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 7px; }
    #arclight-codex-quota-popover .hud-dot {
      width: 7px; height: 7px; border-radius: 50%; background: var(--arclight-codex-accent,#00F0FF);
      box-shadow: 0 0 8px var(--arclight-codex-accent,#00F0FF);
      animation: arclight-codex-hud-pulse 1.8s ease-in-out infinite;
    }
    #arclight-codex-quota-popover .hud-state {
      margin-left: auto; font-family: ui-monospace, SFMono-Regular, monospace;
      color: var(--arclight-codex-muted, #888); font-weight: 600;
    }
    #arclight-codex-quota-popover[data-live] .hud-state { color: var(--arclight-codex-accent,#00F0FF); }
    #arclight-codex-quota-popover .hud-row {
      display: flex; justify-content: space-between; align-items: center;
      font-family: ui-monospace, SFMono-Regular, monospace; margin-bottom: 4px;
    }
    #arclight-codex-quota-popover .hud-dim { opacity: 0.55; margin-top: 7px; }
    #arclight-codex-quota-popover .hud-segs { display: grid; grid-template-columns: repeat(10, 1fr); gap: 2px; height: 5px; }
    #arclight-codex-quota-popover .seg {
      border-radius: 2px; background: color-mix(in srgb, var(--arclight-codex-ink,#888) 14%, transparent);
    }
    #arclight-codex-quota-popover .seg.on {
      background: var(--arclight-codex-accent,#00F0FF);
      box-shadow: 0 0 6px color-mix(in srgb, var(--arclight-codex-accent,#00F0FF) 65%, transparent);
    }
    @media (prefers-reduced-motion: reduce) {
      #arclight-codex-energy-rail .rail-fill, #arclight-codex-holo-hud .q-fill, #arclight-codex-holo-hud .q-dot, #arclight-codex-quota-popover .hud-dot { animation: none !important; }
      #arclight-codex-weather, #arclight-codex-cyber-scan, #arclight-codex-fx-layer { display: none !important; }
    }
    #arclight-codex-weather {
      position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 2; pointer-events: none;
    }
    #arclight-codex-weather[hidden], #arclight-codex-cyber-scan[hidden], #arclight-codex-read-progress[hidden] { display: none !important; }
    #arclight-codex-cyber-scan {
      position: fixed; inset: 0; z-index: 3; pointer-events: none;
      background: repeating-linear-gradient(0deg, rgba(0, 240, 255, 0.045) 0 1px, transparent 1px 4px);
    }
    #arclight-codex-fx-layer {
      position: fixed; inset: 0; z-index: 65; pointer-events: none; overflow: hidden;
    }
    .arclight-fx-ripple {
      position: fixed; border-radius: 50%; pointer-events: none;
      border: 2px solid var(--arclight-codex-accent, #af92ff);
      box-shadow: 0 0 12px color-mix(in srgb, var(--arclight-codex-accent, #af92ff) 55%, transparent);
      transform: translate(-50%, -50%) scale(0.15);
      opacity: 0.9;
      animation: arclight-fx-ripple-out 620ms cubic-bezier(.16, 1, .3, 1) forwards;
    }
    @keyframes arclight-fx-ripple-out {
      to { transform: translate(-50%, -50%) scale(1); opacity: 0; }
    }
    .arclight-fx-spark {
      position: fixed; width: 5px; height: 5px; border-radius: 50%; pointer-events: none;
      box-shadow: 0 0 6px currentColor;
      animation: arclight-fx-spark-fly var(--s-dur, 560ms) cubic-bezier(.16, 1, .3, 1) forwards;
    }
    .arclight-fx-confetti {
      position: fixed; width: 7px; height: 4px; border-radius: 2px; pointer-events: none;
      animation: arclight-fx-confetti-fly var(--s-dur, 1100ms) cubic-bezier(.14, .82, .28, 1) forwards;
    }
    @keyframes arclight-fx-spark-fly {
      0% { transform: translate(0, 0) scale(1); opacity: 1; }
      100% { transform: translate(var(--dx, 0px), var(--dy, -30px)) scale(0.15); opacity: 0; }
    }
    @keyframes arclight-fx-confetti-fly {
      0% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }
      75% { opacity: 0.95; }
      100% { transform: translate(var(--dx, 0px), var(--dy, -120px)) rotate(var(--rot, 240deg)) scale(0.45); opacity: 0; }
    }
    #arclight-codex-cheer-canvas {
      position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 66; pointer-events: none;
    }
    #arclight-codex-cheer-canvas[hidden] { display: none !important; }
    #arclight-codex-read-progress {
      position: fixed; top: 0; left: 0; width: 0; height: 3px; z-index: 68; pointer-events: none;
      border-radius: 0 999px 999px 0;
      background: linear-gradient(90deg, #00F0FF, var(--arclight-codex-accent, #af92ff), #FF2E93);
      box-shadow: 0 0 10px color-mix(in srgb, var(--arclight-codex-accent, #af92ff) 60%, transparent);
      transition: width 80ms linear, opacity 180ms ease;
    }
  `;
  doc.head.append(effectsStyle);

  function restoreContext(node) {
    node.removeAttribute(contextAttribute);
    node.removeAttribute('data-arclight-codex-level');
    node.style.removeProperty(fractionProperty);
    trackedContexts.delete(node);
  }

  function matchPercent(label) {
    const match = /^(?:context usage|上下文(?:窗口)?(?:使用(?:率|量|情况)?|用量|占用(?:率|量)?))\s*:\s*(\d{1,3}(?:[.,]\d+)?)\s*%$/i
      .exec(label.normalize('NFKC').trim());
    if (!match) return null;
    const percent = Number(match[1].replace(',', '.'));
    return percent <= 100 ? percent : null;
  }

  function queueRefresh() {
    if (disposed || scheduled !== null) return;
    scheduled = win.setTimeout(() => {
      scheduled = null;
      sync();
    }, 80);
  }

  function hasComposer(node) {
    return node.nodeType === 1 && (node.matches(composerSelector) || Boolean(node.querySelector(composerSelector)));
  }

  const mountedAt = Date.now();
  const observer = new win.MutationObserver(records => {
    const canReveal = settings().glow && Date.now() - mountedAt > 800;
    let relevant = false;
    for (const record of records) {
      if (win.location.href !== lastHref) checkRouteChange();
      if (canReveal && record.type === 'childList') {
        for (const added of record.addedNodes) {
          if (added.nodeType !== 1) continue;
          const msg = added.matches?.('[data-user-message-bubble], [data-message-author-role]') ? added
            : added.querySelector?.('[data-user-message-bubble], [data-message-author-role]');
          if (msg && !msg.hasAttribute('data-arclight-codex-reveal')) {
            msg.setAttribute('data-arclight-codex-reveal', '');
            win.setTimeout(() => msg.removeAttribute('data-arclight-codex-reveal'), 320);
          }
        }
      }
      if (record.target.closest?.(composerSelector) ||
        (record.type === 'attributes' && (record.attributeName === 'aria-hidden' ||
          record.attributeName === 'hidden') && hasComposer(record.target)) ||
        [...record.addedNodes, ...record.removedNodes].some(hasComposer)) {
        relevant = true;
      }
    }
    if (relevant) queueRefresh();
  });
  const resize = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(queueRefresh) : null;

  const petSpecs = [
    {
      id: 'crab', defaultName: '小螃蟹', gait: 'scuttle', width: 38, height: 28, delay: '0s', blink: '7.1s',
      shape: [
        '................',
        '................',
        '................',
        '....oo....oo....',
        '...ocbo..obco...',
        '...occcccccco...',
        '..occeccccecco..',
        '.occcccccccccco.',
        '.occcddddddccco.',
        '..o.o.oooo.o.o..',
        '.o...o....o...o.',
      ],
      colors: { o: '#3a1a12', c: '#c96b45', b: '#e8966e', d: '#9c4b2d', e: '#1f1210' },
    },
    {
      id: 'whale', defaultName: '蓝鲸鱼', gait: 'swim', width: 50, height: 38, delay: '0.4s', blink: '5.8s', defaultFacing: -1,
      shape: [
        '.......w...w....',
        '........w.w.....',
        '.........w......',
        '.....oooooo.....',
        '...oobbbbbboo...',
        '..obbbbbbbbbbo..',
        '.obbebbbbbbbbbo.',
        '.obbbbbbbbbbbbo.',
        '.oowwwwwwwwwwbo.',
        '..oowwwwwwwwoo..',
        '...oooooooooo...',
        '........o..o....',
      ],
      colors: { o: '#1b2c5c', b: '#3b6fe0', w: '#f4f8ff', e: '#14192b' },
    },
    {
      id: 'octo', defaultName: '紫章鱼', gait: 'scuttle', width: 30, height: 28, delay: '0.8s', blink: '6.3s',
      shape: [
        '............',
        '....oooo....',
        '..ooppppoo..',
        '.oppppppppo.',
        '.oppepppepo.',
        '.oppppppppo.',
        '..oppppppo..',
        '..o.o..o.o..',
        '.o..o..o..o.',
      ],
      colors: { o: '#2d1c4a', p: '#7b5fd0', e: '#1f1333' },
    },
    {
      id: 'whiteCat', defaultName: '小白猫', gait: 'biped', width: 46, height: 44, delay: '1.1s', blink: '6.9s',
      shape: [
        '...oo......oo...',
        '..owwo....owwo..',
        '..owpwoooowpwo..',
        '..owwwwwwwwwwo..',
        '.owwwewwwwewwwo.',
        '.owwwewwwwewwwo.',
        '.owwwwwnnwwwwwo.',
        '..owwwwwwwwwwo..',
        '..owwwwddwwwwo..',
        '..owwoooooowwo..',
        '...oo......oo...',
      ],
      colors: { o: '#3d4455', w: '#f7f9fc', p: '#f0a6be', e: '#1e2433', n: '#f0a6be', d: '#dde3ee' },
    },
    {
      id: 'orangeCub', defaultName: '橘小猫', gait: 'biped', width: 44, height: 44, delay: '1.5s', blink: '5.5s',
      shape: [
        '..oo........oo..',
        '.occooooooocco..',
        '.occcccccccccco.',
        '.occeccccceccco.',
        '.occeccccceccco.',
        '.occcccnnccccco.',
        '.occcbbbbbbccco.',
        '.occccccccccco..',
        '..occoooooocco..',
        '..oo........oo..',
      ],
      colors: { o: '#4a2016', c: '#d8764c', b: '#f0a581', e: '#211414', n: '#8f3a26' },
    },
    {
      id: 'purpleCat', defaultName: '紫罗兰', gait: 'biped', width: 46, height: 46, delay: '1.9s', blink: '6.4s',
      shape: [
        '..oo......oo....',
        '.ovvo....ovvo...',
        '.ovpvoooovpvo...',
        '.ovvvvvvvvvvo...',
        'ovveevvvveevvo..',
        'ovvegvvvvegvvo..',
        'ovvvvvlvlvvvvo..',
        '.ovvvvvvvvvvo...',
        '.ovvvddddvvvo...',
        '..ovvoooovvo....',
        '...oo....oo.....',
      ],
      colors: { o: '#261935', v: '#9b74cd', p: '#e79dc5', l: '#cca9e7', e: '#231a36', g: '#ffd47f', d: '#7c53aa' },
    },
    {
      id: 'piglet', defaultName: '粉红小猪', gait: 'biped', width: 54, height: 32, delay: '2.2s', blink: '6.0s', defaultFacing: -1,
      shape: [
        '.....oo..............',
        '....opko.............',
        '...okppkooooo........',
        '..opppppppkkpo.......',
        '.noppepppppppko..oo..',
        'nnppppppppppppkoooko.',
        '.noppppppppppppooo.oo',
        '..opppppppppppko.....',
        '...okppppppppko......',
        '...opkoooooopko......',
        '...ohko....ohko......',
        '....oo......oo.......',
      ],
      colors: { o: '#633444', p: '#f9c0ce', k: '#f28da8', n: '#eb6b90', e: '#24181e', h: '#8f5a67' },
    },
  ];

  function drawSprite(canvas, spec, closed, gaitPhase = 0) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const rows = spec.shape.length;
    const cols = spec.shape[0].length;
    canvas.width = cols;
    canvas.height = rows;
    context.clearRect(0, 0, cols, rows);

    let minFootX = cols;
    let maxFootX = 0;
    for (let y = Math.max(0, rows - 2); y < rows; y += 1) {
      const row = spec.shape[y];
      for (let x = 0; x < cols; x += 1) {
        if (row[x] !== '.') {
          if (x < minFootX) minFootX = x;
          if (x > maxFootX) maxFootX = x;
        }
      }
    }
    const midFootX = (minFootX + maxFootX) / 2;
    const gait = spec.gait || 'biped';

    spec.shape.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel === '.') return;
      if (closed && (pixel === 'e' || pixel === 'g')) {
        pixel = spec.colors.v ? 'v' : spec.colors.w ? 'w' : spec.colors.c ? 'c' : spec.colors.b ? 'b' : 'p';
      }
      let drawX = x;
      let drawY = y;
      if (gaitPhase > 0) {
        const isFoot = y >= rows - 2;
        if (gait === 'swim') {
          if (isFoot) drawX = Math.max(0, Math.min(cols - 1, x + (gaitPhase === 1 ? -1 : 1)));
          else if (y <= 2 && gaitPhase === 1) drawY = Math.max(0, y - 1);
        } else if (gait === 'scuttle') {
          if (isFoot) {
            const parity = Math.floor(x / 2) % 2;
            if ((gaitPhase === 1 && parity === 0) || (gaitPhase === 2 && parity === 1)) {
              drawY = Math.max(0, y - 1);
            }
          }
        } else if (isFoot) {
          if ((gaitPhase === 1 && x <= midFootX) || (gaitPhase === 2 && x > midFootX)) {
            drawY = Math.max(0, y - 1);
          }
        }
      }
      context.fillStyle = spec.colors[pixel] || '#000';
      context.fillRect(drawX, drawY, 1, 1);
    }));
  }

  function readStack() {
    try {
      const value = JSON.parse(win.localStorage.getItem(positionKey));
      if (value && typeof value === 'object') return value;
    } catch {}
    return null;
  }

  function makePet() {
    const controller = new win.AbortController();
    const { signal } = controller;
    const host = doc.createElement('div');
    host.id = 'arclight-codex-pixel-pet';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = doc.createElement('style');
    style.textContent = `
      :host {
        position: fixed; inset: 0;
        z-index: 32; pointer-events: none; display: block; user-select: none;
        --pet-accent: var(--arclight-codex-accent,#af92ff);
      }
      :host([hidden]) { display: none; }
      .pet {
        position: fixed; left: 0; top: 0; padding: 0; border: 0; background: transparent; color: var(--pet-accent);
        cursor: grab; pointer-events: auto; touch-action: none; -webkit-app-region: no-drag; border-radius: 10px;
        transform-origin: 50% 92%; filter: drop-shadow(0 2px 3px rgba(24, 15, 36, 0.24));
      }
      .pet:active, .pet[data-dragging] { cursor: grabbing; z-index: 2; filter: drop-shadow(0 6px 10px rgba(24, 15, 36, 0.3)); }
      .pet:focus-visible { outline: 2px solid var(--pet-accent); outline-offset: 2px; }
      .sprite {
        position: absolute; inset: 0; transform-origin: 50% 70%;
        transform: scaleX(1);
        transition: transform 220ms cubic-bezier(.22, 1, .36, 1);
      }
      .pet[data-flip] .sprite { transform: scaleX(-1); }
      .pet[data-turn="to-flip"] .sprite { animation: turnToFlip 260ms cubic-bezier(.22, 1, .36, 1) forwards; }
      .pet[data-turn="to-normal"] .sprite { animation: turnToNormal 260ms cubic-bezier(.22, 1, .36, 1) forwards; }
      canvas { width: 100%; height: 100%; image-rendering: pixelated; position: absolute; inset: 0; }
      .closed, .step-a, .step-b { opacity: 0; }
      .pet[hidden] { display: none !important; }
      .pet[data-walk]:not([data-dragging]) { animation: walkBob .36s ease-in-out infinite; }
      .pet[data-walk]:not([data-dragging]) .open { animation: gaitOpen .36s steps(1) infinite; }
      .pet[data-walk]:not([data-dragging]) .step-a { animation: gaitStepA .36s steps(1) infinite; }
      .pet[data-walk]:not([data-dragging]) .step-b { animation: gaitStepB .36s steps(1) infinite; }
      :host([data-state="idle"]) .pet:not([data-dragging]):not([data-walk]) { animation: breath 3.4s ease-in-out infinite; animation-delay: var(--pet-delay, 0s); }
      :host([data-state="idle"]) .closed { animation: blink var(--pet-blink, 6.4s) steps(1) infinite; animation-delay: var(--pet-delay, 0s); }
      :host([data-state="sleep"]) .closed { opacity: 1; }
      :host([data-state="sleep"]) .pet:not([data-dragging]) { transform: translateY(2px) scaleY(.92); }
      :host([data-state="working"]) .pet:not([data-dragging]):not([data-walk]) { animation: breath 1.5s ease-in-out infinite; animation-delay: var(--pet-delay, 0s); }
      .pet[data-pat]:not([data-dragging]) { animation: pat .42s cubic-bezier(.2,.8,.3,1) both !important; }
      .pet[data-spin]:not([data-dragging]) .sprite { animation: petSpin .48s cubic-bezier(.22,1,.36,1) both; }
      @keyframes petSpin {
        0% { transform: translateY(0) rotate(0deg) scale(1); }
        45% { transform: translateY(-16px) rotate(190deg) scale(1.16); }
        100% { transform: translateY(0) rotate(360deg) scale(1); }
      }
      .click-fx {
        position: fixed; left: 0; top: 0; pointer-events: none; user-select: none; line-height: 1;
        font-weight: 700;
        animation: clickFxFloat var(--fx-dur, 1.1s) cubic-bezier(.16, .84, .36, 1) forwards;
      }
      .click-fx-ribbon {
        border-radius: 2px;
      }
      @keyframes clickFxFloat {
        0% { opacity: 0; transform: translate(-50%, -50%) scale(0.35) rotate(0deg); }
        16% { opacity: 1; transform: translate(calc(-50% + var(--fx-dx, 0px) * 0.25), calc(-50% + var(--fx-dy, -80px) * 0.22)) scale(1.1) rotate(var(--fx-rot, 0deg)); }
        100% { opacity: 0; transform: translate(calc(-50% + var(--fx-dx, 0px)), calc(-50% + var(--fx-dy, -80px))) scale(0.55) rotate(calc(var(--fx-rot, 0deg) * 2)); }
      }
      .pet[data-bump]:not([data-dragging]) { animation: bump .38s cubic-bezier(.2,.8,.3,1) both !important; }
      .pet[data-land]:not([data-dragging]) { animation: landSquash .78s cubic-bezier(.22,1,.36,1) both !important; }
      .emote {
        position: absolute; left: 50%; top: -18px; transform: translateX(-50%);
        font: 700 12px/1 -apple-system, sans-serif; color: var(--pet-accent);
        text-shadow: 0 1px 0 #fff, 0 2px 6px rgba(0,0,0,0.18);
        opacity: 0; pointer-events: none; white-space: nowrap;
      }
      .pet[data-emote] .emote { animation: emotePop .75s cubic-bezier(.16,1,.3,1) forwards; }
      .bubble {
        position: fixed; left: 0; top: 0; border-radius: 50%; pointer-events: none;
        background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), var(--b-c1, rgba(255,159,210,0.42)) 58%, var(--b-c2, rgba(142,227,255,0.52)) 100%);
        border: 1px solid rgba(255,255,255,0.78);
        box-shadow: 0 0 10px -1px var(--b-glow, rgba(175,146,255,0.48));
        animation: bubbleFloat var(--b-dur, 2.2s) cubic-bezier(.16,.84,.36,1) forwards;
      }
      .treat {
        position: fixed; left: 0; top: 0; font-size: 21px; line-height: 1;
        pointer-events: none; user-select: none; z-index: 3;
        filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.24));
        transform: translate(-50%, -100%);
      }
      .treat[data-landed] { animation: treatWiggle 0.7s ease-in-out infinite; }
      @keyframes treatWiggle {
        0%, 100% { transform: translate(-50%, -100%) rotate(-7deg) scale(1); }
        50% { transform: translate(-50%, -100%) rotate(7deg) scale(1.08); }
      }
      .treat-fab {
        position: fixed; left: 0; top: 126px; z-index: 4;
        width: 34px; height: 34px; padding: 0; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        font-size: 16px; line-height: 1; cursor: pointer; pointer-events: auto;
        touch-action: none; user-select: none; -webkit-app-region: no-drag;
        background: var(--arclight-codex-panel-bg, var(--arclight-codex-glass, rgba(255, 255, 255, 0.9)));
        border: 1px solid var(--arclight-codex-edge, rgba(130, 120, 150, 0.28));
        backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
        transition: transform 160ms cubic-bezier(.22, 1, .36, 1), box-shadow 160ms ease;
      }
      .treat-fab[hidden], .treat-aim[hidden] { display: none !important; }
      .treat-fab:hover { transform: scale(1.1) rotate(-8deg); box-shadow: 0 8px 22px rgba(0, 0, 0, 0.22); }
      .treat-fab[data-charging] { transform: scale(0.92); box-shadow: 0 0 16px color-mix(in srgb, var(--pet-accent) 65%, transparent); }
      .treat-fab-ring {
        position: absolute; inset: -4px; border-radius: 50%; pointer-events: none; opacity: 0;
        background: conic-gradient(var(--pet-accent) var(--charge-deg, 0deg), transparent 0);
        -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px));
        mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px));
        transition: opacity 90ms ease;
      }
      .treat-fab[data-charging] .treat-fab-ring { opacity: 1; }
      .treat-aim {
        position: fixed; width: 12px; height: 12px; border-radius: 50%; pointer-events: none; z-index: 3;
        transform: translate(-50%, -50%);
        background: var(--pet-accent);
        box-shadow: 0 0 12px var(--pet-accent), 0 0 0 3px color-mix(in srgb, var(--pet-accent) 28%, transparent);
      }
      .treat-fab:focus-visible { outline: 2px solid var(--pet-accent); outline-offset: 2px; }
      :host([data-paused]) :is(.pet, .closed, .open, .step-a, .step-b) { animation-play-state: paused !important; }
      @keyframes walkBob {
        0%, 50%, 100% { transform: translateY(0) rotate(0deg); }
        25% { transform: translateY(-2px) rotate(-2deg); }
        75% { transform: translateY(-2px) rotate(2deg); }
      }
      @keyframes gaitOpen { 0%, 24%, 50%, 74% { opacity: 1; } 25%, 49%, 75%, 100% { opacity: 0; } }
      @keyframes gaitStepA { 0%, 24%, 50%, 100% { opacity: 0; } 25%, 49% { opacity: 1; } }
      @keyframes gaitStepB { 0%, 74% { opacity: 0; } 75%, 100% { opacity: 1; } }
      @keyframes breath { 50% { transform: translateY(-2px) scaleY(.96); } }
      @keyframes blink { 0%,46%,50%,100% { opacity:0; } 47%,49% { opacity:1; } }
      @keyframes pat { 37% { transform: translateY(-8px) scaleY(1.06); } 68% { transform:scaleY(.9); } }
      @keyframes bump { 0% { transform: scale(1.14, .84); } 45% { transform: translateY(-5px) scale(.94, 1.08); } 100% { transform: scale(1, 1); } }
      @keyframes landSquash { 0% { transform: scale(1.32, .60); } 22% { transform: scale(1.26, .66); } 54% { transform: scale(.90, 1.12); } 78% { transform: scale(1.05, .95); } 100% { transform: scale(1, 1); } }
      @keyframes turnToFlip {
        0% { transform: scaleX(1) scaleY(1) translateY(0); }
        45% { transform: scaleX(0.14) scaleY(1.08) translateY(-3px); }
        100% { transform: scaleX(-1) scaleY(1) translateY(0); }
      }
      @keyframes turnToNormal {
        0% { transform: scaleX(-1) scaleY(1) translateY(0); }
        45% { transform: scaleX(-0.14) scaleY(1.08) translateY(-3px); }
        100% { transform: scaleX(1) scaleY(1) translateY(0); }
      }
      @keyframes emotePop { 0% { opacity: 0; transform: translate(-50%, 6px) scale(.6); } 28% { opacity: 1; transform: translate(-50%, -4px) scale(1.12); } 100% { opacity: 0; transform: translate(-50%, -14px) scale(.92); } }
      @keyframes bubbleFloat {
        0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.3); }
        12% { opacity: 0.95; transform: translate3d(calc(var(--b-dx, 0px) * 0.2), calc(var(--b-dy, -240px) * 0.14), 0) scale(1); }
        55% { opacity: 0.85; transform: translate3d(calc(var(--b-dx, 0px) * 0.72 + var(--b-sway, 18px)), calc(var(--b-dy, -240px) * 0.58), 0) scale(1.15); }
        100% { opacity: 0; transform: translate3d(var(--b-dx, 0px), var(--b-dy, -240px), 0) scale(1.3); }
      }
      @media (prefers-reduced-motion: reduce) {
        .pet, .closed { animation: none !important; }
      }
    `;
    shadow.append(style);
    doc.body.append(host);

    const saved = readStack();
    const emotes = ['♥', '✨', '♪', '!', '☆', '^ᴗ^', '🫧', '✧', '♡', '~'];
    let idleTimer;
    let patTimer;
    let walkTimer;
    let rafId = null;
    let dozing = false;
    let isWorking = false;
    let lastBox = null;

    const pets = [];
    let offsetRight = 14;
    for (let i = petSpecs.length - 1; i >= 0; i -= 1) {
      const spec = petSpecs[i];
      offsetRight += spec.width + 6;
      const defaultRx = -offsetRight + 6;
      const el = doc.createElement('button');
      el.type = 'button';
      el.className = 'pet';
      el.style.width = spec.width + 'px';
      el.style.height = spec.height + 'px';
      el.style.setProperty('--pet-delay', spec.delay);
      el.style.setProperty('--pet-blink', spec.blink);
      el.setAttribute('aria-label', `像素宠物 ${spec.id}。可单独拖动或放到其他宠物上。`);
      el.title = '拖动宠物（松手自动掉落）';
      const sprite = doc.createElement('span');
      sprite.className = 'sprite';
      for (const [cls, closed, phase] of [['open', false, 0], ['step-a', false, 1], ['step-b', false, 2], ['closed', true, 0]]) {
        const canvas = doc.createElement('canvas');
        canvas.className = cls;
        drawSprite(canvas, spec, closed, phase);
        sprite.append(canvas);
      }
      el.append(sprite);
      const emote = doc.createElement('span');
      emote.className = 'emote';
      el.append(emote);
      shadow.append(el);
      const stored = saved?.[spec.id];
      const rx = Number.isFinite(stored?.rx) ? stored.rx : defaultRx;
      const ry = Number.isFinite(stored?.ry) ? Math.max(0, stored.ry) : 0;
      const defaultFacing = spec.defaultFacing || 1;
      pets.push({
        spec, el, emote, rx, ry, x: 0, y: 0, vx: 0, vy: 0,
        w: spec.width, h: spec.height, visible: true, walkEnabled: true, name: spec.defaultName,
        facing: defaultFacing, turnTimer: null, dragging: false, lastBump: 0, bumpTimer: null,
      });
    }
    pets.reverse();

    const bubbleColors = [
      ['rgba(255,118,168,0.48)', 'rgba(255,205,130,0.52)', 'rgba(255,118,168,0.5)'],
      ['rgba(94,234,212,0.48)', 'rgba(56,189,248,0.54)', 'rgba(56,189,248,0.5)'],
      ['rgba(192,132,252,0.48)', 'rgba(244,114,182,0.52)', 'rgba(192,132,252,0.5)'],
      ['rgba(251,191,36,0.45)', 'rgba(248,113,113,0.48)', 'rgba(251,191,36,0.48)'],
      ['rgba(110,231,183,0.48)', 'rgba(125,211,252,0.52)', 'rgba(110,231,183,0.48)'],
      ['rgba(255,46,147,0.44)', 'rgba(0,240,255,0.5)', 'rgba(0,240,255,0.48)'],
      ['rgba(253,186,116,0.48)', 'rgba(249,168,212,0.52)', 'rgba(253,186,116,0.48)'],
    ];

    function spawnBubbleBurst(item, count = 10, spread = 1, sizeScale = 1) {
      if (count <= 0 || sizeScale <= 0) return;
      const originX = item.x + item.w * 0.5;
      const originY = item.y + item.h * 0.22;
      const maxRise = Math.max(220, win.innerHeight * (0.45 + Math.min(0.45, spread * 0.08)));
      const maxWide = Math.min(win.innerWidth * 0.85, 140 + spread * 65);
      for (let i = 0; i < count; i += 1) {
        win.setTimeout(() => {
          if (disposed) return;
          while (shadow.querySelectorAll('.bubble, .click-fx').length >= 340) {
            shadow.querySelector('.bubble, .click-fx')?.remove();
          }
          const b = doc.createElement('span');
          b.className = 'bubble';
          const size = Math.max(2, Math.round((5 + Math.random() * 17) * sizeScale));
          const dx = Math.round((Math.random() - 0.5) * maxWide);
          const dy = -Math.round(120 + Math.random() * maxRise);
          const sway = Math.round((Math.random() - 0.5) * 44);
          const dur = Math.round(1400 + Math.random() * 1400);
          const [c1, c2, glow] = bubbleColors[Math.floor(Math.random() * bubbleColors.length)];
          b.style.width = size + 'px';
          b.style.height = size + 'px';
          b.style.left = Math.round(originX - size / 2 + (Math.random() - 0.5) * 20) + 'px';
          b.style.top = Math.round(originY - size / 2) + 'px';
          b.style.setProperty('--b-c1', c1);
          b.style.setProperty('--b-c2', c2);
          b.style.setProperty('--b-glow', glow);
          b.style.setProperty('--b-dx', dx + 'px');
          b.style.setProperty('--b-dy', dy + 'px');
          b.style.setProperty('--b-sway', sway + 'px');
          b.style.setProperty('--b-dur', dur + 'ms');
          shadow.append(b);
          win.setTimeout(() => b.remove(), dur + 60);
        }, Math.min(360, i * 14));
      }
    }

    const petClickPool = ['bubbles', 'hearts', 'fireworks', 'music', 'spin', 'confetti'];
    let lastRandomPetClick = null;

    function spawnPetClickSymbols(item, count, sizeScale, symbols, colors, spreadPx = 120, risePx = 140) {
      if (count <= 0 || sizeScale <= 0) return;
      const originX = item.x + item.w * 0.5;
      const originY = item.y + item.h * 0.3;
      for (let i = 0; i < count; i += 1) {
        win.setTimeout(() => {
          if (disposed) return;
          while (shadow.querySelectorAll('.bubble, .click-fx').length >= 340) {
            shadow.querySelector('.bubble, .click-fx')?.remove();
          }
          const el = doc.createElement('span');
          el.className = 'click-fx';
          const color = colors[Math.floor(Math.random() * colors.length)];
          if (symbols) {
            el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
            el.style.fontSize = Math.max(8, Math.round((12 + Math.random() * 10) * sizeScale)) + 'px';
            el.style.color = color;
            el.style.textShadow = `0 0 8px ${color}`;
          } else {
            el.classList.add('click-fx-ribbon');
            const w = Math.max(3, Math.round((6 + Math.random() * 5) * sizeScale));
            const h = Math.max(2, Math.round((3 + Math.random() * 3) * sizeScale));
            el.style.width = w + 'px';
            el.style.height = h + 'px';
            el.style.background = color;
          }
          const dx = Math.round((Math.random() - 0.5) * spreadPx * 2);
          const dy = -Math.round(40 + Math.random() * risePx);
          const rot = Math.round((Math.random() - 0.5) * 180);
          const dur = Math.round(750 + Math.random() * 550);
          el.style.left = Math.round(originX + (Math.random() - 0.5) * 18) + 'px';
          el.style.top = Math.round(originY) + 'px';
          el.style.setProperty('--fx-dx', dx + 'px');
          el.style.setProperty('--fx-dy', dy + 'px');
          el.style.setProperty('--fx-rot', rot + 'deg');
          el.style.setProperty('--fx-dur', dur + 'ms');
          shadow.append(el);
          win.setTimeout(() => el.remove(), dur + 50);
        }, Math.min(260, i * 10));
      }
    }

    function triggerPetClickFx(item, combo) {
      const rawPrefs = settings();
      let mode = rawPrefs.petClickFx || 'random';
      if (mode === 'none') return;
      if (mode === 'random' || !petClickPool.includes(mode)) {
        const choices = petClickPool.filter(m => m !== lastRandomPetClick);
        mode = choices[Math.floor(Math.random() * choices.length)];
        lastRandomPetClick = mode;
      }
      const baseCount = Math.max(0, Math.min(300, Number(rawPrefs.petClickCount ?? 12)));
      const count = baseCount === 0 ? 0 : Math.min(300, baseCount + combo * Math.max(1, Math.round(baseCount * 0.25)));
      const sizeScale = Math.max(0, Math.min(3.0, Number(rawPrefs.petClickSize ?? 100) / 100));

      if (mode === 'bubbles') {
        spawnBubbleBurst(item, count, 1 + combo, sizeScale);
      } else if (mode === 'hearts') {
        spawnPetClickSymbols(item, count, sizeScale, ['♥', '♡', '💕', '💖'], ['#FF2E93', '#FB7185', '#F472B6', '#FDA4AF'], 90 + combo * 20, 130 + combo * 25);
      } else if (mode === 'fireworks') {
        spawnPetClickSymbols(item, count, sizeScale, ['✦', '★', '✧', '✨'], ['#00F0FF', '#FBBF24', '#BAA4FC', '#FF2E93', '#34D399'], 120 + combo * 26, 150 + combo * 28);
      } else if (mode === 'music') {
        spawnPetClickSymbols(item, count, sizeScale, ['♪', '♫', '♬', '♩'], ['#38BDF8', '#C084FC', '#F472B6', '#34D399', '#FBBF24'], 85 + combo * 18, 135 + combo * 24);
      } else if (mode === 'spin') {
        item.el.removeAttribute('data-spin');
        void item.el.offsetWidth;
        item.el.setAttribute('data-spin', '');
        win.clearTimeout(item.spinTimer);
        item.spinTimer = win.setTimeout(() => item.el.removeAttribute('data-spin'), 500);
        spawnPetClickSymbols(item, Math.max(0, Math.round(count * 0.7)), sizeScale, ['✦', '🌀', '✧'], ['#00F0FF', '#C084FC', '#FFFFFF'], 95, 95);
      } else if (mode === 'confetti') {
        spawnPetClickSymbols(item, count, sizeScale, null, ['#00F0FF', '#FF2E93', '#BAA4FC', '#FBBF24', '#34D399', '#FB7185'], 130 + combo * 24, 150 + combo * 24);
      }
    }

    function showEmote(item, text) {
      item.emote.textContent = text;
      item.el.removeAttribute('data-emote');
      void item.el.offsetWidth;
      item.el.setAttribute('data-emote', '');
      win.clearTimeout(item.bumpTimer);
      item.bumpTimer = win.setTimeout(() => {
        item.el.removeAttribute('data-bump');
        item.el.removeAttribute('data-emote');
      }, 760);
    }

    function reactCollision(a, b) {
      const now = Date.now();
      for (const item of [a, b]) {
        if (!item || now - item.lastBump < 1200) continue;
        item.lastBump = now;
        item.el.removeAttribute('data-bump');
        void item.el.offsetWidth;
        item.el.setAttribute('data-bump', '');
        showEmote(item, emotes[Math.floor(Math.random() * emotes.length)]);
      }
    }

    function bounds(box) {
      const floorY = box ? box.top + 3 : win.innerHeight - 86;
      const minX = box ? box.left + 4 : 8;
      const maxRight = box ? box.right - 4 : win.innerWidth - 8;
      return { floorY, minX, maxRight };
    }

    function applyXY(item) {
      item.el.style.left = Math.round(item.x) + 'px';
      item.el.style.top = Math.round(item.y) + 'px';
    }

    function setFacing(item, dx) {
      if (Math.abs(dx) < 0.15) return;
      const dir = dx > 0 ? 1 : -1;
      if (item.facing === dir) return;
      item.facing = dir;
      const shouldFlip = dir !== (item.spec.defaultFacing || 1);
      item.el.toggleAttribute('data-flip', shouldFlip);
      item.el.removeAttribute('data-turn');
      void item.el.offsetWidth;
      item.el.setAttribute('data-turn', shouldFlip ? 'to-flip' : 'to-normal');
      win.clearTimeout(item.turnTimer);
      item.turnTimer = win.setTimeout(() => item.el.removeAttribute('data-turn'), 270);
    }

    function resolveHorizontal(triggerEmote = false) {
      const { minX, maxRight } = bounds(lastBox);
      const gap = 4;
      const ordered = pets.filter(p => p.visible).sort((a, b) => b.x - a.x);
      let changed = false;
      for (let i = 0; i < ordered.length; i += 1) {
        const rightPet = ordered[i];
        rightPet.x = Math.max(minX, Math.min(rightPet.x, maxRight - rightPet.w));
        for (let j = i + 1; j < ordered.length; j += 1) {
          const leftPet = ordered[j];
          if (rightPet.dragging || leftPet.dragging) continue;
          const sameBand = Math.abs((rightPet.y + rightPet.h) - (leftPet.y + leftPet.h)) < 14;
          if (!sameBand) continue;
          const limitX = rightPet.x - leftPet.w - gap;
          if (leftPet.x > limitX) {
            if (triggerEmote && leftPet.x - limitX > 1) reactCollision(leftPet, rightPet);
            leftPet.x = Math.max(minX, limitX);
            changed = true;
          }
        }
      }
      if (changed) ordered.forEach(applyXY);
    }

    function saveStack() {
      if (!lastBox) return;
      const data = {};
      for (const item of pets) {
        data[item.spec.id] = {
          rx: Math.round(item.x - lastBox.right),
          ry: Math.max(0, Math.round((lastBox.top + 3) - (item.y + item.h))),
        };
        item.rx = data[item.spec.id].rx;
        item.ry = data[item.spec.id].ry;
      }
      try { win.localStorage.setItem(positionKey, JSON.stringify(data)); } catch {}
    }

    function supportFor(item, floorY) {
      let top = floorY;
      let carrier = null;
      for (const other of pets) {
        if (other === item || !other.visible || other.dragging) continue;
        const overlap = Math.min(item.x + item.w, other.x + other.w) - Math.max(item.x, other.x);
        if (overlap >= 10 && other.y >= item.y + item.h - 8 && other.y + 3 < top) {
          top = other.y + 3;
          carrier = other;
        }
      }
      return { top, carrier };
    }

    function stepGravity() {
      rafId = null;
      const { floorY, minX, maxRight } = bounds(lastBox);
      let moving = false;
      const order = pets.filter(p => p.visible).sort((a, b) => b.y - a.y);
      for (const item of order) {
        if (item.dragging) continue;
        if (Math.abs(item.vx) > 0.35) {
          setFacing(item, item.vx);
          item.el.setAttribute('data-walk', '');
          item.x += item.vx;
          item.vx *= 0.92;
          if (item.x <= minX) {
            item.x = minX;
            if (Math.abs(item.vx) > 2.2) showEmote(item, '✦');
            item.vx = Math.abs(item.vx) * 0.45;
            setFacing(item, 1);
          } else if (item.x >= maxRight - item.w) {
            item.x = maxRight - item.w;
            if (Math.abs(item.vx) > 2.2) showEmote(item, '✦');
            item.vx = -Math.abs(item.vx) * 0.45;
            setFacing(item, -1);
          }
          moving = true;
        } else {
          item.vx = 0;
        }
        const { top, carrier } = supportFor(item, floorY);
        const targetY = top - item.h;
        if (item.y < targetY - 0.5 || Math.abs(item.vy) > 0.3) {
          item.vy += 0.9;
          item.y += item.vy;
          if (item.y >= targetY) {
            const impact = item.vy;
            item.y = targetY;
            item.vy = impact > 3.2 ? -impact * 0.22 : 0;
            if (impact > 1.0) {
              item.el.removeAttribute('data-walk');
              item.el.removeAttribute('data-land');
              void item.el.offsetWidth;
              item.el.setAttribute('data-land', '');
              win.clearTimeout(item.landTimer);
              item.landTimer = win.setTimeout(() => item.el.removeAttribute('data-land'), 800);
            }
            if (carrier && impact > 2.2) reactCollision(item, carrier);
          }
          applyXY(item);
          moving = true;
        } else if (item.y > targetY) {
          item.y = targetY;
          item.vy = 0;
          applyXY(item);
        } else if (item.vx !== 0) {
          applyXY(item);
        }
      }
      resolveHorizontal(true);
      if (moving) rafId = win.requestAnimationFrame(stepGravity);
      else saveStack();
    }

    let zzzTick = 0;
    let moodTick = 0;
    const treats = [];
    let treatSeq = 0;
    let treatRaf = null;
    const foodEmoji = {
      strawberry: '🍓', fish: '🐟', cake: '🍰', donut: '🍩',
      sushi: '🍣', cookie: '🍪', cherry: '🍒', cupcake: '🧁',
    };
    const foodKeys = Object.keys(foodEmoji);
    const alertEmotes = ['!', '👀', '✨', '♪', '☆'];
    const winEmotes = ['♥♥♥', '😋', '✨♥', '🎉'];
    const missEmotes = ['💦', '...', '✦', '♡'];

    const treatFab = doc.createElement('button');
    treatFab.type = 'button';
    treatFab.className = 'treat-fab';
    const treatEmojiNode = doc.createElement('span');
    treatEmojiNode.textContent = '🍓';
    const treatRing = doc.createElement('span');
    treatRing.className = 'treat-fab-ring';
    treatFab.append(treatEmojiNode, treatRing);
    treatFab.title = '按住蓄力决定投喂距离（松手后扔出）';
    treatFab.setAttribute('aria-label', '长按蓄力投喂零食给像素宠物');
    shadow.append(treatFab);

    const treatAim = doc.createElement('span');
    treatAim.className = 'treat-aim';
    treatAim.hidden = true;
    shadow.append(treatAim);

    const MAX_HOLD_MS = 1500;
    let chargeState = null;
    let chargeRaf = null;

    function stopCharge() {
      if (chargeRaf !== null) {
        win.cancelAnimationFrame(chargeRaf);
        chargeRaf = null;
      }
      chargeState = null;
      treatFab.removeAttribute('data-charging');
      treatFab.style.removeProperty('--charge-deg');
      treatAim.hidden = true;
    }

    function releaseChargedTreat(power) {
      const rawPrefs = settings();
      const fabRect = treatFab.getBoundingClientRect();
      const { minX, maxRight } = bounds(lastBox);
      const rightEdge = maxRight - 20;
      const leftEdge = minX + 14;
      const p = Math.max(0.05, Math.min(1, power));
      const targetX = rightEdge - p * Math.max(20, rightEdge - leftEdge);
      stopCharge();
      dropTreat(rawPrefs.treatFood || 'random', targetX, {
        x: fabRect.left + fabRect.width / 2,
        y: fabRect.top + fabRect.height / 2,
        power: p,
      });
    }

    function stepCharge() {
      chargeRaf = null;
      if (!chargeState || disposed) return;
      const elapsed = Date.now() - chargeState.startedAt;
      const ratio = Math.min(1, elapsed / MAX_HOLD_MS);
      treatFab.style.setProperty('--charge-deg', Math.round(ratio * 360) + 'deg');
      const { floorY, minX, maxRight } = bounds(lastBox);
      const rightEdge = maxRight - 20;
      const leftEdge = minX + 14;
      const aimX = rightEdge - ratio * Math.max(20, rightEdge - leftEdge);
      treatAim.hidden = false;
      treatAim.style.left = Math.round(aimX) + 'px';
      treatAim.style.top = Math.round(floorY) + 'px';
      if (ratio >= 1) return;
      chargeRaf = win.requestAnimationFrame(stepCharge);
    }

    treatFab.addEventListener('pointerdown', event => {
      if (event.button !== 0 || chargeState) return;
      event.stopPropagation();
      awaken();
      chargeState = { id: event.pointerId, startedAt: Date.now() };
      treatFab.setAttribute('data-charging', '');
      treatFab.setPointerCapture?.(event.pointerId);
      chargeRaf = win.requestAnimationFrame(stepCharge);
    }, { signal });

    function finishCharge(event, canceled = false) {
      if (!chargeState || chargeState.id !== event.pointerId) return;
      const elapsed = Date.now() - chargeState.startedAt;
      if (treatFab.hasPointerCapture?.(event.pointerId)) treatFab.releasePointerCapture(event.pointerId);
      if (canceled) {
        stopCharge();
        return;
      }
      const power = elapsed < 110 ? (0.18 + Math.random() * 0.22) : Math.min(1, elapsed / MAX_HOLD_MS);
      releaseChargedTreat(power);
    }
    treatFab.addEventListener('pointerup', event => finishCharge(event, false), { signal });
    treatFab.addEventListener('pointercancel', event => finishCharge(event, true), { signal });
    treatFab.addEventListener('lostpointercapture', event => finishCharge(event, false), { signal });

    function removeTreat(treat) {
      const idx = treats.indexOf(treat);
      if (idx !== -1) treats.splice(idx, 1);
      win.clearTimeout(treat.expireTimer);
      treat.el.remove();
    }

    function clearTreats() {
      if (treatRaf !== null) {
        win.cancelAnimationFrame(treatRaf);
        treatRaf = null;
      }
      while (treats.length) removeTreat(treats[0]);
    }

    function eatTreat(eater, treat) {
      if (!treats.includes(treat)) return;
      const { x, y, chasers } = treat;
      removeTreat(treat);
      eater.vy = -7.2;
      eater.el.removeAttribute('data-pat');
      void eater.el.offsetWidth;
      eater.el.setAttribute('data-pat', '');
      showEmote(eater, winEmotes[Math.floor(Math.random() * winEmotes.length)]);
      spawnBubbleBurst(eater, 16, 2.2);
      spawnSparks(x, y - 10, 14, 68);
      startGravity();
      for (const other of chasers.keys()) {
        if (other === eater || !other.visible) continue;
        if (Math.random() < 0.72) {
          win.setTimeout(() => {
            if (!disposed && other.visible) {
              showEmote(other, missEmotes[Math.floor(Math.random() * missEmotes.length)]);
            }
          }, 90 + Math.round(Math.random() * 200));
        }
      }
    }

    function stepTreats() {
      treatRaf = null;
      if (disposed || !treats.length) return;
      const { floorY, minX, maxRight } = bounds(lastBox);
      let anyAirborne = false;
      for (const t of treats) {
        if (t.landed) {
          t.y = floorY;
          t.el.style.top = Math.round(t.y) + 'px';
          continue;
        }
        t.vy += 0.78;
        t.x += t.vx;
        t.y += t.vy;
        t.rot += t.vrot;
        if (t.x < minX + 14) { t.x = minX + 14; t.vx = Math.abs(t.vx) * 0.5; }
        if (t.x > maxRight - 14) { t.x = maxRight - 14; t.vx = -Math.abs(t.vx) * 0.5; }
        if (t.y >= floorY) {
          t.y = floorY;
          t.vx *= 0.48;
          if (Math.abs(t.vy) > 3.0) {
            t.vy = -t.vy * 0.38;
          } else {
            t.vy = 0;
            t.vx = 0;
            t.landed = true;
            t.el.style.transform = '';
            t.el.setAttribute('data-landed', '');
          }
        }
        t.el.style.left = Math.round(t.x) + 'px';
        t.el.style.top = Math.round(t.y) + 'px';
        if (!t.landed) {
          t.el.style.transform = `translate(-50%, -100%) rotate(${Math.round(t.rot)}deg)`;
          anyAirborne = true;
        }
      }
      if (anyAirborne) treatRaf = win.requestAnimationFrame(stepTreats);
    }

    function dropTreat(foodChoice = 'random', clientX = null, origin = null) {
      if (disposed || host.hidden) return;
      awaken();
      while (treats.length >= 5) removeTreat(treats[0]);
      const { floorY, minX, maxRight } = bounds(lastBox);
      const span = Math.max(40, (maxRight - minX) - 56);
      const targetX = Number.isFinite(clientX)
        ? Math.max(minX + 20, Math.min(maxRight - 20, clientX))
        : Math.round(minX + 28 + Math.random() * span);
      const key = foodEmoji[foodChoice] ? foodChoice : foodKeys[Math.floor(Math.random() * foodKeys.length)];
      const emoji = foodEmoji[key];
      if (foodChoice === 'random') treatEmojiNode.textContent = emoji;

      const el = doc.createElement('span');
      el.className = 'treat';
      el.textContent = emoji;
      const startX = origin ? origin.x : targetX + (Math.random() - 0.5) * 36;
      const startY = origin ? origin.y : Math.max(32, floorY - (110 + Math.random() * 50));
      const flightFrames = origin ? (22 + Math.round((origin.power || 0) * 8)) : 18;
      const vx = (targetX - startX) / flightFrames;
      const vy = origin ? -(8.5 + (origin.power || 0.2) * 4.8) : -(2 + Math.random() * 2.5);
      el.style.left = Math.round(startX) + 'px';
      el.style.top = Math.round(startY) + 'px';
      shadow.append(el);

      const visiblePets = pets.filter(p => p.visible);
      const shuffled = [...visiblePets].sort(() => Math.random() - 0.5);
      const chaserCount = Math.min(shuffled.length, 2 + Math.floor(Math.random() * 4));
      const chasers = new Map();
      const now = Date.now();
      for (const p of shuffled.slice(0, chaserCount)) {
        const delayMs = 80 + Math.round(Math.random() * 420);
        chasers.set(p, {
          readyAt: now + delayMs,
          alerted: false,
          speed: 2.6 + Math.random() * 3.2,
          hopChance: 0.08 + Math.random() * 0.14,
        });
      }

      const treat = {
        id: ++treatSeq, el, x: startX, y: startY, vx, vy,
        rot: 0, vrot: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 8),
        landed: false, chasers, expireTimer: null,
      };
      treat.expireTimer = win.setTimeout(() => {
        if (!treats.includes(treat)) return;
        const nearest = pets.filter(p => p.visible).sort((a, b) =>
          Math.abs((a.x + a.w / 2) - treat.x) - Math.abs((b.x + b.w / 2) - treat.x)
        )[0];
        if (nearest) eatTreat(nearest, treat);
        else removeTreat(treat);
      }, 6500);
      treats.push(treat);
      if (treatRaf === null) treatRaf = win.requestAnimationFrame(stepTreats);
    }

    walkTimer = win.setInterval(() => {
      if (disposed || doc.hidden || host.hidden || !lastBox) return;
      const visiblePets = pets.filter(p => p.visible);
      if (!visiblePets.length || visiblePets.some(p => p.dragging)) return;
      if (dozing && !treats.length) {
        visiblePets.forEach(p => p.el.removeAttribute('data-walk'));
        zzzTick = (zzzTick + 1) % 36;
        if (zzzTick === 0) {
          const sleeper = visiblePets[Math.floor(Math.random() * visiblePets.length)];
          showEmote(sleeper, 'Zzz');
        }
        return;
      }
      if (treats.length) {
        const { minX, maxRight } = bounds(lastBox);
        const now = Date.now();
        let movedTreat = false;
        const claimed = new Set();
        for (const treat of [...treats]) {
          for (const [item, state] of treat.chasers) {
            if (!item.visible || item.dragging || claimed.has(item)) continue;
            if (now < state.readyAt) continue;
            claimed.add(item);
            if (!state.alerted) {
              state.alerted = true;
              setFacing(item, treat.x - (item.x + item.w / 2));
              showEmote(item, alertEmotes[Math.floor(Math.random() * alertEmotes.length)]);
              if (Math.abs(item.vy) < 0.5) item.vy = -(4.2 + Math.random() * 2.4);
              startGravity();
            }
            const center = item.x + item.w / 2;
            const dist = treat.x - center;
            if (treat.landed && Math.abs(dist) < Math.max(18, item.w * 0.45)) {
              eatTreat(item, treat);
              break;
            }
            const jitter = (Math.random() - 0.5) * 0.9;
            const step = Math.sign(dist) * Math.min(Math.abs(dist), Math.max(1.4, state.speed + jitter));
            const nextX = Math.max(minX, Math.min(maxRight - item.w, item.x + step));
            if (Math.abs(nextX - item.x) > 0.2) {
              setFacing(item, nextX - item.x);
              item.el.setAttribute('data-walk', '');
              item.x = nextX;
              if (Math.abs(item.vy) < 0.4 && Math.random() < state.hopChance) {
                item.vy = -(3.4 + Math.random() * 2.4);
              }
              applyXY(item);
              movedTreat = true;
            }
          }
        }
        if (movedTreat) {
          resolveHorizontal(true);
          startGravity();
        }
        return;
      }
      moodTick = (moodTick + 1) % (isWorking ? 24 : 44);
      if (moodTick === 0) {
        const buddy = visiblePets[Math.floor(Math.random() * visiblePets.length)];
        showEmote(buddy, emotes[Math.floor(Math.random() * emotes.length)]);
      }
      if (settings().petWalk === false) {
        visiblePets.forEach(p => { if (Math.abs(p.vx) <= 0.35) p.el.removeAttribute('data-walk'); });
        return;
      }
      const { minX, maxRight } = bounds(lastBox);
      const gap = 4;
      const ordered = [...visiblePets].sort((a, b) => b.x - a.x);
      let moved = false;
      for (const item of ordered) {
        if (!item.walkEnabled) {
          if (Math.abs(item.vx) <= 0.35) item.el.removeAttribute('data-walk');
          continue;
        }
        let ceiling = maxRight - item.w;
        for (const other of ordered) {
          if (other === item) continue;
          const sameBand = Math.abs((item.y + item.h) - (other.y + other.h)) < 14;
          if (sameBand && other.x > item.x) {
            ceiling = Math.min(ceiling, other.x - item.w - gap);
          }
        }
        const speedScale = Math.max(0.5, Math.min(1.8, (Number(settings().petSpeed) || 100) / 100));
        const baseStep = isWorking && Math.random() < 0.25 ? (Math.random() < 0.5 ? -1.4 : 1.4) : 1.05;
        const step = baseStep * speedScale;
        const nextX = Math.max(minX, Math.min(ceiling, item.x + step));
        if (Math.abs(nextX - item.x) > 0.2) {
          setFacing(item, nextX - item.x);
          item.el.setAttribute('data-walk', '');
          item.x = nextX;
          applyXY(item);
          moved = true;
          if (step > 0 && item.x >= ceiling - 0.2) {
            const blocker = ordered.find(o => o !== item &&
              Math.abs((item.y + item.h) - (o.y + o.h)) < 14 &&
              Math.abs((item.x + item.w + gap) - o.x) < 2);
            if (blocker) reactCollision(item, blocker);
          }
        } else if (Math.abs(item.vx) <= 0.35) {
          item.el.removeAttribute('data-walk');
        }
      }
      if (moved) {
        resolveHorizontal(true);
        startGravity();
        saveStack();
      }
    }, 55);

    function startGravity() {
      if (rafId === null) rafId = win.requestAnimationFrame(stepGravity);
    }

    function updatePose() {
      host.setAttribute('data-state', isWorking ? 'working' : dozing ? 'sleep' : 'idle');
      host.toggleAttribute('data-paused', doc.hidden);
    }

    function awaken() {
      win.clearTimeout(idleTimer);
      dozing = false;
      if (!isWorking) {
        idleTimer = win.setTimeout(() => {
          dozing = true;
          updatePose();
        }, 22000);
      }
      updatePose();
    }

    function positionNextTo(box) {
      const tooSmall = !box || win.innerWidth < 360 || win.innerHeight < 235;
      if (host.hidden !== tooSmall) host.hidden = tooSmall;
      if (tooSmall) {
        treatFab.hidden = true;
        stopCharge();
        return;
      }
      lastBox = box;
      const { floorY, minX, maxRight } = bounds(box);
      const showFab = settings().petTreat !== false && pets.some(p => p.visible);
      treatFab.hidden = !showFab;
      if (showFab) {
        const roomRight = win.innerWidth - box.right;
        const fabLeft = roomRight >= 52
          ? Math.round(box.right + 10)
          : Math.max(12, Math.round(box.right - 34));
        const fabTop = roomRight >= 52
          ? Math.max(96, Math.min(win.innerHeight - 54, Math.round(floorY - 17)))
          : Math.max(96, Math.round(floorY - 38));
        treatFab.style.left = fabLeft + 'px';
        treatFab.style.top = fabTop + 'px';
      } else {
        stopCharge();
      }
      const anchorRight = box.right;
      for (const item of pets) {
        if (!item.visible || item.dragging) continue;
        const x = Math.max(minX, Math.min(anchorRight + item.rx, maxRight - item.w));
        const y = Math.max(8, Math.min(floorY - item.h - item.ry, floorY - item.h));
        item.x = x;
        item.y = y;
        applyXY(item);
      }
      startGravity();
    }

    for (const item of pets) {
      let drag = null;
      let disarmClick = false;
      item.el.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag) return;
        event.stopPropagation();
        disarmClick = false;
        item.dragging = true;
        item.vx = 0;
        item.vy = 0;
        item.el.setAttribute('data-dragging', '');
        drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, origX: item.x, origY: item.y, lastX: event.clientX, lastT: Date.now(), vx: 0 };
        item.el.setPointerCapture?.(drag.id);
        awaken();
      }, { signal });
      item.el.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        const now = Date.now();
        const dt = Math.max(8, now - drag.lastT);
        const moveDx = event.clientX - drag.lastX;
        drag.vx = Math.max(-14, Math.min(14, (moveDx / dt) * 16));
        drag.lastX = event.clientX;
        drag.lastT = now;
        if (!disarmClick && Math.abs(dx) + Math.abs(dy) < 4) return;
        disarmClick = true;
        if (Math.abs(moveDx) >= 2) setFacing(item, moveDx);
        const { floorY, minX, maxRight } = bounds(lastBox);
        item.x = Math.max(minX, Math.min(drag.origX + dx, maxRight - item.w));
        item.y = Math.max(8, Math.min(drag.origY + dy, floorY - item.h));
        applyXY(item);
        startGravity();
      }, { signal });
      function finishDrag(event) {
        if (drag?.id !== event.pointerId) return;
        const throwVx = disarmClick && Date.now() - drag.lastT < 90 ? drag.vx : 0;
        drag = null;
        item.dragging = false;
        item.vx = Math.abs(throwVx) > 1.2 ? throwVx : 0;
        item.el.removeAttribute('data-dragging');
        if (item.el.hasPointerCapture?.(event.pointerId)) item.el.releasePointerCapture(event.pointerId);
        if (disarmClick) startGravity();
      }
      item.el.addEventListener('pointerup', finishDrag, { signal });
      item.el.addEventListener('pointercancel', finishDrag, { signal });
      item.el.addEventListener('lostpointercapture', finishDrag, { signal });
      let lastClickAt = 0;
      let clickCombo = 0;
      item.el.addEventListener('click', event => {
        event.stopPropagation();
        if (disarmClick && event.detail !== 0) { disarmClick = false; return; }
        awaken();
        const now = Date.now();
        clickCombo = now - lastClickAt < 650 ? Math.min(10, clickCombo + 1) : 0;
        lastClickAt = now;
        item.el.removeAttribute('data-pat');
        void item.el.offsetWidth;
        item.el.setAttribute('data-pat', '');
        triggerPetClickFx(item, clickCombo);
      }, { signal });
      item.el.addEventListener('dblclick', event => {
        event.stopPropagation();
        awaken();
        for (let h = 0; h < 3; h += 1) {
          win.setTimeout(() => {
            if (disposed) return;
            item.el.removeAttribute('data-pat');
            void item.el.offsetWidth;
            item.el.setAttribute('data-pat', '');
            showEmote(item, '♥');
          }, h * 220);
        }
      }, { signal });
    }

    function triggerPat() {
      awaken();
      pets.filter(p => p.visible).forEach((item, index) => {
        win.setTimeout(() => {
          if (disposed) return;
          item.el.removeAttribute('data-pat');
          void item.el.offsetWidth;
          item.el.setAttribute('data-pat', '');
        }, index * 40);
      });
      win.clearTimeout(patTimer);
      patTimer = win.setTimeout(() => pets.forEach(item => item.el.removeAttribute('data-pat')), 720);
    }
    awaken();

    function applyPetPrefs(scalePct, petsMap) {
      const globalS = Math.max(0.7, Math.min(1.3, (Number(scalePct) || 100) / 100));
      for (const item of pets) {
        const cfg = petsMap?.[item.spec.id];
        item.visible = cfg?.visible !== false;
        item.walkEnabled = cfg?.walk !== false;
        item.name = (typeof cfg?.name === 'string' && cfg.name.trim()) ? cfg.name.trim() : item.spec.defaultName;
        const indS = Math.max(0.6, Math.min(1.6, (Number(cfg?.scale) || 100) / 100));
        item.w = Math.max(16, Math.round(item.spec.width * globalS * indS));
        item.h = Math.max(14, Math.round(item.spec.height * globalS * indS));
        item.el.hidden = !item.visible;
        item.el.style.width = item.w + 'px';
        item.el.style.height = item.h + 'px';
        item.el.title = `${item.name}（拖动可抛掷，双击冒爱心）`;
        item.el.setAttribute('aria-label', `${item.name}。可单独拖动或放到其他宠物上。`);
      }
    }

    function resetPositions() {
      try { win.localStorage.removeItem(positionKey); } catch {}
      let rightCursor = 14;
      for (let i = pets.length - 1; i >= 0; i -= 1) {
        const item = pets[i];
        if (!item.visible) continue;
        rightCursor += item.w + 6;
        item.rx = -rightCursor + 6;
        item.ry = 0;
        item.vx = 0;
        item.vy = 0;
      }
      if (lastBox) positionNextTo(lastBox);
      triggerPat();
    }

    function cheerAll() {
      triggerPat();
      const cheerEmotes = ['🎉', '✨', '♥', '★', '♪'];
      pets.filter(p => p.visible).forEach((item, idx) => {
        win.setTimeout(() => {
          if (disposed) return;
          showEmote(item, cheerEmotes[idx % cheerEmotes.length]);
        }, idx * 45);
      });
    }

    return {
      pat: triggerPat,
      cheer: cheerAll,
      dropTreat,
      reset: resetPositions,
      sync(working, box, scalePct, petsMap) {
        applyPetPrefs(scalePct, petsMap);
        if (isWorking !== working) {
          const wasSleeping = dozing;
          isWorking = working;
          awaken();
          if (working && wasSleeping) {
            triggerPat();
            pets.forEach(item => showEmote(item, '!'));
          }
        }
        host.toggleAttribute('data-paused', doc.hidden);
        positionNextTo(box);
      },
      dispose() {
        controller.abort();
        stopCharge();
        clearTreats();
        if (rafId !== null) win.cancelAnimationFrame(rafId);
        win.clearInterval(walkTimer);
        win.clearTimeout(idleTimer);
        win.clearTimeout(patTimer);
        pets.forEach(item => { win.clearTimeout(item.bumpTimer); win.clearTimeout(item.landTimer); win.clearTimeout(item.turnTimer); win.clearTimeout(item.spinTimer); });
        host.remove();
      },
    };
  }

  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');

  // 1. Weather particle canvas & cyber scanline overlay
  const weatherCanvas = doc.createElement('canvas');
  weatherCanvas.id = 'arclight-codex-weather';
  weatherCanvas.setAttribute('aria-hidden', 'true');
  weatherCanvas.hidden = true;
  doc.body.append(weatherCanvas);

  const cyberScan = doc.createElement('div');
  cyberScan.id = 'arclight-codex-cyber-scan';
  cyberScan.setAttribute('aria-hidden', 'true');
  cyberScan.hidden = true;
  doc.body.append(cyberScan);

  const weatherCtx = weatherCanvas.getContext('2d');
  let weatherParticles = [];
  let weatherRaf = null;
  let weatherRunning = false;
  let currentWeatherType = 'snow';
  let currentWeatherDensity = 28;
  let currentWeatherSpeed = 1;
  let currentWeatherSize = 1;

  const themeWeatherMap = {
    arclight: 'shockwave',
    obsidian: 'meteor',
    warm: 'embers',
    aurora: 'comets',
    forest: 'fireflies',
    cyberpunk: 'cyber',
    abyss: 'bubbles',
    sunsetDark: 'fireworks',
    oled: 'cyberpulse',
    matrix: 'matrix',
    vaporwave: 'confetti',
    crimson: 'embers',
    goldnoir: 'golddust',
    magma: 'embers',
    quantum: 'starlight',
    bladeRunner: 'rain',
    glacierDark: 'snow',
    ronin: 'sakura',
    xmasNight: 'xmasLights',
    fireplace: 'xmasGifts',
    xmasSnow: 'snowflake',
    winterPine: 'blizzard',
    skyArc: 'comets',
    sunset: 'colorpetals',
    sakura: 'sakura',
    matcha: 'fireflies',
    lavender: 'colorpetals',
    mint: 'bubbles',
    amber: 'leaves',
    lemon: 'bubbles',
    ocean: 'bubbles',
    peachplum: 'confetti',
    paper: 'leaves',
    crystal: 'snow',
    alabaster: 'golddust',
    monet: 'colorpetals',
    grapefruit: 'confetti',
    celadon: 'rain',
    roseCloud: 'sakura',
    titanium: 'starlight',
  };

  function resolveWeatherType(mode) {
    if (mode && mode !== 'auto') return mode;
    const pal = root.getAttribute('data-arclight-codex-palette') || '';
    return themeWeatherMap[pal] || 'snow';
  }

  function resizeWeatherCanvas() {
    const dpr = Math.min(2, win.devicePixelRatio || 1);
    const w = win.innerWidth;
    const h = win.innerHeight;
    if (weatherCanvas.width !== Math.round(w * dpr) || weatherCanvas.height !== Math.round(h * dpr)) {
      weatherCanvas.width = Math.round(w * dpr);
      weatherCanvas.height = Math.round(h * dpr);
      weatherCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function seedWeather(count) {
    const w = win.innerWidth || 1200;
    const h = win.innerHeight || 800;
    const chars = '01アイウエオカキクケコ∑∆Ω';
    const glyphs = '01✦∑∆λ#';
    while (weatherParticles.length < count) {
      weatherParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.7,
        vy: 0.7 + Math.random() * 1.4,
        r: 2.2 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.04,
        ch: chars[Math.floor(Math.random() * chars.length)],
        gch: glyphs[Math.floor(Math.random() * glyphs.length)],
        alpha: 0.35 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random(),
        colorIdx: Math.floor(Math.random() * 8),
        life: Math.random(),
        cx: Math.random() * w,
        cy: Math.random() * h * 0.65,
        ang: Math.random() * Math.PI * 2,
      });
    }
    if (weatherParticles.length > count) weatherParticles.length = count;
  }

  function stepWeather() {
    weatherRaf = null;
    if (!weatherRunning || disposed || doc.hidden || !weatherCtx) return;
    resizeWeatherCanvas();
    const w = win.innerWidth;
    const h = win.innerHeight;
    weatherCtx.clearRect(0, 0, w, h);
    const spd = currentWeatherSpeed;
    const sz = currentWeatherSize;
    const isDark = root.getAttribute('data-arclight-codex-scheme') === 'dark';
    const t = Date.now() * 0.0022;

    for (const p of weatherParticles) {
      const pr = p.r * sz;
      if (spd > 0) {
        p.phase += 0.03 * spd;
        if (currentWeatherType === 'embers' || currentWeatherType === 'bubbles') {
          p.x += (p.vx + Math.sin(p.phase) * 0.38) * spd;
          p.y -= (0.65 + p.r * 0.14) * spd;
          if (p.y < -20) { p.y = h + 16; p.x = Math.random() * w; }
        } else if (currentWeatherType === 'fireflies') {
          p.x += (p.vx * 0.8 + Math.cos(p.phase * 0.7) * 0.45) * spd;
          p.y += (Math.sin(p.phase) * 0.42) * spd;
          if (p.y < -18) p.y = h + 14;
          if (p.y > h + 18) p.y = -14;
        } else if (currentWeatherType === 'meteor' || currentWeatherType === 'comets') {
          const mSpd = (4.8 + p.r * 0.9) * spd;
          p.x -= mSpd * 0.88;
          p.y += mSpd * 0.52;
          if (p.y > h + 60 || p.x < -80) {
            if (Math.random() < 0.55) { p.x = Math.random() * w * 1.15; p.y = -30; }
            else { p.x = w + 40; p.y = Math.random() * h * 0.65; }
          }
        } else if (currentWeatherType === 'fireworks') {
          p.life += 0.012 * spd;
          if (p.life >= 1) {
            p.life = 0;
            p.cx = w * (0.12 + Math.random() * 0.76);
            p.cy = h * (0.12 + Math.random() * 0.52);
            p.ang = Math.random() * Math.PI * 2;
            p.colorIdx = Math.floor(Math.random() * cheerColors.length);
          }
          const dist = p.life * (55 + p.r * 16) * sz;
          p.x = p.cx + Math.cos(p.ang) * dist;
          p.y = p.cy + Math.sin(p.ang) * dist + p.life * p.life * 26 * sz;
        } else if (currentWeatherType === 'shockwave') {
          p.life += 0.008 * spd;
          if (p.life >= 1) {
            p.life = 0;
            p.cx = w * (0.15 + Math.random() * 0.7);
            p.cy = h * (0.2 + Math.random() * 0.6);
            p.colorIdx = Math.floor(Math.random() * 3);
          }
        } else if (currentWeatherType === 'cyberpulse') {
          p.x += p.vx * 0.45 * spd;
          p.y -= (0.85 + p.r * 0.16) * spd;
          p.rot += p.vrot * 0.5 * spd;
          if (p.y < -20) { p.y = h + 16; p.x = Math.random() * w; }
        } else if (currentWeatherType === 'rain') {
          p.x -= 0.75 * spd;
          p.y += (6.5 + p.r * 0.7) * spd;
          if (p.y > h + 18) { p.y = -20; p.x = Math.random() * (w + 60); }
        } else if (currentWeatherType === 'blizzard') {
          p.x -= (2.8 + p.r * 0.35) * spd;
          p.y += (2.4 + p.r * 0.4) * spd;
          if (p.y > h + 20 || p.x < -30) {
            if (Math.random() < 0.6) { p.x = Math.random() * w * 1.25; p.y = -15; }
            else { p.x = w + 20; p.y = Math.random() * h * 0.8; }
          }
        } else if (currentWeatherType === 'xmasLights') {
          p.x += Math.sin(p.phase * 0.6) * 0.25 * spd;
          p.y += Math.cos(p.phase * 0.5) * 0.2 * spd;
        } else if (currentWeatherType === 'starlight') {
          p.x += p.vx * 0.14 * spd;
          p.y += p.vy * 0.12 * spd;
          if (p.y > h + 14) { p.y = -10; p.x = Math.random() * w; }
        } else {
          p.x += (p.vx + (currentWeatherType === 'leaves' ? Math.sin(p.phase) * 0.55 : 0)) * spd;
          p.y += p.vy * spd;
          p.rot += p.vrot * spd;
          if (p.y > h + 18) { p.y = -14; p.x = Math.random() * w; }
        }
        if (p.x < -80) p.x = w + 18;
        if (p.x > w + 80) p.x = -18;
      }

      if (currentWeatherType === 'sakura') {
        weatherCtx.save();
        weatherCtx.translate(p.x, p.y);
        weatherCtx.rotate(p.rot);
        weatherCtx.fillStyle = `rgba(244, 152, 184, ${p.alpha.toFixed(2)})`;
        weatherCtx.beginPath();
        weatherCtx.ellipse(0, 0, pr * 1.3, pr * 0.65, 0, 0, Math.PI * 2);
        weatherCtx.fill();
        weatherCtx.restore();
      } else if (currentWeatherType === 'snowflake') {
        const arm = pr * 1.45;
        weatherCtx.save();
        weatherCtx.translate(p.x, p.y);
        weatherCtx.rotate(p.rot);
        weatherCtx.strokeStyle = isDark ? `rgba(235, 248, 255, ${p.alpha.toFixed(2)})` : `rgba(56, 152, 216, ${p.alpha.toFixed(2)})`;
        weatherCtx.lineWidth = Math.max(1, arm * 0.16);
        weatherCtx.lineCap = 'round';
        for (let k = 0; k < 6; k += 1) {
          weatherCtx.rotate(Math.PI / 3);
          weatherCtx.beginPath();
          weatherCtx.moveTo(0, 0);
          weatherCtx.lineTo(0, -arm);
          weatherCtx.moveTo(0, -arm * 0.55);
          weatherCtx.lineTo(-arm * 0.28, -arm * 0.78);
          weatherCtx.moveTo(0, -arm * 0.55);
          weatherCtx.lineTo(arm * 0.28, -arm * 0.78);
          weatherCtx.stroke();
        }
        weatherCtx.restore();
      } else if (currentWeatherType === 'blizzard') {
        weatherCtx.strokeStyle = isDark ? `rgba(240, 249, 255, ${(p.alpha * 0.85).toFixed(2)})` : `rgba(71, 150, 204, ${(p.alpha * 0.8).toFixed(2)})`;
        weatherCtx.lineWidth = Math.max(1, pr * 0.28);
        weatherCtx.lineCap = 'round';
        weatherCtx.beginPath();
        weatherCtx.moveTo(p.x, p.y);
        weatherCtx.lineTo(p.x + pr * 2.2, p.y - pr * 1.6);
        weatherCtx.stroke();
      } else if (currentWeatherType === 'xmasLights') {
        const bulbColors = ['239, 68, 68', '16, 185, 129', '250, 204, 21', '56, 189, 248'];
        const rgb = bulbColors[p.colorIdx % bulbColors.length];
        const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t + p.phase * 2), 2);
        const rad = pr * 2.4;
        const g = weatherCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, `rgba(${rgb}, ${(pulse * 0.92).toFixed(2)})`);
        g.addColorStop(0.45, `rgba(${rgb}, ${(pulse * 0.36).toFixed(2)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        weatherCtx.fillStyle = g;
        weatherCtx.beginPath();
        weatherCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        weatherCtx.fill();
      } else if (currentWeatherType === 'xmasGifts') {
        const xmasIcons = ['🎄', '🎁', '🔔', '⭐', '🦌', '❄️'];
        weatherCtx.save();
        weatherCtx.translate(p.x, p.y);
        weatherCtx.rotate(Math.sin(p.phase) * 0.28);
        weatherCtx.globalAlpha = Math.min(1, p.alpha + 0.2);
        weatherCtx.font = `${Math.round((11 + p.r * 1.25) * sz)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        weatherCtx.textAlign = 'center';
        weatherCtx.textBaseline = 'middle';
        weatherCtx.fillText(xmasIcons[p.colorIdx % xmasIcons.length], 0, 0);
        weatherCtx.restore();
      } else if (currentWeatherType === 'matrix') {
        weatherCtx.fillStyle = `rgba(34, 197, 94, ${(p.alpha * 0.95).toFixed(2)})`;
        weatherCtx.font = `${Math.round((10 + p.r) * sz)}px ui-monospace, SFMono-Regular, monospace`;
        weatherCtx.fillText(p.ch, p.x, p.y);
      } else if (currentWeatherType === 'cyber') {
        weatherCtx.fillStyle = p.r > 4.5
          ? `rgba(0, 240, 255, ${(p.alpha * 0.72).toFixed(2)})`
          : `rgba(255, 46, 147, ${(p.alpha * 0.68).toFixed(2)})`;
        weatherCtx.fillRect(p.x, p.y, Math.max(1.2, 1.8 * sz), (12 + p.r * 2.2) * sz);
      } else if (currentWeatherType === 'meteor') {
        const len = (34 + p.r * 9) * sz;
        const gx = p.x + len * 0.88;
        const gy = p.y - len * 0.52;
        const grad = weatherCtx.createLinearGradient(p.x, p.y, gx, gy);
        const headColor = p.hue > 0.5 ? '0, 240, 255' : '192, 132, 252';
        grad.addColorStop(0, `rgba(255, 255, 255, ${(p.alpha * 0.95).toFixed(2)})`);
        grad.addColorStop(0.3, `rgba(${headColor}, ${(p.alpha * 0.65).toFixed(2)})`);
        grad.addColorStop(1, `rgba(${headColor}, 0)`);
        weatherCtx.strokeStyle = grad;
        weatherCtx.lineWidth = Math.max(1, (p.r > 5 ? 2.2 : 1.3) * sz);
        weatherCtx.lineCap = 'round';
        weatherCtx.beginPath();
        weatherCtx.moveTo(p.x, p.y);
        weatherCtx.lineTo(gx, gy);
        weatherCtx.stroke();
      } else if (currentWeatherType === 'embers') {
        const flicker = 0.45 + 0.55 * Math.abs(Math.sin(t + p.phase * 2));
        const rgb = p.hue > 0.45 ? '255, 110, 40' : '251, 191, 36';
        weatherCtx.fillStyle = `rgba(${rgb}, ${(p.alpha * flicker).toFixed(2)})`;
        weatherCtx.beginPath();
        weatherCtx.arc(p.x, p.y, pr * 0.44, 0, Math.PI * 2);
        weatherCtx.fill();
      } else if (currentWeatherType === 'fireflies') {
        const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t + p.phase * 2), 2);
        const rgb = p.hue > 0.35 ? '190, 242, 100' : '94, 234, 212';
        const rad = pr * 1.45;
        const glow = weatherCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        glow.addColorStop(0, `rgba(255, 255, 220, ${(p.alpha * pulse).toFixed(2)})`);
        glow.addColorStop(0.45, `rgba(${rgb}, ${(p.alpha * pulse * 0.6).toFixed(2)})`);
        glow.addColorStop(1, `rgba(${rgb}, 0)`);
        weatherCtx.fillStyle = glow;
        weatherCtx.beginPath();
        weatherCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        weatherCtx.fill();
      } else if (currentWeatherType === 'bubbles') {
        const rad = pr * 1.05;
        weatherCtx.strokeStyle = isDark
          ? `rgba(125, 211, 252, ${(p.alpha * 0.75).toFixed(2)})`
          : `rgba(14, 165, 233, ${(p.alpha * 0.52).toFixed(2)})`;
        weatherCtx.lineWidth = 1;
        weatherCtx.beginPath();
        weatherCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        weatherCtx.stroke();
        weatherCtx.fillStyle = `rgba(255, 255, 255, ${(p.alpha * 0.75).toFixed(2)})`;
        weatherCtx.beginPath();
        weatherCtx.arc(p.x - rad * 0.34, p.y - rad * 0.34, Math.max(0.8, rad * 0.24), 0, Math.PI * 2);
        weatherCtx.fill();
      } else if (currentWeatherType === 'leaves') {
        weatherCtx.save();
        weatherCtx.translate(p.x, p.y);
        weatherCtx.rotate(p.rot);
        weatherCtx.fillStyle = p.hue > 0.5
          ? `rgba(234, 88, 12, ${(p.alpha * 0.85).toFixed(2)})`
          : `rgba(245, 158, 11, ${(p.alpha * 0.85).toFixed(2)})`;
        weatherCtx.beginPath();
        weatherCtx.moveTo(0, -pr * 1.1);
        weatherCtx.quadraticCurveTo(pr * 0.9, 0, 0, pr * 1.1);
        weatherCtx.quadraticCurveTo(-pr * 0.9, 0, 0, -pr * 1.1);
        weatherCtx.fill();
        weatherCtx.restore();
      } else if (currentWeatherType === 'rain') {
        weatherCtx.strokeStyle = p.hue > 0.5
          ? `rgba(56, 189, 248, ${(p.alpha * 0.65).toFixed(2)})`
          : `rgba(192, 132, 252, ${(p.alpha * 0.58).toFixed(2)})`;
        weatherCtx.lineWidth = Math.max(0.9, 1.1 * sz);
        weatherCtx.beginPath();
        weatherCtx.moveTo(p.x, p.y);
        weatherCtx.lineTo(p.x - 1.6 * sz, p.y + (12 + p.r * 1.8) * sz);
        weatherCtx.stroke();
      } else if (currentWeatherType === 'golddust') {
        const shimmer = 0.4 + 0.6 * Math.abs(Math.sin(t + p.phase * 2));
        weatherCtx.save();
        weatherCtx.translate(p.x, p.y);
        weatherCtx.rotate(p.rot);
        weatherCtx.fillStyle = `rgba(250, 204, 21, ${(p.alpha * shimmer).toFixed(2)})`;
        const s = pr * 0.65;
        weatherCtx.fillRect(-s / 2, -s / 2, s, s);
        weatherCtx.restore();
      } else if (currentWeatherType === 'starlight') {
        const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t + p.phase * 1.6));
        const s = pr * 1.15;
        weatherCtx.fillStyle = isDark
          ? `rgba(224, 242, 254, ${(p.alpha * twinkle).toFixed(2)})`
          : `rgba(56, 189, 248, ${(p.alpha * twinkle * 0.8).toFixed(2)})`;
        weatherCtx.beginPath();
        weatherCtx.moveTo(p.x, p.y - s);
        weatherCtx.lineTo(p.x + s * 0.22, p.y - s * 0.22);
        weatherCtx.lineTo(p.x + s, p.y);
        weatherCtx.lineTo(p.x + s * 0.22, p.y + s * 0.22);
        weatherCtx.lineTo(p.x, p.y + s);
        weatherCtx.lineTo(p.x - s * 0.22, p.y + s * 0.22);
        weatherCtx.lineTo(p.x - s, p.y);
        weatherCtx.lineTo(p.x - s * 0.22, p.y - s * 0.22);
        weatherCtx.closePath();
        weatherCtx.fill();
      } else if (currentWeatherType === 'confetti') {
        weatherCtx.save();
        weatherCtx.globalAlpha = Math.min(1, p.alpha + 0.25);
        weatherCtx.translate(p.x, p.y);
        weatherCtx.rotate(p.rot);
        weatherCtx.scale(1, Math.max(0.22, Math.abs(Math.cos(p.phase * 1.8))));
        weatherCtx.fillStyle = cheerColors[p.colorIdx % cheerColors.length];
        const cw = pr * 1.7;
        const ch = pr * 0.85;
        weatherCtx.fillRect(-cw / 2, -ch / 2, cw, ch);
        weatherCtx.restore();
      } else if (currentWeatherType === 'fireworks') {
        const fade = p.life < 0.7 ? 1 : Math.max(0, 1 - (p.life - 0.7) / 0.3);
        weatherCtx.save();
        weatherCtx.globalAlpha = Math.max(0, p.alpha * fade);
        weatherCtx.fillStyle = cheerColors[p.colorIdx % cheerColors.length];
        weatherCtx.beginPath();
        weatherCtx.arc(p.x, p.y, Math.max(1.2, pr * 0.45), 0, Math.PI * 2);
        weatherCtx.fill();
        weatherCtx.restore();
      } else if (currentWeatherType === 'shockwave') {
        const ringCols = ['#00F0FF', '#8B5CF6', '#FF2E93'];
        const ease = 1 - Math.pow(1 - p.life, 3);
        const rad = (6 + ease * (70 + p.r * 22)) * sz;
        weatherCtx.save();
        weatherCtx.globalAlpha = Math.max(0, (1 - p.life) * 0.55);
        weatherCtx.strokeStyle = ringCols[p.colorIdx % 3];
        weatherCtx.lineWidth = Math.max(1, 2.2 * sz * (1 - p.life * 0.6));
        weatherCtx.beginPath();
        weatherCtx.arc(p.cx, p.cy, rad, 0, Math.PI * 2);
        weatherCtx.stroke();
        weatherCtx.restore();
      } else if (currentWeatherType === 'comets') {
        const len = (28 + p.r * 8) * sz;
        const gx = p.x + len * 0.88;
        const gy = p.y - len * 0.52;
        const col = cheerColors[p.colorIdx % cheerColors.length];
        const grad = weatherCtx.createLinearGradient(p.x, p.y, gx, gy);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.35, col);
        grad.addColorStop(1, 'transparent');
        weatherCtx.save();
        weatherCtx.globalAlpha = Math.min(1, p.alpha + 0.15);
        weatherCtx.strokeStyle = grad;
        weatherCtx.lineWidth = Math.max(1.2, pr * 0.36);
        weatherCtx.lineCap = 'round';
        weatherCtx.beginPath();
        weatherCtx.moveTo(p.x, p.y);
        weatherCtx.lineTo(gx, gy);
        weatherCtx.stroke();
        weatherCtx.restore();
      } else if (currentWeatherType === 'colorpetals') {
        const petalCols = ['#F472B6', '#F9A8D4', '#C084FC', '#FDE68A', '#FB7185', '#FFFFFF'];
        weatherCtx.save();
        weatherCtx.globalAlpha = Math.min(1, p.alpha + 0.15);
        weatherCtx.translate(p.x, p.y);
        weatherCtx.rotate(p.rot);
        weatherCtx.fillStyle = petalCols[p.colorIdx % petalCols.length];
        weatherCtx.beginPath();
        weatherCtx.ellipse(0, 0, pr * 1.35, pr * 0.68, 0, 0, Math.PI * 2);
        weatherCtx.fill();
        weatherCtx.restore();
      } else if (currentWeatherType === 'cyberpulse') {
        const cyberCols = ['#00F0FF', '#22C55E', '#FF2E93', '#A855F7', '#38BDF8'];
        weatherCtx.save();
        weatherCtx.globalAlpha = Math.min(1, p.alpha + 0.15);
        weatherCtx.fillStyle = cyberCols[p.colorIdx % cyberCols.length];
        weatherCtx.font = `700 ${Math.round((11 + p.r * 1.1) * sz)}px ui-monospace, SFMono-Regular, monospace`;
        weatherCtx.fillText(p.gch, p.x, p.y);
        weatherCtx.restore();
      } else {
        weatherCtx.fillStyle = isDark
          ? `rgba(226, 238, 255, ${(p.alpha * 0.85).toFixed(2)})`
          : `rgba(120, 170, 235, ${(p.alpha * 0.55).toFixed(2)})`;
        weatherCtx.beginPath();
        weatherCtx.arc(p.x, p.y, pr * 0.52, 0, Math.PI * 2);
        weatherCtx.fill();
      }
    }
    weatherRaf = win.requestAnimationFrame(stepWeather);
  }

  function syncWeather(rawPrefs, enabled) {
    const active = Boolean(enabled && rawPrefs.weather && !reducedMotion.matches && !doc.hidden);
    currentWeatherType = resolveWeatherType(rawPrefs.weatherMode);
    currentWeatherDensity = Math.max(0, Math.min(300, Number(rawPrefs.weatherDensity ?? 100)));
    const rawSpd = Number.isFinite(rawPrefs.weatherSpeed) ? rawPrefs.weatherSpeed : 5;
    currentWeatherSpeed = Math.max(0, Math.min(1.8, (rawSpd / 55)));
    currentWeatherSize = Math.max(0, Math.min(3.0, (Number(rawPrefs.weatherSize ?? 50)) / 100));
    const showWeather = active && currentWeatherDensity > 0 && currentWeatherSize > 0;
    weatherCanvas.hidden = !showWeather;
    cyberScan.hidden = !(showWeather && currentWeatherType === 'cyber');
    if (showWeather) {
      seedWeather(currentWeatherDensity);
      if (!weatherRunning) {
        weatherRunning = true;
        weatherRaf = win.requestAnimationFrame(stepWeather);
      }
    } else {
      weatherRunning = false;
      if (weatherRaf !== null) {
        win.cancelAnimationFrame(weatherRaf);
        weatherRaf = null;
      }
    }
  }

  // 2. Shared FX overlay for typing sparks, click ripples, and reply celebration confetti
  const fxLayer = doc.createElement('div');
  fxLayer.id = 'arclight-codex-fx-layer';
  fxLayer.setAttribute('aria-hidden', 'true');
  doc.body.append(fxLayer);

  const sparkColors = ['#00F0FF', '#FF2E93', '#BAA4FC', '#FBBF24', '#34D399', '#FB7185'];

  function spawnSparks(x, y, count = 4, spread = 48, sizeScale = 1) {
    if (disposed || reducedMotion.matches || count <= 0 || sizeScale <= 0) return;
    const cap = 420;
    while (fxLayer.childElementCount > cap) fxLayer.firstElementChild?.remove();
    const px = Math.max(1.5, Math.round(5 * sizeScale * 10) / 10);
    for (let i = 0; i < count; i += 1) {
      const s = doc.createElement('span');
      s.className = 'arclight-fx-spark';
      const color = sparkColors[Math.floor(Math.random() * sparkColors.length)];
      const dx = Math.round((Math.random() - 0.5) * spread * 2);
      const dy = -Math.round(14 + Math.random() * spread);
      const dur = Math.round(440 + Math.random() * 240);
      s.style.left = Math.round(x) + 'px';
      s.style.top = Math.round(y) + 'px';
      s.style.width = px + 'px';
      s.style.height = px + 'px';
      s.style.color = color;
      s.style.background = color;
      s.style.setProperty('--dx', dx + 'px');
      s.style.setProperty('--dy', dy + 'px');
      s.style.setProperty('--s-dur', dur + 'ms');
      fxLayer.append(s);
      win.setTimeout(() => s.remove(), dur + 40);
    }
  }

  function spawnRipple(x, y, size = 56) {
    if (disposed || reducedMotion.matches || size <= 0) return;
    const el = doc.createElement('span');
    el.className = 'arclight-fx-ripple';
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    fxLayer.append(el);
    win.setTimeout(() => el.remove(), 660);
  }

  const cheerCanvas = doc.createElement('canvas');
  cheerCanvas.id = 'arclight-codex-cheer-canvas';
  cheerCanvas.setAttribute('aria-hidden', 'true');
  cheerCanvas.hidden = true;
  doc.body.append(cheerCanvas);
  const cheerCtx = cheerCanvas.getContext('2d');
  const cheerColors = ['#00F0FF', '#FF2E93', '#BAA4FC', '#FBBF24', '#34D399', '#FB7185', '#38BDF8', '#FFFFFF'];
  const cheerAllStyles = ['confetti', 'fireworks', 'shockwave', 'bubbles', 'comets', 'petals', 'cyber'];
  let lastRandomCheer = null;
  let cheerParticles = [];
  let cheerRings = [];
  let cheerRaf = null;

  function stepCheer() {
    cheerRaf = null;
    if (disposed || !cheerCtx || (!cheerParticles.length && !cheerRings.length)) {
      cheerCanvas.hidden = true;
      return;
    }
    const dpr = Math.min(2, win.devicePixelRatio || 1);
    const w = win.innerWidth;
    const h = win.innerHeight;
    if (cheerCanvas.width !== Math.round(w * dpr) || cheerCanvas.height !== Math.round(h * dpr)) {
      cheerCanvas.width = Math.round(w * dpr);
      cheerCanvas.height = Math.round(h * dpr);
      cheerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    cheerCtx.clearRect(0, 0, w, h);
    const now = Date.now();

    const nextRings = [];
    for (const r of cheerRings) {
      const age = now - r.born;
      if (age < 0) { nextRings.push(r); continue; }
      if (age >= r.life) continue;
      const t = age / r.life;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = r.r0 + (r.r1 - r.r0) * ease;
      cheerCtx.save();
      cheerCtx.globalAlpha = Math.max(0, (1 - t) * 0.85);
      cheerCtx.strokeStyle = r.color;
      cheerCtx.lineWidth = Math.max(1, r.lw * (1 - t * 0.7));
      cheerCtx.beginPath();
      cheerCtx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      cheerCtx.stroke();
      cheerCtx.restore();
      nextRings.push(r);
    }
    cheerRings = nextRings;

    const next = [];
    for (const p of cheerParticles) {
      const age = now - p.born;
      if (age < 0) { next.push(p); continue; }
      if (age >= p.life) continue;
      const t = age / p.life;
      p.vy += p.g;
      p.vx *= p.drag ?? 0.985;
      p.vy *= p.drag ?? 0.99;
      if (p.sway) p.vx += Math.sin(age * 0.008 + p.tilt) * p.sway;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.tilt += p.vtilt;
      const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
      cheerCtx.save();
      cheerCtx.globalAlpha = alpha;
      cheerCtx.translate(p.x, p.y);
      cheerCtx.rotate(p.rot);
      cheerCtx.fillStyle = p.color;
      if (p.kind === 'star') {
        const s = p.size * 0.9;
        cheerCtx.beginPath();
        cheerCtx.moveTo(0, -s);
        cheerCtx.lineTo(s * 0.25, -s * 0.25);
        cheerCtx.lineTo(s, 0);
        cheerCtx.lineTo(s * 0.25, s * 0.25);
        cheerCtx.lineTo(0, s);
        cheerCtx.lineTo(-s * 0.25, s * 0.25);
        cheerCtx.lineTo(-s, 0);
        cheerCtx.lineTo(-s * 0.25, -s * 0.25);
        cheerCtx.closePath();
        cheerCtx.fill();
      } else if (p.kind === 'spark') {
        cheerCtx.beginPath();
        cheerCtx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
        cheerCtx.fill();
      } else if (p.kind === 'bubble') {
        const r = p.size * 0.85;
        cheerCtx.strokeStyle = p.color;
        cheerCtx.lineWidth = 1.25;
        cheerCtx.beginPath();
        cheerCtx.arc(0, 0, r, 0, Math.PI * 2);
        cheerCtx.stroke();
        cheerCtx.fillStyle = 'rgba(255,255,255,0.78)';
        cheerCtx.beginPath();
        cheerCtx.arc(-r * 0.34, -r * 0.34, Math.max(1, r * 0.22), 0, Math.PI * 2);
        cheerCtx.fill();
      } else if (p.kind === 'comet') {
        const len = p.size * 5.2;
        const speed = Math.hypot(p.vx, p.vy) || 1;
        const tx = -(p.vx / speed) * len;
        const ty = -(p.vy / speed) * len;
        cheerCtx.rotate(-p.rot);
        const grad = cheerCtx.createLinearGradient(0, 0, tx, ty);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.35, p.color);
        grad.addColorStop(1, 'transparent');
        cheerCtx.strokeStyle = grad;
        cheerCtx.lineWidth = Math.max(1.4, p.size * 0.28);
        cheerCtx.lineCap = 'round';
        cheerCtx.beginPath();
        cheerCtx.moveTo(0, 0);
        cheerCtx.lineTo(tx, ty);
        cheerCtx.stroke();
      } else if (p.kind === 'petal') {
        cheerCtx.beginPath();
        cheerCtx.ellipse(0, 0, p.size * 0.85, p.size * 0.44, 0, 0, Math.PI * 2);
        cheerCtx.fill();
      } else if (p.kind === 'glyph') {
        cheerCtx.font = `700 ${Math.round(p.size * 1.35)}px ui-monospace, SFMono-Regular, monospace`;
        cheerCtx.fillText(p.ch || '1', 0, 0);
      } else {
        const flipY = Math.cos(p.tilt);
        cheerCtx.scale(1, Math.abs(flipY) < 0.2 ? 0.2 : flipY);
        cheerCtx.fillRect(-p.size * 0.65, -p.size * 0.35, p.size * 1.3, p.size * 0.7);
      }
      cheerCtx.restore();
      next.push(p);
    }
    cheerParticles = next;
    if (cheerParticles.length || cheerRings.length) {
      cheerRaf = win.requestAnimationFrame(stepCheer);
    } else {
      cheerCtx.clearRect(0, 0, w, h);
      cheerCanvas.hidden = true;
    }
  }

  function celebrate() {
    if (disposed || reducedMotion.matches) return;
    const rawPrefs = settings();
    if (rawPrefs.enabled === false) return;
    const count = Math.max(0, Math.min(500, Number(rawPrefs.cheerIntensity ?? 200)));
    const sizeScale = Math.max(0, Math.min(3.0, Number(rawPrefs.cheerSize ?? 100) / 100));
    const duration = Math.max(500, Math.min(2000, Number(rawPrefs.cheerDuration ?? 1000)));
    let styleMode = rawPrefs.cheerStyle || 'random';
    if (styleMode === 'random' || !cheerAllStyles.includes(styleMode)) {
      const pool = cheerAllStyles.filter(s => s !== lastRandomCheer);
      styleMode = pool[Math.floor(Math.random() * pool.length)];
      lastRandomCheer = styleMode;
    }

    if (count > 0 && sizeScale > 0) {
      const box = composerBox || { left: win.innerWidth * 0.25, right: win.innerWidth * 0.75, top: win.innerHeight - 120 };
      const width = Math.max(140, box.right - box.left);
      const centerX = (box.left + box.right) / 2;
      const now = Date.now();

      const startLen = cheerParticles.length;
      const startRingLen = cheerRings.length;
      if (styleMode === 'fireworks') {
        const bursts = Math.max(3, Math.min(6, Math.round(count / 55) + 2));
        const perBurst = Math.max(12, Math.floor(count / bursts));
        for (let b = 0; b < bursts; b += 1) {
          const cx = box.left + width * (0.12 + Math.random() * 0.76);
          const cy = Math.max(90, box.top - (140 + Math.random() * Math.max(120, win.innerHeight * 0.38)));
          const delay = b * Math.min(180, Math.round(duration * 0.14));
          const cA = cheerColors[Math.floor(Math.random() * cheerColors.length)];
          const cB = cheerColors[Math.floor(Math.random() * cheerColors.length)];
          cheerRings.push({ x: cx, y: cy, r0: 4, r1: 54 + Math.random() * 44, lw: 2.5, color: cA, born: now + delay, life: duration * 0.45 });
          for (let i = 0; i < perBurst; i += 1) {
            const ang = (Math.PI * 2 * i) / perBurst + (Math.random() - 0.5) * 0.2;
            const spd = 2.8 + Math.random() * 7.8;
            cheerParticles.push({
              x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
              g: 0.16, drag: 0.965, size: 4 + Math.random() * 4.5,
              rot: 0, vrot: (Math.random() - 0.5) * 0.2, tilt: 0, vtilt: 0.12,
              color: i % 2 === 0 ? cA : cB,
              kind: i % 4 === 0 ? 'star' : 'spark',
              born: now + delay, life: duration * (0.68 + Math.random() * 0.32),
            });
          }
        }
      } else if (styleMode === 'shockwave') {
        const ringColors = ['#00F0FF', '#8B5CF6', '#FF2E93'];
        ringColors.forEach((col, idx) => {
          cheerRings.push({
            x: centerX, y: box.top + 8, r0: 14, r1: Math.max(width * 0.85, 280 + idx * 80),
            lw: 4 - idx * 0.8, color: col, born: now + idx * 85, life: duration * 0.72,
          });
        });
        for (let i = 0; i < count; i += 1) {
          const ang = -Math.PI * Math.random();
          const spd = 5 + Math.random() * 14;
          cheerParticles.push({
            x: centerX + (Math.random() - 0.5) * width * 0.4, y: box.top + 4,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.5,
            g: 0.14, drag: 0.97, size: 4.5 + Math.random() * 5,
            rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.3, tilt: 0, vtilt: 0.1,
            color: cheerColors[i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 1],
            kind: i % 3 === 0 ? 'star' : 'comet',
            born: now, life: duration * (0.65 + Math.random() * 0.35),
          });
        }
      } else if (styleMode === 'bubbles') {
        for (let i = 0; i < count; i += 1) {
          cheerParticles.push({
            x: box.left + Math.random() * width, y: box.top + 8,
            vx: (Math.random() - 0.5) * 4.5, vy: -(2.8 + Math.random() * 6.5),
            g: -0.04, drag: 0.99, sway: 0.09, size: 4 + Math.random() * 9,
            rot: 0, vrot: 0, tilt: Math.random() * Math.PI * 2, vtilt: 0.08,
            color: cheerColors[Math.floor(Math.random() * cheerColors.length)],
            kind: 'bubble',
            born: now + Math.random() * Math.min(220, duration * 0.2),
            life: duration * (0.75 + Math.random() * 0.3),
          });
        }
      } else if (styleMode === 'comets') {
        for (let i = 0; i < count; i += 1) {
          const fromLeft = i % 2 === 0;
          cheerParticles.push({
            x: fromLeft ? box.left + Math.random() * width * 0.45 : box.right - Math.random() * width * 0.45,
            y: box.top + 6,
            vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 11),
            vy: -(7 + Math.random() * 11),
            g: 0.12, drag: 0.988, size: 4.5 + Math.random() * 4.5,
            rot: 0, vrot: 0, tilt: 0, vtilt: 0,
            color: cheerColors[Math.floor(Math.random() * cheerColors.length)],
            kind: 'comet',
            born: now + Math.random() * Math.min(180, duration * 0.16),
            life: duration * (0.68 + Math.random() * 0.32),
          });
        }
      } else if (styleMode === 'petals') {
        const petalPalette = ['#F472B6', '#F9A8D4', '#C084FC', '#FDE68A', '#FB7185', '#FFFFFF'];
        for (let i = 0; i < count; i += 1) {
          cheerParticles.push({
            x: box.left + Math.random() * width, y: box.top + 4,
            vx: (Math.random() - 0.5) * 10, vy: -(5 + Math.random() * 9),
            g: 0.13, drag: 0.978, sway: 0.11, size: 5 + Math.random() * 5.5,
            rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.16,
            tilt: Math.random() * Math.PI * 2, vtilt: 0.1,
            color: petalPalette[Math.floor(Math.random() * petalPalette.length)],
            kind: 'petal',
            born: now + Math.random() * Math.min(160, duration * 0.15),
            life: duration * (0.78 + Math.random() * 0.3),
          });
        }
      } else if (styleMode === 'cyber') {
        const glyphs = '01✦∑∆λ#';
        const cyberPalette = ['#00F0FF', '#22C55E', '#FF2E93', '#A855F7', '#38BDF8'];
        for (let i = 0; i < count; i += 1) {
          cheerParticles.push({
            x: box.left + Math.random() * width, y: box.top + 4,
            vx: (Math.random() - 0.5) * 8, vy: -(5.5 + Math.random() * 10),
            g: 0.18, drag: 0.98, size: 5 + Math.random() * 5,
            rot: 0, vrot: (Math.random() - 0.5) * 0.08, tilt: Math.random() * Math.PI * 2, vtilt: 0.15,
            color: cyberPalette[Math.floor(Math.random() * cyberPalette.length)],
            kind: i % 3 === 0 ? 'ribbon' : 'glyph',
            ch: glyphs[Math.floor(Math.random() * glyphs.length)],
            born: now + Math.random() * Math.min(140, duration * 0.14),
            life: duration * (0.7 + Math.random() * 0.3),
          });
        }
      } else {
        for (let i = 0; i < count; i += 1) {
          const mode = i % 3;
          let x;
          let vx;
          let vy;
          if (mode === 0) {
            x = box.left + 18;
            vx = 2.5 + Math.random() * 11;
            vy = -(9 + Math.random() * 11);
          } else if (mode === 1) {
            x = box.right - 18;
            vx = -(2.5 + Math.random() * 11);
            vy = -(9 + Math.random() * 11);
          } else {
            x = box.left + Math.random() * width;
            vx = (Math.random() - 0.5) * 14;
            vy = -(7 + Math.random() * 13);
          }
          const kindRoll = Math.random();
          cheerParticles.push({
            x, y: box.top + 4, vx, vy,
            g: 0.28 + Math.random() * 0.18, size: 5 + Math.random() * 6,
            rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.24,
            tilt: Math.random() * Math.PI * 2, vtilt: 0.14 + Math.random() * 0.18,
            color: cheerColors[Math.floor(Math.random() * cheerColors.length)],
            kind: kindRoll < 0.16 ? 'star' : kindRoll < 0.34 ? 'spark' : 'ribbon',
            born: now, life: duration * (0.75 + Math.random() * 0.35),
          });
        }
      }

      for (let i = startLen; i < cheerParticles.length; i += 1) {
        cheerParticles[i].size *= sizeScale;
      }
      for (let i = startRingLen; i < cheerRings.length; i += 1) {
        cheerRings[i].lw *= Math.max(0.4, sizeScale);
      }
      if (cheerParticles.length > 900) cheerParticles = cheerParticles.slice(-900);
      cheerCanvas.hidden = false;
      if (cheerRaf === null) cheerRaf = win.requestAnimationFrame(stepCheer);
    }
    if (rawPrefs.pet) pet?.cheer?.();
  }

  // 3. Top reading progress bar
  const readBar = doc.createElement('div');
  readBar.id = 'arclight-codex-read-progress';
  readBar.setAttribute('aria-hidden', 'true');
  readBar.hidden = true;
  doc.body.append(readBar);

  let activeScroller = null;

  function updateReadProgress(targetEl = null) {
    const rawPrefs = settings();
    if (disposed || rawPrefs.enabled === false || !rawPrefs.readProgress) {
      readBar.hidden = true;
      return;
    }
    const workspace = doc.querySelector('[data-app-shell-workspace]');
    if (targetEl && targetEl.nodeType === 1 && workspace?.contains(targetEl) &&
        targetEl.scrollHeight > targetEl.clientHeight + 24) {
      activeScroller = targetEl;
    }
    if (!activeScroller || !activeScroller.isConnected || activeScroller.scrollHeight <= activeScroller.clientHeight + 24) {
      activeScroller = null;
      if (workspace) {
        for (const el of workspace.querySelectorAll('div, main, section')) {
          if (el.scrollHeight > el.clientHeight + 40 && el.clientHeight > 180) {
            const ov = win.getComputedStyle(el).overflowY;
            if (ov === 'auto' || ov === 'scroll' || ov === 'overlay') {
              activeScroller = el;
              break;
            }
          }
        }
      }
    }
    if (!activeScroller) {
      readBar.hidden = true;
      return;
    }
    const wsRect = workspace ? workspace.getBoundingClientRect() : { left: 0, width: win.innerWidth };
    const maxScroll = Math.max(1, activeScroller.scrollHeight - activeScroller.clientHeight);
    const ratio = Math.max(0, Math.min(1, activeScroller.scrollTop / maxScroll));
    const h = Math.max(2, Math.min(6, Number(rawPrefs.progressHeight) || 3));
    readBar.hidden = false;
    readBar.style.left = Math.round(wsRect.left) + 'px';
    readBar.style.height = h + 'px';
    readBar.style.width = Math.round(wsRect.width * ratio) + 'px';
  }

  let wasRunning = false;
  let runningStartedAt = 0;

  function sync() {
    if (disposed) return;
    const rawPrefs = settings();
    const on = rawPrefs.enabled !== false;
    const prefs = {
      glow: on && Boolean(rawPrefs.glow),
      pet: on && Boolean(rawPrefs.pet),
      energyRail: on && Boolean(rawPrefs.energyRail),
      quotaHud: on && Boolean(rawPrefs.quotaHud),
      replyCheer: on && Boolean(rawPrefs.replyCheer),
    };
    const lookAtHost = Boolean(prefs.glow || prefs.energyRail || prefs.quotaHud || prefs.pet || prefs.replyCheer);
    const composers = lookAtHost ? [...doc.querySelectorAll(composerSelector)] : [];
    const composerSet = new Set(composers);
    const activeContexts = new Set();
    const trackRun = Boolean(prefs.glow || prefs.pet || prefs.quotaHud || prefs.replyCheer);
    running = false;
    composerBox = null;
    root.toggleAttribute('data-arclight-codex-glow', prefs.glow);
    root.removeAttribute('data-arclight-codex-indicators');
    root.toggleAttribute('data-arclight-codex-rail', prefs.energyRail);
    root.toggleAttribute('data-arclight-codex-quota', prefs.quotaHud);

    let latestPercent = null;
    let ctxNode = null;
    for (const composer of composers) {
      if (!observedComposers.has(composer)) {
        resize?.observe(composer);
        observedComposers.add(composer);
      }
      const box = composer.getBoundingClientRect();
      const visible = box.width > 0 && box.height > 0 && !composer.closest('[hidden], [aria-hidden="true"]') &&
        (!composer.checkVisibility || composer.checkVisibility({ visibilityProperty: true }));
      if (visible && (!composerBox || box.bottom > composerBox.bottom)) composerBox = box;
      const busy = Boolean(visible && trackRun &&
        [...composer.querySelectorAll('button[aria-label], button[data-testid]')].some(button => {
          const label = (button.getAttribute('aria-label') || '').trim();
          const testid = (button.getAttribute('data-testid') || '').trim();
          const matched = stopPattern.test(label) || /stop/i.test(testid);
          return matched && button.getClientRects().length &&
            (!button.checkVisibility || button.checkVisibility({ visibilityProperty: true }));
        }));
      running ||= busy;
      composer.toggleAttribute('data-arclight-codex-running', Boolean(prefs.glow && busy));
      if (!prefs.energyRail && !prefs.quotaHud) continue;
      for (const node of composer.querySelectorAll('[role="img"][aria-label]')) {
        const percent = matchPercent(node.getAttribute('aria-label'));
        if (percent === null) continue;
        latestPercent = percent;
        if (node.getClientRects().length) ctxNode = node;
      }
    }
    root.toggleAttribute('data-arclight-codex-running', Boolean(prefs.glow && running));

    for (const node of trackedContexts) {
      if (!activeContexts.has(node)) restoreContext(node);
    }
    for (const composer of observedComposers) {
      if (composerSet.has(composer)) continue;
      composer.removeAttribute('data-arclight-codex-running');
      resize?.unobserve(composer);
      observedComposers.delete(composer);
    }
    if (lookAtHost && !observing) {
      observer.observe(doc.body, { subtree: true, childList: true, attributes: true,
        attributeFilter: ['aria-label', 'aria-hidden', 'hidden', 'disabled'] });
      observing = true;
    } else if (!lookAtHost && observing) {
      observer.disconnect();
      observing = false;
    }
    if (prefs.pet && !pet) pet = makePet();
    if (!prefs.pet && pet) { pet.dispose(); pet = null; }
    pet?.sync(running, composerBox, rawPrefs.petScale, rawPrefs.pets);
    const activeComposer = doc.querySelector(composerSelector);
    const modelBtn = activeComposer ? [...activeComposer.querySelectorAll('button')].find(b =>
      /GPT|Claude|o[134]|Sonnet|Opus|Astra|Sol/i.test(b.textContent || '') && b.getClientRects().length) : null;
    const ctxAnchor = ctxNode?.closest('button, [role="button"]') || ctxNode;
    const ctxRect = ctxAnchor?.getBoundingClientRect();
    const modelRect = modelBtn?.getBoundingClientRect();
    const refRect = modelRect && modelRect.height > 0 ? modelRect : (ctxRect && ctxRect.height > 0 ? ctxRect : null);

    let railLeft = null;
    if (prefs.energyRail && composerBox && latestPercent !== null) {
      const p = Math.max(0, Math.min(100, Math.round(latestPercent)));
      latestDisplayPercent = p;
      const level = p >= 90 ? 'crit' : p >= 75 ? 'warn' : '';
      railHost.hidden = false;
      if (level) railHost.setAttribute('data-level', level);
      else railHost.removeAttribute('data-level');
      railVialFill.style.height = p + '%';
      railLabel.textContent = p + '%';
      railFill.style.width = p + '%';
      const rRect = railHost.getBoundingClientRect();
      const rw = rRect.width || railHost.offsetWidth || 110;
      const rh = rRect.height || railHost.offsetHeight || 17;
      railLeft = ctxRect && ctxRect.width > 0 ? Math.round(ctxRect.left - rw - 10) : Math.round(composerBox.right - rw - 190);
      const railTop = refRect ? Math.round(refRect.top + (refRect.height - rh) / 2) : Math.round(composerBox.bottom - 31);
      railHost.style.left = railLeft + 'px';
      railHost.style.top = railTop + 'px';
      if (!ctxPopover.hidden) {
        renderCtxPopover();
        positionPopover();
      }
    } else {
      railHost.hidden = true;
      ctxPopover.hidden = true;
    }
    if (prefs.quotaHud && composerBox) {
      hudHost.hidden = false;
      quotaPopover.toggleAttribute('data-live', running);
      hudState.textContent = running ? 'LIVE' : 'IDLE';
      const hRect = hudHost.getBoundingClientRect();
      const qw = hRect.width || hudHost.offsetWidth || 104;
      const qh = hRect.height || hudHost.offsetHeight || 17;
      const anchorRight = railLeft !== null
        ? railLeft - 10
        : (ctxRect && ctxRect.width > 0 ? ctxRect.left - 10 : (modelRect && modelRect.width > 0 ? modelRect.left - 10 : composerBox.right - 180));
      const qTop = refRect ? Math.round(refRect.top + (refRect.height - qh) / 2) : Math.round(composerBox.bottom - 31);
      hudHost.style.left = Math.round(anchorRight - qw) + 'px';
      hudHost.style.top = qTop + 'px';
      if (!quotaPopover.hidden) positionQuotaPopover();
    } else {
      hudHost.hidden = true;
      quotaPopover.hidden = true;
    }

    if (running && !wasRunning) {
      runningStartedAt = Date.now();
    } else if (!running && wasRunning) {
      if (prefs.replyCheer && Date.now() - runningStartedAt >= 500) {
        celebrate();
      }
    }
    wasRunning = running;

    syncWeather(rawPrefs, on);
    updateReadProgress();
  }

  function triggerSendPulse(target) {
    if (disposed) return;
    const prefs = settings();
    const box = target?.closest?.(composerSelector);
    if (prefs.glow && box) {
      box.removeAttribute('data-arclight-codex-sent');
      void box.offsetWidth;
      box.setAttribute('data-arclight-codex-sent', '');
      win.clearTimeout(sentTimer);
      sentTimer = win.setTimeout(() => box.removeAttribute('data-arclight-codex-sent'), 940);
    }
    if (prefs.pet) pet?.pat?.();
    queueRefresh();
  }

  doc.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.isComposing) return;
    if (event.target?.closest?.(composerSelector)) triggerSendPulse(event.target);
  }, { signal: lifecycle.signal, capture: true });

  let lastHref = win.location.href;
  let switchTimer = null;
  let lastSwitchAt = 0;

  function triggerSwitchEffect() {
    if (disposed) return;
    const now = Date.now();
    if (now - lastSwitchAt < 240) return;
    lastSwitchAt = now;
    const prefs = settings();
    if (prefs.glow) {
      root.removeAttribute('data-arclight-codex-switching');
      void root.offsetWidth;
      root.setAttribute('data-arclight-codex-switching', '');
      win.clearTimeout(switchTimer);
      switchTimer = win.setTimeout(() => root.removeAttribute('data-arclight-codex-switching'), 400);
      sync();
      const box = doc.querySelector(composerSelector);
      if (box) {
        box.removeAttribute('data-arclight-codex-sent');
        void box.offsetWidth;
        box.setAttribute('data-arclight-codex-sent', '');
        win.clearTimeout(sentTimer);
        sentTimer = win.setTimeout(() => box.removeAttribute('data-arclight-codex-sent'), 940);
      }
    }
    if (prefs.pet) pet?.pat?.();
    queueRefresh();
  }

  function checkRouteChange() {
    if (win.location.href === lastHref) return;
    lastHref = win.location.href;
    win.setTimeout(triggerSwitchEffect, 70);
  }

  doc.addEventListener('click', event => {
    const target = event.target;
    if (target?.closest?.(':is([data-app-shell-leading-sidebar], [data-sidebar-navigation-root]) :is(a, button, [role="button"], [role="listitem"], li)')) {
      win.setTimeout(() => {
        if (win.location.href !== lastHref) lastHref = win.location.href;
        triggerSwitchEffect();
      }, 90);
      return;
    }
    const button = target?.closest?.('button');
    if (!button || !button.closest?.(composerSelector)) return;
    const label = (button.getAttribute('aria-label') || '').trim();
    const testid = (button.getAttribute('data-testid') || '').trim();
    const isPrimaryComposerBtn = button.classList.contains('size-token-button-composer') &&
      !/语音|voice|stop|停止|中止|中断|听写|dictat/i.test(label);
    if (sendPattern.test(label) || /send|submit/i.test(testid) || button.type === 'submit' || isPrimaryComposerBtn) {
      triggerSendPulse(button);
    }
  }, { signal: lifecycle.signal, capture: true });

  doc.addEventListener('submit', event => {
    if (event.target?.closest?.(composerSelector)) triggerSendPulse(event.target);
  }, { signal: lifecycle.signal, capture: true });

  let lastSparkAt = 0;
  doc.addEventListener('input', event => {
    const rawPrefs = settings();
    if (disposed || rawPrefs.enabled === false || !rawPrefs.typingSparks) return;
    const target = event.target;
    if (!target?.closest?.(composerSelector)) return;
    const now = Date.now();
    if (now - lastSparkAt < 35) return;
    lastSparkAt = now;
    let x = null;
    let y = null;
    const sel = win.getSelection?.();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0).cloneRange();
      range.collapse(true);
      const rect = range.getClientRects?.()[0] || range.getBoundingClientRect?.();
      if (rect && (rect.left > 0 || rect.top > 0)) {
        x = rect.left;
        y = rect.top + rect.height * 0.4;
      }
    }
    if (x === null || y === null) {
      const box = target.getBoundingClientRect?.() || composerBox;
      if (!box) return;
      x = box.left + 20 + Math.random() * Math.min(220, Math.max(40, box.width - 40));
      y = box.top + 16;
    }
    const count = Math.max(0, Math.min(300, Number(rawPrefs.sparkCount ?? 4)));
    const sizeScale = Math.max(0, Math.min(3.0, Number(rawPrefs.sparkSize ?? 100) / 100));
    const spread = Math.max(20, Math.min(90, Number(rawPrefs.sparkSpread) || 48));
    spawnSparks(x, y, count, spread, sizeScale);
  }, { signal: lifecycle.signal, capture: true });

  doc.addEventListener('pointerdown', event => {
    if (disposed || event.button !== 0) return;
    const rawPrefs = settings();
    if (rawPrefs.enabled === false) return;
    if (event.target?.closest?.('#arclight-codex-controls')) return;
    if (event.altKey && rawPrefs.pet && rawPrefs.petTreat && pet && composerBox && event.clientY <= composerBox.top + 12) {
      pet.dropTreat(rawPrefs.treatFood, event.clientX);
      return;
    }
    if (rawPrefs.clickRipple) {
      const size = Math.max(0, Math.min(300, Number(rawPrefs.rippleSize ?? 56)));
      spawnRipple(event.clientX, event.clientY, size);
    }
  }, { signal: lifecycle.signal, capture: true });

  doc.addEventListener('scroll', event => {
    updateReadProgress(event.target);
  }, { signal: lifecycle.signal, capture: true, passive: true });

  win.addEventListener('popstate', checkRouteChange, { signal: lifecycle.signal });
  win.addEventListener('hashchange', checkRouteChange, { signal: lifecycle.signal });
  win.addEventListener('resize', () => {
    resizeWeatherCanvas();
    queueRefresh();
  }, { signal: lifecycle.signal });
  doc.addEventListener('visibilitychange', queueRefresh, { signal: lifecycle.signal });
  reducedMotion.addEventListener('change', queueRefresh, { signal: lifecycle.signal });
  try {
    sync();
  } catch (error) {
    dispose();
    throw error;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    lifecycle.abort();
    weatherRunning = false;
    if (weatherRaf !== null) win.cancelAnimationFrame(weatherRaf);
    if (cheerRaf !== null) win.cancelAnimationFrame(cheerRaf);
    cheerParticles = [];
    cheerRings = [];
    win.clearTimeout(scheduled);
    win.clearTimeout(sentTimer);
    win.clearTimeout(switchTimer);
    observer.disconnect();
    resize?.disconnect();
    for (const node of trackedContexts) restoreContext(node);
    for (const composer of observedComposers) {
      composer.removeAttribute('data-arclight-codex-running');
      composer.removeAttribute('data-arclight-codex-sent');
    }
    observedComposers.clear();
    pet?.dispose();
    pet = null;
    weatherCanvas.remove();
    cheerCanvas.remove();
    cyberScan.remove();
    fxLayer.remove();
    readBar.remove();
    railHost.remove();
    ctxPopover.remove();
    hudHost.remove();
    quotaPopover.remove();
    effectsStyle.remove();
    root.removeAttribute('data-arclight-codex-glow');
    root.removeAttribute('data-arclight-codex-indicators');
    root.removeAttribute('data-arclight-codex-rail');
    root.removeAttribute('data-arclight-codex-quota');
    root.removeAttribute('data-arclight-codex-switching');
    root.removeAttribute('data-arclight-codex-running');
  }

  return {
    refresh: sync,
    setQuota: applyQuota,
    resetPets: () => pet?.reset?.(),
    dropTreat: () => {
      const rawPrefs = settings();
      if (rawPrefs.enabled !== false && rawPrefs.pet && rawPrefs.petTreat) {
        pet?.dropTreat?.(rawPrefs.treatFood);
      }
    },
    celebrate,
    health: () => ({ pet: Boolean(pet), glow: root.hasAttribute('data-arclight-codex-glow'),
      contextVials: trackedContexts.size, composerRunning: running }),
    dispose,
  };
}
