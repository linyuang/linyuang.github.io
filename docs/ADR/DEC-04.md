# DEC-04：ima 白名单采用默认拒绝、拒绝优先、文件夹与单篇双轨策略

- 状态：已采纳（2026-12-29）
- 守护测试：`tests/ima-whitelist.test.mjs`

## 背景

自动同步从 ima「学习」目录取文章，但目录内同时存在整理好的技术笔记、周记式片段与占位草稿。逐篇维护 `media_id` 白名单在笔记增多后成本高，而整目录无条件放行又有误公开风险。

## 决策

1. 白名单外置在 `config/ima-whitelist.json`，代码不硬编码任何文件夹 ID 或文档 ID。
2. 默认拒绝：只有命中 `allowedFolderIds`（按 `folder_path_ids` 递归）或 `allowedMediaIds`（单篇）的文档才进入取正文环节。
3. 拒绝优先：`deniedMediaIds` > `deniedFolderIds` > `allowedMediaIds` > `allowedFolderIds`，可在放行的大文件夹内排除个别草稿或子目录。
4. 正文质量闸门：`minBodyChars`（默认 100）与 `skipUntitled`（跳过「未命名笔记」及空标题）作为第二道防线，防止白名单误放占位内容。

## 取舍

- 按文件夹放行减少维护量，新增笔记自动纳入；但新写入的草稿也会进入候选，故需配合拒绝列表与质量闸门，并在提交前经过展示合规校验。
- 按 `media_id` 而非标题匹配，避免改名或重名导致错发或漏发；自动化取数时需为每个文档构造从根到父级的 `folder_path_ids`。

## 禁止回退提示

不得把白名单规则内联进同步脚本，也不得在白名单为空时默认放行目录；任何优先级调整必须先改 `docs/SPEC.md` 与本 ADR，并保持 `tests/ima-whitelist.test.mjs` 全绿。
