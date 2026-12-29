// @spec FR-06 @decision DEC-04
// @guard src/ima-sync.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applySync, buildPostMarkdown, contentHash, planSync, slugFor } from '../src/ima-sync.mjs';

const ROOT_FOLDER = 'folder_7543596605527218';
const TS_FOLDER = 'folder_7543596676812758';
const ID = 'note_cls1_e55edf5f5940d4cab22d8760c3531d1e_7543598073511963';

const whitelist = () => ({
  allowedFolderIds: [ROOT_FOLDER],
  allowedMediaIds: [],
  deniedFolderIds: [],
  deniedMediaIds: [],
  minBodyChars: 100,
  skipUntitled: true,
  idDirectory: {
    folders: {
      [ROOT_FOLDER]: '学习（根目录）',
      [TS_FOLDER]: '学习/typescript',
    },
  },
});

const doc = (body = '## 一、准备\n\n安装 eslint 与相关依赖，然后创建配置文件并编写执行指令。'.repeat(3)) => ({
  media_id: ID,
  title: 'eslint',
  folder_path_ids: [ROOT_FOLDER, TS_FOLDER],
  body,
});

test('FR-06 从 media_id 生成稳定英文 slug 与内容哈希', () => {
  assert.equal(slugFor(ID), 'ima-7543598073511963');
  assert.equal(contentHash('abc'), contentHash('abc'));
  assert.notEqual(contentHash('abc'), contentHash('abd'));
});

test('FR-06 生成含来源追溯字段的 Hugo front matter', () => {
  const md = buildPostMarkdown(doc(), whitelist(), '2026-12-29T18:00:00+08:00');
  assert.match(md, /^---\n/);
  assert.match(md, /title: "eslint"/);
  assert.match(md, /ima_media_id: "note_cls1_/);
  assert.match(md, /ima_content_hash: "[0-9a-f]{64}"/);
  assert.match(md, /categories: \["技术"\]/);
  assert.match(md, /tags: \["typescript"\]/);
  assert.match(md, /draft: false/);
});

test('FR-06 增量同步：首次创建、无变化跳过、内容变更修订', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ima-sync-'));
  try {
    const posts = join(dir, 'posts');
    mkdirSync(posts, { recursive: true });
    const cfg = whitelist();
    const date = '2026-12-29T18:00:00+08:00';

    const first = planSync([doc()], cfg, posts, date);
    assert.equal(first.toCreate.length, 1);
    assert.equal(first.toUpdate.length, 0);
    applySync(first, posts);
    const file = join(posts, `${slugFor(ID)}.md`);
    assert.ok(readFileSync(file, 'utf8').includes('ima_media_id:'));

    const second = planSync([doc()], cfg, posts, date);
    assert.equal(second.toCreate.length, 0);
    assert.equal(second.toUpdate.length, 0);
    assert.equal(second.toSkip.length, 1);

    const changed = planSync([doc('## 一、准备\n\n新增了配置说明与反垃圾设置。'.repeat(8))], cfg, posts, date);
    assert.equal(changed.toUpdate.length, 1);
    applySync(changed, posts);
    assert.ok(readFileSync(file, 'utf8').includes('新增了配置说明'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('FR-06 白名单与草稿过滤在同步计划中生效', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ima-sync-'));
  try {
    const posts = join(dir, 'posts');
    mkdirSync(posts, { recursive: true });
    const cfg = whitelist();
    const items = [
      doc(),
      { media_id: 'other', title: '未命名笔记', folder_path_ids: [ROOT_FOLDER], body: '短' },
      { media_id: 'outside', title: '私人草稿', folder_path_ids: ['folder_outside'], body: '正文'.repeat(100) },
    ];
    const plan = planSync(items, cfg, posts, '2026-12-29T18:00:00+08:00');
    assert.equal(plan.toCreate.length, 1);
    assert.equal(plan.toCreate[0].media_id, ID);
    assert.equal(plan.rejected.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
