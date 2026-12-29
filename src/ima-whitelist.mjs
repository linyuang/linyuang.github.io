/**
 * ima 知识库白名单筛选器（FR-05 / DEC-04）
 * 规则：默认拒绝；拒绝优先于允许；支持文件夹 ID、单篇 media_id 与显式排除。
 * 设计约束：纯函数、无网络与文件系统副作用，供定时同步与 TDD 共用。
 */
// @spec FR-05 @decision DEC-04
// @guard tests/ima-whitelist.test.mjs

const asSet = (list) => new Set(Array.isArray(list) ? list : []);

/** 仅按白名单规则筛选（不含正文质量判断），用于决定哪些文档需要拉取正文。 */
export function filterByWhitelist(items, whitelist = {}) {
  const allowFolders = asSet(whitelist.allowedFolderIds);
  const allowMedia = asSet(whitelist.allowedMediaIds);
  const denyFolders = asSet(whitelist.deniedFolderIds);
  const denyMedia = asSet(whitelist.deniedMediaIds);

  return items.filter((item) => {
    const path = Array.isArray(item.folder_path_ids) ? item.folder_path_ids : [];
    if (denyMedia.has(item.media_id)) return false;
    if (path.some((id) => denyFolders.has(id))) return false;
    if (allowMedia.has(item.media_id)) return true;
    return path.some((id) => allowFolders.has(id));
  });
}

/** 正文质量闸门：过滤占位草稿与过短内容，避免白名单误放未整理笔记。 */
export function isPublishable(doc, whitelist = {}) {
  const minBodyChars = Number.isFinite(whitelist.minBodyChars) ? whitelist.minBodyChars : 100;
  const title = String(doc.title || '').trim();
  if (whitelist.skipUntitled !== false && (!title || /^未命名笔记$/.test(title))) return false;
  if ((doc.body_chars ?? 0) < minBodyChars) return false;
  return true;
}

/** 白名单筛选 + 正文质量闸门，返回最终可发布文档列表。 */
export function selectDocuments(items, whitelist = {}) {
  return filterByWhitelist(items, whitelist).filter((item) => isPublishable(item, whitelist));
}
