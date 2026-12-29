// @spec FR-02 @decision DEC-03
// @guard src/verify-site.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { readBaseURLFromHugoConfig, verifySite } from '../src/verify-site.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const HUGO_CONFIG = join(ROOT, 'src/site/hugo.toml');

test('FR-02 从 hugo.toml 解析 baseURL 作为唯一主域事实源', () => {
  const dir = mkdtempSync(join(tmpdir(), 'blog-domain-'));
  try {
    const cfg = join(dir, 'hugo.toml');
    writeFileSync(cfg, "# comment\nbaseURL = 'https://linyuang.github.io/'\ntitle = '个人博客'\n", 'utf8');
    assert.equal(readBaseURLFromHugoConfig(cfg), 'https://linyuang.github.io/');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('FR-02 当前站点使用平台域名且与构建产物 canonical 一致', () => {
  assert.equal(readBaseURLFromHugoConfig(HUGO_CONFIG), 'https://linyuang.github.io/');
  assert.equal(existsSync(join(ROOT, 'src/site/static/CNAME')), false, '平台域名阶段不应存在 CNAME 文件');
  const result = verifySite(join(ROOT, 'public'), {
    baseURL: readBaseURLFromHugoConfig(HUGO_CONFIG),
  });
  assert.deepEqual(result.errors, []);
  const html = readFileSync(join(ROOT, 'public/posts/你好世界/index.html'), 'utf8');
  assert.match(html, /https:\/\/linyuang\.github\.io\//);
});
