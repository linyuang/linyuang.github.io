# AGENTS.md — 给参与本项目 AI Agent 的阅读与协作规范

> 本文件是项目入口契约。任何 AI Agent 在修改本仓库代码前，必须先完整阅读本文件、
> `docs/SPEC.md`（SDD 唯一事实源）、`docs/TRACEABILITY.md`（双向追溯矩阵）、
> `docs/DESIGN.md`（立意与背景）与 `docs/PLAN.md`（实施计划）。

## 1. 项目定位

`2026-12-27-10-01-43`：2026-12-27-10-01-43

## 2. 必须遵守的工作流（TDD 铁律）

1. **先立项，后写代码**：需求变更先更新 `docs/DESIGN.md` 与 `docs/PLAN.md`。
2. **RED → GREEN → REFACTOR → Commit**，一个循环只解决一个行为：
   - 先写描述期望行为的测试，运行测试确认**失败原因是功能尚未实现**；
   - 再写最少代码让测试转绿，不提前实现未测特性；
   - 在测试保护下重构，重构后必须仍全绿；
   - 每个循环独立提交，提交信息采用中英双语格式（见 §2.4）。
3. **测试前写出的业务代码一律删除**，从测试重新推导实现。
4. **禁止**：先实现后补测试、只凑覆盖率的空测试、跳过 RED 直接提交、隐瞒失败。
5. 提交前必须执行项目验证命令（如 `npm run verify`），且必须包含 `npm run trace` 或 `node scripts/check-traceability.mjs`。
6. **禁止类型强行断言**（TS 项目）：禁用 `as` 与 `<T>` 断言，详见 §2.1。
7. **代码必须补充注释**：方便人为阅读理解，规则详见 §2.2。
8. **用户纠正自动沉淀为开发规则**：见 §2.3，每次收到可泛化的纠正/补充都必须更新本文件。
9. **提交备注必须含中文版并附需求标识**：见 §2.4，方便国内开发者阅读与溯源。
10. **SDD 变更门禁**：改代码前必须完成需求溯源，防止无据改动与错改专门写法；见 §2.5。

### 2.1 类型安全规则（强制，TS 项目）

- **禁止** `as T`、`as unknown as T`、`<T>value` 等任何强制类型断言；禁止在配置里放宽该 ESLint 规则。
- 允许的替代手段（按优先级）：类型守卫、`in` 窄化、泛型与显式类型标注、`satisfies`、先判空/判类型再使用。
- 仅测试「运行时非法入参校验」时，允许带说明的 `// @ts-expect-error <原因>`，不得使用 `as never`。

### 2.2 代码注释规则（强制）

- **源码文件头**：说明模块职责、主流程与设计约束。
- **导出 API**：接口字段与导出函数使用 JSDoc，写清语义、默认值、边界条件与失败行为。
- **关键逻辑行内注释**：解释「为什么这样实现」，重点覆盖兼容性决策、并发/防重入、防死循环、错误透传等非显然逻辑。
- **注释语言**：与项目文档一致，使用简体中文；术语、类型名、配置项保留原文。
- **禁止**：逐行复述代码、无信息量注释、与实现不一致的过时注释。修改逻辑时必须同步修正相关注释。
- **SDD 溯源锚点（强制）**：关键逻辑与专门写法上方须标注 `@spec FR-XX`、`@decision DEC-XX`、`@guard <tests/xxx.test.*>`，使任意代码改动都能反查 `docs/SPEC.md` 与 `docs/ADR/`；新增锚点所用编号必须已在 SPEC 定义，且由追溯校验自动校验。

### 2.3 规则沉淀机制（强制）

- 用户后续提出的每一点纠正与补充，只要能抽象为通用开发规则，必须**总结并写入本文件**（§2 或对应章节），并按需同步 `docs/DESIGN.md`、`docs/PLAN.md`、`README.md`。
- 规则更新与代码修改一并提交；回复中简要说明沉淀了哪条规则。
- 评审与迭代时也需核对新规则是否被遵守，避免规则只停留在文档中。

