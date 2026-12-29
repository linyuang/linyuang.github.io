/**
 * 项目总校验入口（FR-01 / FR-02 / FR-03 / FR-04）
 * 主流程：校验部署工作流 → 校验构建产物完整性与展示规范 → 输出可读结果。
 * 设计约束：纯本地文件检查，无网络副作用；CI 与本地共用同一入口。
 */
import { verifyWorkflow } from '../src/verify-workflow.mjs';
import { readBaseURLFromHugoConfig, verifySite } from '../src/verify-site.mjs';

// @spec FR-04 @guard tests/deploy-workflow.test.mjs
const workflow = verifyWorkflow('.github/workflows/deploy.yml');
const baseURL = readBaseURLFromHugoConfig('src/site/hugo.toml');
const site = verifySite('./public', { baseURL });
const errors = [...workflow.errors, ...site.errors];
for (const error of errors) console.error(`ERROR ${error}`);
console.log(`站点校验完成：页面 ${site.pages} 个，ERROR ${errors.length} 条`);
process.exit(errors.length === 0 ? 0 : 1);
