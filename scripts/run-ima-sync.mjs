/**
 * ima 同步执行入口（FR-05 / FR-06 / DEC-04）
 * 输入：.ima-sync/input.json（由 WorkBuddy 定时自动化通过 ima 连接器采集并落盘）
 * 流程：白名单筛选 → 增量落盘 → Hugo 构建 → 产物/测试/追溯校验 → git commit & push。
 * 安全阀：任一校验失败即回滚本次文件写入，不提交、不推送。
 */
import { existsSync, readdirSync, readFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applySync, planSync } from '../src/ima-sync.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const INPUT = resolve(ROOT, '.ima-sync/input.json');
const WHITELIST = resolve(ROOT, 'config/ima-whitelist.json');
const POSTS = resolve(ROOT, 'src/site/content/posts');

function nowIso() {
  return `${new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19)}+08:00`;
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: false });
  return r.status === 0;
}

function rollback(plan) {
  for (const item of plan.toCreate) {
    if (existsSync(item.file)) unlinkSync(item.file);
  }
  for (const item of plan.toUpdate) {
    spawnSync('git', ['checkout', '--', item.file], { cwd: ROOT, stdio: 'ignore' });
  }
}

if (!existsSync(INPUT)) {
  console.error(`缺少采集输入 ${INPUT}；请由 WorkBuddy 自动化先通过 ima 连接器写入。`);
  process.exit(1);
}

const docs = JSON.parse(readFileSync(INPUT, 'utf8'));
const whitelist = JSON.parse(readFileSync(WHITELIST, 'utf8'));
const date = nowIso();
const plan = planSync(docs, whitelist, POSTS, date);
const result = applySync(plan, POSTS);
console.log(`同步计划：新增 ${result.created}、更新 ${result.updated}、跳过 ${result.skipped}、拒绝/过滤 ${plan.rejected.length}`);

if (result.written.length === 0) {
  console.log('无内容变更，跳过构建与推送。');
  process.exit(0);
}

const testFiles = readdirSync(resolve(ROOT, 'tests'))
  .filter((name) => name.endsWith('.test.mjs'))
  .sort()
  .map((name) => `tests/${name}`);

const steps = [
  [resolve(ROOT, '.tools/hugo/hugo.exe'), ['--minify', '--source', './src/site', '--destination', resolve(ROOT, 'public')]],
  [process.execPath, ['scripts/verify.mjs']],
  [process.execPath, ['--test', ...testFiles]],
  [process.execPath, ['scripts/check-traceability.mjs']],
];
for (const [cmd, args] of steps) {
  if (!run(cmd, args)) {
    console.error(`校验失败：${cmd} ${args.join(' ')}，已回滚本次写入，未提交推送。`);
    rollback(plan);
    process.exit(1);
  }
}

run('git', ['add', 'src/site/content/posts']);
const summary = `content(ima): sync ${result.created} added ${result.updated} updated from ima | 从 ima 同步 ${result.created} 篇新增、${result.updated} 篇更新 [FR-05][FR-06]`;
if (!run('git', ['commit', '-m', summary])) {
  console.error('提交失败，已回滚本次写入。');
  rollback(plan);
  process.exit(1);
}
if (!run('git', ['push', 'origin', 'main'])) {
  console.error('推送失败：提交已保留在本地，请稍后重试 git push origin main。');
  process.exit(1);
}
console.log('同步完成并已推送，GitHub Actions 将自动发布。');