### 2.4 Git 提交备注规范（强制）

- **格式**：`<type>(<scope>): <English summary> | <中文摘要> [FR-xx][DEC-xx]`
  - 保留 Conventional Commits 英文前缀（`feat` / `fix` / `test` / `refactor` / `docs` / `chore` / `merge`），兼容工具链与历史检索；
  - `|` 后必须附简体中文摘要，方便国内开发者阅读；中英文摘要语义须一致；
  - 涉及具体需求或决策的提交须附 `[FR-xx]` / `[DEC-xx]` 标识，多个 ID 逐个列出，不使用范围省略号；纯文档/工程基线提交可省略标识。
- **正文（可选）**：复杂变更在空行后用中文说明动机、关键决策与影响范围。
- **历史策略**：已推送的公开仓库提交不改写历史、不 force push；新规则适用于此后所有提交。

### 2.5 SDD 变更门禁（强制）

任何代码改造前必须按顺序完成以下四步，不允许跳过：

1. **定位溯源**：在 `docs/TRACEABILITY.md` 中定位改动代码对应的 `FR-xx` / `DEC-xx`，阅读 `docs/SPEC.md` 中该需求条目与 `docs/ADR/DEC-xx.md`（若涉及专门写法）全文。
2. **判断意图**：明确本次是「按规格扩展」还是「修订规格」。若触及 ADR 的「禁止回退提示」或核心不变量，视为规格修订，必须先停下来征询用户确认，禁止静默改写专门写法。
3. **先改规格，后改代码**：规格修订时先更新 `docs/SPEC.md`（旧条目标 `SUPERSEDED`、**新增新 ID，不复用不重排**）、对应 ADR、`docs/TRACEABILITY.md` 与 `docs/PLAN.md`，评审通过后再动代码；局部实现优化也须核对 `@spec` / `@decision` / `@guard` 锚点是否同步。
4. **测试先行与提交绑定**：按 TDD 先写绑定该 ID 的失败测试（RED），再实现（GREEN）；提交备注按 §2.4 附 `[FR-xx][DEC-xx]`。

**自动化门禁**：`node scripts/check-traceability.mjs`（或 `npm run trace`）校验 SPEC 定义、ADR 一一对应、源码锚点合法性、`@guard` 文件存在性、测试覆盖与双向矩阵完整性；已接入项目验证命令。校验失败即视为规则违规，禁止提交。

### 2.6 头脑风暴默认策略

- **新增需求默认先头脑风暴，用户可随时跳过**：新增需求或规格修订时，先提问澄清需求、探索至少 2 个替代方案与取舍、分块确认设计，再落入 `docs/SPEC.md` 与 ADR，之后进入 §2.5 门禁与 TDD；用户说「跳过头脑风暴，按 X 规格直接做」时可直接实施。规格已明确的缺陷修复、机械重构与文档同步无需头脑风暴。
- 若项目内置 `.workbuddy/skills/superpowers/` 工程方法论技能，以本项目目录为工作区打开时由 WorkBuddy 自动识别，团队成员无需本地安装；技能不可用时按本文件内联纪律执行，不阻断开发。技能只提供方法论，不替代 SPEC/ADR/TRACEABILITY。

## 3. 常用命令（按项目实际工具链补充）

| 命令 | 作用 |
|---|---|
| `node scripts/check-traceability.mjs` | SDD 追溯校验（SPEC / ADR / 锚点 / 测试 / 矩阵一致性） |
| `node --test tests/*.test.mjs` | 全量 TDD 测试（12 项，纯本地夹具） |
| `.tools/hugo/hugo.exe --minify --source ./src/site --destination "$(pwd)/public"` | 构建 Hugo 站点到仓库根目录 public |
| `node scripts/verify.mjs` | 项目验证命令：校验部署工作流与构建产物，ERROR 须为 0 |
| `python3 <skill>/scripts/check_personal_blog_site.py docs/个人博客建站方案.md` | 建站方案自检，须 ERROR 0 / WARN 0 |

