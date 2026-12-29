/**
 * ima 文档 → Hugo Markdown 增量同步核心（FR-06 / DEC-04）
 * 职责：稳定 slug、front matter 生成、内容哈希增量比对、落盘。
 * 设计约束：纯本地文件处理，无网络请求与 git 副作用；由 scripts/run-ima-sync.mjs 调用。
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { selectDocuments } from './ima-whitelist.mjs';

// @spec FR-06 @decision DEC-04
// @guard tests/ima-sync.test.mjs

/** 用 media_id 末段数字生成稳定英文 slug，标题修改不影响 URL。 */
export function slugFor(mediaId) {
  const tail = String(mediaId).split('_').pop().replace(/[^A-Za-z0-9]/g, '');
  return `ima-${tail || createHash('sha1').update(String(mediaId)).digest('hex').slice(0, 12)}`;
}

/** 移除 ima 导出的内部图片标签与残缺 HTML 碎片，避免公开站出现失效资源。 */
export function sanitizeBody(body) {
  return String(body || '')
    .replace(/<img\b[^>]*>[\s\S]*?<\/img>/gi, ' ')
    .replace(/<img\b[^>]*\/?>/gi, ' ')
    .replace(/<table\b[^>]*>[\s\S]*?(?:<\/table>|$)/gi, ' ')
    .replace(/^#\s+.+\r?\n+/, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 正文 SHA-256，用于判断 ima 笔记是否发生实质更新。 */
export function contentHash(body) {
  return createHash('sha256').update(sanitizeBody(body)).digest('hex');
}

function escapeYaml(value) {
  return String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
}

function summarize(body) {
  const text = String(body || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
}

function tagsFor(doc, whitelist) {
  const names = (doc.folder_path_ids || [])
    .map((id) => whitelist.idDirectory?.folders?.[id] || '')
    .filter(Boolean);
  const deepest = names[names.length - 1] || '';
  if (/W\d/i.test(deepest)) return ['周记'];
  if (/typescript/i.test(deepest)) return ['typescript'];
  return ['笔记'];
}

function normalizeDate(doc, fallback) {
  const raw = doc.date;
  if (typeof raw === 'string' && /^\d{4}\.\d{1,2}\.\d{1,2}$/.test(raw.trim())) {
    const [y, m, d] = raw.trim().split('.').map((n) => n.padStart(2, '0'));
    return `${y}-${m}-${d}T10:00:00+08:00`;
  }
  return fallback;
}

/** 生成 Hugo 文章 Markdown，front matter 带 ima_media_id 与 ima_content_hash 追溯信息。 */
export function buildPostMarkdown(doc, whitelist = {}, date = '2026-12-29T18:00:00+08:00') {
  const iso = normalizeDate(doc, date);
  const body = sanitizeBody(doc.body);
  const hash = contentHash(body);
  const description = escapeYaml(doc.description || summarize(body) || doc.title);
  const tags = tagsFor(doc, whitelist).map((t) => `"${escapeYaml(t)}"`).join(', ');
  return [
    '---',
    `title: "${escapeYaml(doc.title)}"`,
    `slug: "${slugFor(doc.media_id)}"`,
    `date: ${iso}`,
    `lastmod: ${iso}`,
    `description: "${description}"`,
    'categories: ["技术"]',
    `tags: [${tags}]`,
    'draft: false',
    `ima_media_id: "${escapeYaml(doc.media_id)}"`,
    `ima_content_hash: "${hash}"`,
    '---',
    '',
    body,
    '',
  ].join('\n');
}

/** 扫描已发布文章的 media_id 与内容哈希，避免维护双份状态文件。 */
export function scanPublishedPosts(postsDir) {
  const found = new Map();
  if (!existsSync(postsDir)) return found;
  for (const name of readdirSync(postsDir)) {
    if (!name.endsWith('.md')) continue;
    const content = readFileSync(join(postsDir, name), 'utf8');
    const id = content.match(/^ima_media_id:\s*"([^"]+)"/m)?.[1];
    const hash = content.match(/^ima_content_hash:\s*"([^"]+)"/m)?.[1];
    if (id) found.set(id, { file: join(postsDir, name), hash, hasSlug: /^slug:\s*"/m.test(content) });
  }
  return found;
}

/** 制定增量同步计划：白名单过滤 + 草稿过滤 + 哈希比对。 */
export function planSync(docs, whitelist = {}, postsDir, date = '2026-12-29T18:00:00+08:00') {
  const enriched = (docs || []).map((doc) => ({
    ...doc,
    body_chars: String(doc.body || '').length,
  }));
  const allowed = selectDocuments(enriched, whitelist);
  const allowedIds = new Set(allowed.map((d) => d.media_id));
  const rejected = enriched.filter((d) => !allowedIds.has(d.media_id));
  const published = scanPublishedPosts(postsDir);

  const plan = { toCreate: [], toUpdate: [], toSkip: [] };
  for (const doc of allowed) {
    const hash = contentHash(doc.body);
    const existing = published.get(doc.media_id);
    const file = join(postsDir, `${slugFor(doc.media_id)}.md`);
    const shouldWrite = !existing || existing.hash !== hash || !existing.hasSlug;
    const item = {
      media_id: doc.media_id,
      title: doc.title,
      hash,
      file,
      markdown: shouldWrite ? buildPostMarkdown(doc, whitelist, date) : undefined,
    };
    if (!existing) plan.toCreate.push(item);
    else if (shouldWrite) plan.toUpdate.push(item);
    else plan.toSkip.push(item);
  }
  return { ...plan, rejected: rejected.map((d) => ({ media_id: d.media_id, title: d.title })) };
}

/** 将计划中的文章写入 postsDir，返回落盘统计。 */
export function applySync(plan, postsDir) {
  if (!existsSync(postsDir)) mkdirSync(postsDir, { recursive: true });
  const written = [];
  for (const item of [...plan.toCreate, ...plan.toUpdate]) {
    if (!item.markdown) continue;
    writeFileSync(item.file, item.markdown, 'utf8');
    written.push(item.media_id);
  }
  return { created: plan.toCreate.length, updated: plan.toUpdate.length, skipped: plan.toSkip.length, written };
}
