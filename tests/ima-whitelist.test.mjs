// @spec FR-05 @decision DEC-04
// @guard src/ima-whitelist.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterByWhitelist, isPublishable, selectDocuments } from '../src/ima-whitelist.mjs';

const TS_FOLDER = 'folder_7543596676812758';
const W2_FOLDER = 'folder_7543601139548730';
const W3_FOLDER = 'folder_7543598291637476';
const ESLINT = 'note_cls1_e55edf5f5940d4cab22d8760c3531d1e_7543598073511963';
const UNIT = 'note_cls1_e55edf5f5940d4cab22d8760c3531d1e_7543597784105882';
const W2_NOTE = 'note_cls1_e55edf5f5940d4cab22d8760c3531d1e_7543601181493822';
const W3_NOTE = 'note_cls1_e55edf5f5940d4cab22d8760c3531d1e_7543598325171953';

const ITEMS = [
  { media_id: ESLINT, title: 'eslint', folder_path_ids: [TS_FOLDER], body_chars: 8828 },
  { media_id: UNIT, title: '单元测试', folder_path_ids: [TS_FOLDER], body_chars: 807 },
  { media_id: W2_NOTE, title: '2026.12.12', folder_path_ids: [W2_FOLDER], body_chars: 4290 },
  { media_id: W3_NOTE, title: '未命名笔记', folder_path_ids: [W3_FOLDER], body_chars: 108 },
];

const base = () => ({
  allowedFolderIds: [],
  allowedMediaIds: [],
  deniedFolderIds: [],
  deniedMediaIds: [],
  minBodyChars: 100,
  skipUntitled: true,
});

test('FR-05 默认拒绝：白名单为空时不放行任何文档', () => {
  assert.deepEqual(filterByWhitelist(ITEMS, base()), []);
});

test('FR-05 按文件夹放行整目录，并递归命中子文件夹', () => {
  const cfg = { ...base(), allowedFolderIds: [TS_FOLDER] };
  const selected = selectDocuments(ITEMS, cfg);
  assert.deepEqual(selected.map((x) => x.media_id), [ESLINT, UNIT]);
});

test('FR-05 显式排除优先于文件夹放行', () => {
  const cfg = {
    ...base(),
    allowedFolderIds: [TS_FOLDER, W3_FOLDER],
    deniedMediaIds: [W3_NOTE],
    deniedFolderIds: [],
  };
  const selected = selectDocuments(ITEMS, cfg);
  assert.deepEqual(selected.map((x) => x.media_id), [ESLINT, UNIT]);
});

test('FR-05 单篇放行可独立于文件夹规则生效', () => {
  const cfg = { ...base(), allowedMediaIds: [W2_NOTE] };
  assert.deepEqual(selectDocuments(ITEMS, cfg).map((x) => x.media_id), [W2_NOTE]);
});

test('FR-05 拒绝文件夹优先于单篇放行', () => {
  const cfg = { ...base(), allowedFolderIds: [W2_FOLDER], deniedFolderIds: [W2_FOLDER], allowedMediaIds: [W2_NOTE] };
  assert.deepEqual(selectDocuments(ITEMS, cfg), []);
});

test('FR-05 过滤占位草稿与过短正文', () => {
  assert.equal(isPublishable({ title: '未命名笔记', body_chars: 500 }, base()), false);
  assert.equal(isPublishable({ title: 'eslint', body_chars: 50 }, base()), false);
  assert.equal(isPublishable({ title: 'eslint', body_chars: 500 }, base()), true);
});