## 4. 目录约定

```
docs/SPEC.md                # SDD 唯一事实源：FR / OUT / DEC 稳定编号
docs/ADR/DEC-xx.md          # 每项专门写法的架构决策记录
docs/TRACEABILITY.md        # 双向追溯矩阵（需求 ↔ 测试 ↔ 代码）
docs/DESIGN.md              # 立意、API 契约、背景与已知限制（引用 SPEC ID）
docs/PLAN.md                # 可执行的 TDD 任务清单（绑定 FR/DEC）
scripts/check-traceability.mjs # SDD 追溯自动校验（零依赖）
sdd.config.json             # 追溯校验配置（源目录/测试目录/扩展名/命名模式）
AGENTS.md                   # 本文件
README.md                   # 面向人的使用说明
```

## 5. 核心不变量（随项目立项补充）

> 立项后在本节列出本项目不可随意破坏的核心不变量，每条与 `docs/SPEC.md` 的 ID 对应，
> 编号映射见 `docs/TRACEABILITY.md`；修改前按 §2.5 完成溯源，禁止静默回退专门写法。

- **INV-01（FR-01 / DEC-02）**：正文以 Markdown 源文件存放在 `src/site/content/`，图片独立存放于 `src/site/static/images/`；数据库不得成为唯一副本。
- **INV-02（FR-02 / DEC-01）**：构建产物必须包含全文 RSS（`index.xml`）、`sitemap.xml` 与指向主域的 canonical，生成器替换不得破坏该输出契约。
- **INV-03（FR-03 / DEC-02）**：站内不放二维码、外部联系方式与第三方水印；评论默认审核后展示，统计优先无 Cookie 并在隐私政策告知。
- **INV-04（FR-04）**：部署仅由 `main` 分支触发，使用内置 `GITHUB_TOKEN`，不得硬编码个人访问密钥。
- **INV-05（FR-02 / DEC-03）**：`src/site/hugo.toml` 的 `baseURL` 是主域唯一事实源，校验脚本必须读取该配置，不得另写死域名；阶段一使用 `https://linyuang.github.io/`。
- **INV-06（FR-05 / DEC-04）**：ima 同步必须默认拒绝，白名单外置在 `config/ima-whitelist.json`，拒绝规则优先于允许规则；不得在白名单为空时放行文档。
- **INV-07（FR-06）**：ima 文章以 `ima_media_id` 与正文 SHA-256 做增量判定，front matter 必须保留这两个字段；未通过合规校验与构建校验的改动不得提交推送。

## 6. 测试约定

- 禁止真实网络与不可逆外部副作用；测试必须断言具体行为而非仅凑覆盖率。
- 每个测试文件顶部声明对应的 TDD 循环编号与行为描述，并标注所覆盖的 `@spec FR-xx`（或用例名以 `FR-xx` 开头），供追溯校验识别。
- 注释行中的 `@spec` / `@decision` / `@guard` 锚点视为正式契约；字符串里的伪锚点不算数。

## 7. 评审与迭代

- 每完成一个循环做三段式评审：① **规格符合度**（逐 ID 核对 `docs/SPEC.md` 与 `docs/TRACEABILITY.md`）② **决策守护**（核对 `docs/ADR/` 的专门写法是否被无意违反、源码锚点是否同步）③ **代码质量**（可读性 / DRY / YAGNI）；提交前核对 §2 全部规则。
- 评审问题按 Critical（阻断）/ Major / Minor 分级；Critical 必须修复后验证全绿才允许继续。
- 新增特性时先按 §2.5 修订 `docs/SPEC.md`（新增 ID）、对应 ADR、`docs/TRACEABILITY.md`、`docs/DESIGN.md` 与 `docs/PLAN.md`，再开新 TDD 循环，并同步更新本文件。
