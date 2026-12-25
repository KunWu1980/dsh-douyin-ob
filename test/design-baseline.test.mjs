/**
 * 设计基线静态断言（依据 DSH插件设计基线-草案 v0.1 与首轮评审 C-01..C-04、N/R 条目）。
 * 只做源码静态检查；运行时表现（对比度、键盘、缩放）需真机验证，不在本测试范围。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const client = readFileSync(path.join(here, '..', 'client.js'), 'utf8');
const index = readFileSync(path.join(here, '..', 'index.js'), 'utf8');

/**
 * C-02：仅允许宿主 Theme.listTokens 公开的 14 个 token。
 * 白名单之外的 --dsw-alias-* 引用一律失败。
 */
const PUBLIC_TOKENS = [
  'bg-base', 'bg-layer-1', 'bg-layer-2', 'bg-overlay', 'border-l1', 'border-l2',
  'brand-primary', 'label-primary', 'label-secondary',
  'state-error-primary', 'state-idle-primary', 'state-success-primary', 'state-warn-primary',
  'specific-sidebar-fill',
];

function findNonPublicTokens(source) {
  const tokens = new Set();
  const re = /--dsw-alias-([a-z0-9-]+)/g;
  let match;
  while ((match = re.exec(source)) !== null) {
    if (!PUBLIC_TOKENS.includes(match[1])) tokens.add(match[1]);
  }
  return [...tokens];
}

test('C-02: client.js only references the 14 public host tokens', () => {
  const bad = findNonPublicTokens(client);
  assert.deepEqual(bad, [], `non-public tokens found: ${bad.join(', ')}`);
});

test('C-02: index.js contains no theme token references', () => {
  assert.equal(findNonPublicTokens(index).length, 0);
});

/**
 * C-01：状态色不作正文文字色。
 * 允许的状态色用法：状态圆点背景（STATUS_DOT）、aria-hidden 警示图标（⚠）、
 * danger 按钮的边框与文字（state-error-primary 对比度 ≥4.5:1，属控件边界场景）。
 */
test('C-01: success/warn colors appear only on aria-hidden icons or dots', () => {
  const uses = [...client.matchAll(/color:\s*colors\.(ok|warn)\b/g)].map((m) => ({
    color: m[1],
    context: client.slice(Math.max(0, m.index - 120), m.index),
  }));
  assert.ok(uses.length > 0, 'expected the aria-hidden warning icon to carry the warn color');
  for (const use of uses) {
    assert.match(use.context, /aria-hidden/, `colors.${use.color} used outside an aria-hidden icon: ${use.context.trim()}`);
  }
  assert.equal(client.includes('statusColor'), false, 'statusColor helper removed');
});

test('C-01: error color as text only on the danger button control', () => {
  const uses = [...client.matchAll(/color:\s*colors\.error\b/g)];
  assert.equal(uses.length, 1, 'colors.error used as text exactly once (btnDangerStyle)');
  const before = client.slice(Math.max(0, uses[0].index - 200), uses[0].index);
  assert.match(before, /btnDangerStyle/, 'sole use is inside btnDangerStyle');
});

test('C-01: status line and popup text use label tokens, color carried by dot/icon', () => {
  assert.match(client, /const textColor = status\.kind === 'busy' \? colors\.muted : colors\.text/);
  assert.match(client, /'color:var\(--dsw-alias-label-primary/);
  assert.match(client, /aria-hidden[^]*?'⚠'/s);
});

/** C-03：字号跟随宿主（em）且辅助文字有 12px 地板；无 <12px 固定字号。 */
test('C-03: no fixed fontSize below 12px', () => {
  const offenders = [...client.matchAll(/fontSize:\s*([0-9.]+)(?:\s*[,}])/g)]
    .filter((m) => Number(m[1]) < 12)
    .map((m) => m[0]);
  assert.deepEqual(offenders, [], `font sizes below 12px: ${offenders.join(', ')}`);
});

test('C-03: auxiliary text roles use em with a 12px floor', () => {
  assert.match(client, /const FS_AUX = 'max\(12px, [0-9.]+em\)'/);
  assert.match(client, /const FS_SECONDARY = 'max\(12px, [0-9.]+em\)'/);
});

