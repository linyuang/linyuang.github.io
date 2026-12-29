/**
 * TDD 循环 1：FR-01 / FR-02 / DEC-01
 * 行为：校验 Hugo 构建产物是否具备完整静态页面、全文 RSS、sitemap 与 canonical。
 * 约束：仅使用临时目录夹具，不发起真实网络请求。
 */
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifySite } from '../src/verify-site.mjs';

// @spec FR-01 @decision DEC-01 @guard tests/site-output.test.mjs
const BASE = 'https://example.com/';
const tempDirs = [];

function makeSite() {
  const root = mkdtempSync(join(tmpdir(), 'blog-site-'));
  tempDirs.push(root);
  const pub = join(root, 'public');
  for (const dir of ['', 'about', 'archive', 'posts/hello']) {
    mkdirSync(join(pub, dir), { recursive: true });
  }
  const page = (title) => `<!doctype html><html><head>
    <title>${title}</title>
    <meta name="description" content="这是一篇摘要，长度足够用于独立成段展示。">
    <link rel="canonical" href="${BASE}posts/hello/">
    </head><body><article><h1>${title}</h1>
    <time datetime="2026-12-27">2026-12-27</time>
    <p>这是文章正文内容，用 Markdown 源文件构建而来，可被全文 RSS 订阅。</p>
    </article></body></html>`;
  writeFileSync(join(pub, 'index.html'), page('首页'));
  writeFileSync(join(pub, '404.html'), page('页面未找到'));
  writeFileSync(join(pub, 'about/index.html'), page('关于'));
  writeFileSync(join(pub, 'archive/index.html'), page('归档'));
  writeFileSync(join(pub, 'posts/hello/index.html'), page('你好，世界'));
  writeFileSync(join(pub, 'index.xml'), `<?xml version="1.0" encoding="utf-8"?>
    <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
    <channel><title>个人博客</title><link>${BASE}</link>
    <item><title>你好，世界</title><description>这是一篇摘要，长度足够用于独立成段展示。</description>
    <content:encoded><![CDATA[<p>这是文章正文内容，用 Markdown 源文件构建而来，可被全文 RSS 订阅。</p>]]></content:encoded>
    </item></channel></rss>`);
  writeFileSync(join(pub, 'sitemap.xml'), `<?xml version="1.0" encoding="utf-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url><loc>${BASE}</loc></url><url><loc>${BASE}posts/hello/</loc></url>
    </urlset>`);
  return pub;
}

after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

test('FR-01 校验 Markdown 驱动的完整静态页面输出', () => {
  const result = verifySite(makeSite(), { baseURL: BASE });
  assert.deepEqual(result.errors, []);
  assert.ok(result.pages >= 5);
});

test('FR-01 缺少 404 页时报错', () => {
  const pub = makeSite();
  rmSync(join(pub, '404.html'));
  const result = verifySite(pub, { baseURL: BASE });
  assert.ok(result.errors.some((e) => e.includes('404')));
});

test('FR-02 校验全文 RSS、sitemap 与 canonical', () => {
  const result = verifySite(makeSite(), { baseURL: BASE });
  assert.deepEqual(result.errors, []);
});

test('FR-02 缺少全文 RSS 或 canonical 时报错', () => {
  const pub = makeSite();
  rmSync(join(pub, 'index.xml'));
  writeFileSync(join(pub, 'posts/hello/index.html'), '<html><head><title>无 canonical</title></head><body>x</body></html>');
  const result = verifySite(pub, { baseURL: BASE });
  assert.ok(result.errors.some((e) => e.includes('RSS')));
  assert.ok(result.errors.some((e) => e.includes('canonical')));
});

test('FR-02 RSS 的 XML 声明不得被转义', () => {
  const pub = makeSite();
  const rss = readFileSync(join(pub, 'index.xml'), 'utf8');
  writeFileSync(join(pub, 'index.xml'), rss.replace('<?xml', '&lt;?xml'));
  const result = verifySite(pub, { baseURL: BASE });
  assert.ok(result.errors.some((e) => e.includes('RSS') && e.includes('XML')));
});
