/**
 * TDD 循环 2：FR-03 / DEC-02
 * 行为：校验站点展示规范（无二维码、外部联系方式、水印、站外引流；商业内容须标注）。
 * 约束：仅使用临时目录夹具，不发起真实网络请求。
 */
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifySite } from '../src/verify-site.mjs';

// @spec FR-03 @decision DEC-02 @guard tests/compliance.test.mjs
const BASE = 'https://example.com/';
const tempDirs = [];

function makeCompliantSite(body = '<p>正文内容，站内订阅请使用 RSS。</p>') {
  const root = mkdtempSync(join(tmpdir(), 'blog-compliance-'));
  tempDirs.push(root);
  const pub = join(root, 'public');
  for (const dir of ['', 'about', 'archive', 'posts/hello']) {
    mkdirSync(join(pub, dir), { recursive: true });
  }
  const html = `<!doctype html><html><head><title>文章</title>
    <link rel="canonical" href="${BASE}posts/hello/"></head>
    <body><article>${body}</article><footer>版权信息</footer></body></html>`;
  for (const file of ['index.html', '404.html', 'about/index.html', 'archive/index.html']) {
    writeFileSync(join(pub, file), '<!doctype html><html><head><title>基础页</title></head><body>基础内容</body></html>');
  }
  writeFileSync(join(pub, 'posts/hello/index.html'), html);
  writeFileSync(join(pub, 'index.xml'), `<?xml version="1.0" encoding="utf-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
    <channel><title>站内订阅</title><link>${BASE}</link><item><title>文章</title>
    <content:encoded><![CDATA[<p>这是足够长的全文正文内容，用于验证全文 RSS 订阅输出是否完整可用，不依赖第三方平台。</p>]]></content:encoded>
    </item></channel></rss>`);
  writeFileSync(join(pub, 'sitemap.xml'), `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url><loc>${BASE}</loc></url></urlset>`);
  return pub;
}

after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

test('FR-03 合规页面通过校验', () => {
  const result = verifySite(makeCompliantSite(), { baseURL: BASE });
  assert.deepEqual(result.errors, []);
});

test('FR-03 检出二维码与站外引流引导', () => {
  const result = verifySite(makeCompliantSite('<p>扫码关注，进群领资料</p>'), { baseURL: BASE });
  assert.ok(result.errors.some((e) => e.includes('站外引流')));
});

test('FR-03 检出外部联系方式与第三方水印', () => {
  const result = verifySite(
    makeCompliantSite('<p>联系 someone@example.com</p><div class="watermark">主题水印</div>'),
    { baseURL: BASE },
  );
  assert.ok(result.errors.some((e) => e.includes('外部联系方式')));
  assert.ok(result.errors.some((e) => e.includes('水印')));
});

test('FR-03 检出未标注的商业内容', () => {
  const bad = verifySite(makeCompliantSite('<p>本文含赞助链接</p>'), { baseURL: BASE });
  assert.ok(bad.errors.some((e) => e.includes('商业合作')));
  const good = verifySite(makeCompliantSite('<p>含商业合作</p><p>本文含赞助链接</p>'), { baseURL: BASE });
  assert.deepEqual(good.errors, []);
});