/** C-04/N-05：禁用原生 confirm；写动作确认走组件内 alertdialog。 */
test('N-05/C-04: no native confirm() in client or host code', () => {
  assert.doesNotMatch(client, /\bwindow\.confirm\s*\(|[^.\w]confirm\s*\(/);
  assert.doesNotMatch(index, /\bwindow\.confirm\s*\(|[^.\w]confirm\s*\(/);
});

/** 按钮六态：type=button、focus-visible、hover/active/disabled/pending；不覆盖宿主 outline。 */
test('buttons: type=button everywhere and six states defined', () => {
  const buttons = [...client.matchAll(/h\('button'/g)];
  assert.ok(buttons.length >= 6, `expected >=6 buttons, got ${buttons.length}`);
  const typeCounts = (client.match(/type: 'button'/g) || []).length;
  assert.ok(typeCounts >= buttons.length, 'every button declares type: button');
  assert.match(client, /:focus-visible/);
  assert.match(client, /:hover/g);
  assert.match(client, /:active/);
  assert.match(client, /:disabled/);
  assert.match(client, /data-busy/);
  assert.doesNotMatch(client, /outline:\s*['"]?none/, 'host outline not suppressed');
});

/** N-05：确认对话框为 alertdialog，带初始焦点、Esc、焦点归还。 */
test('destructive actions confirm via alertdialog with focus management', () => {
  assert.match(client, /role: 'alertdialog'/);
  assert.match(client, /'aria-modal': 'true'/);
  assert.match(client, /Escape/);
  assert.match(client, /previous\.focus\(\)/);
  assert.match(client, /confirmCancel/);
});

/** aria 语义：错误 alert、完成 status、忙碌 aria-busy、tab/tablist/方向键、装饰 SVG 隐藏。 */
test('aria: alert/status/aria-busy and tab semantics present', () => {
  // StatusLine 内联三元：kind 为 error 时给 alert，其余给 status。
  assert.match(client, /role: status\.kind === 'error' \? 'alert' : 'status'/);
  assert.match(client, /'aria-busy': status\.kind === 'busy' \? 'true' : undefined/);
  assert.match(client, /role: 'tablist'/);
  assert.match(client, /role: 'tab'/);
  assert.match(client, /role: 'tabpanel'/);
  assert.match(client, /'aria-selected'/);
  assert.match(client, /ArrowRight/);
  assert.match(client, /Home/);
  assert.match(client, /aria-hidden/);
});

/** 布局：窄窗不横溢——flex 行换行 + 长文本 overflow-wrap:anywhere。 */
test('layout: wrapping flex rows and overflow-wrap anywhere', () => {
  const wraps = (client.match(/flexWrap: 'wrap'/g) || []).length;
  assert.ok(wraps >= 4, `expected >=4 wrapping rows, got ${wraps}`);
  const anywhere = (client.match(/overflowWrap: 'anywhere'/g) || []).length;
  assert.ok(anywhere >= 8, `expected >=8 overflowWrap usages, got ${anywhere}`);
});

/** 竞态与取消：latest-wins 序号、AbortController、卸载清理。 */
test('async: abort controller, seq guard, unmount cleanup', () => {
  assert.match(client, /seqRef\.current/);
  assert.match(client, /new AbortController\(\)/);
  assert.match(client, /mountedRef\.current = false/);
  assert.match(client, /abortRef\.current\.abort\(\)/);
});

test('async: busy gate flips only after early validation and always clears in finally', () => {
  const submit = client.slice(client.indexOf('const submit = async'), client.indexOf('const stop = async'));
  const search = client.slice(client.indexOf('const runSearch = async'), client.indexOf('const requestCollect'));
  const collect = client.slice(client.indexOf('const runCollect = async'), client.indexOf('const stop = async', client.indexOf('const runCollect = async')));
  assert.ok(submit.indexOf('if (url.length === 0)') < submit.indexOf('busyRef.current = true'));
  assert.ok(submit.indexOf('busyRef.current = true') < submit.indexOf('try {'));
  assert.ok(search.indexOf('if (url.length === 0)') < search.indexOf('busyRef.current = true'));
  assert.ok(search.indexOf('busyRef.current = true') < search.indexOf('try {'));
  assert.ok(collect.indexOf('if (busyRef.current || busy || !info)') < collect.indexOf('busyRef.current = true'));
  assert.ok(collect.indexOf('busyRef.current = true') < collect.indexOf('try {'));
  const cleared = client.match(/if \(abortRef\.current === controller\) abortRef\.current = null;\s*busyRef\.current = false;/g) || [];
  assert.equal(cleared.length, 3, 'all three async actions clear busy in finally');
});

test('dialog focus: trigger is captured before Cancel is focused; mounts reset refs', () => {
  const dialog = client.slice(client.indexOf('function ConfirmDialog'), client.indexOf('const CONFIRM_TITLE_ID'));
  assert.ok(dialog.indexOf('document.activeElement') < dialog.indexOf('node.focus()'), 'capture trigger before focusing Cancel');
  assert.ok(dialog.indexOf('previous.focus()') > dialog.indexOf('return () =>'), 'restore captured trigger in cleanup');
  assert.equal((client.match(/mountedRef\.current = true;/g) || []).length, 2, 'both tabs reset mountedRef on mount');
});
