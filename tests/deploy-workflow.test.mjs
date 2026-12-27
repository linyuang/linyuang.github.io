/**
 * TDD 循环 3：FR-04
 * 行为：校验 GitHub Pages 部署工作流是否满足触发、构建、发布与安全约束。
 * 约束：仅使用临时文件夹具，不发起真实网络请求。
 */
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyWorkflow } from '../src/verify-workflow.mjs';

// @spec FR-04 @guard tests/deploy-workflow.test.mjs
const tempDirs = [];
const VALID = `name: Deploy Hugo to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: peaceiris/actions-hugo@v3
        with:
          hugo-version: '0.152.2'
          extended: true
      - run: hugo --minify --source ./src/site --destination "$GITHUB_WORKSPACE/public"
      - uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: \${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./public
          publish_branch: gh-pages
`;

function makeWorkflow(content = VALID) {
  const root = mkdtempSync(join(tmpdir(), 'blog-workflow-'));
  tempDirs.push(root);
  const file = join(root, 'deploy.yml');
  writeFileSync(file, content, 'utf8');
  return file;
}

after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

test('FR-04 合法部署工作流通过校验', () => {
  assert.deepEqual(verifyWorkflow(makeWorkflow()).errors, []);
});

test('FR-04 缺少 main 分支触发时报错', () => {
  const result = verifyWorkflow(makeWorkflow(VALID.replace('branches: [main]', 'branches: [dev]')));
  assert.ok(result.errors.some((e) => e.includes('main')));
});

test('FR-04 缺少 Hugo 构建或 gh-pages 发布步骤时报错', () => {
  const result = verifyWorkflow(makeWorkflow(VALID.replace('peaceiris/actions-hugo@v3', 'actions/setup-node@v4')));
  assert.ok(result.errors.some((e) => e.includes('Hugo')));
});

test('FR-04 硬编码非内置密钥时报错', () => {
  const result = verifyWorkflow(makeWorkflow(VALID.replace('${{ secrets.GITHUB_TOKEN }}', 'ghp_hardcoded_secret_value')));
  assert.ok(result.errors.some((e) => e.includes('密钥')));
});
