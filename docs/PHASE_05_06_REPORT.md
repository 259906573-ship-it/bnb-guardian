# AGENT GUARDIAN — PHASE 05 & 06 REPORT

2026 年 12 月 4 日，北京时间。**NO-GO — V1.0.3 发布候选已构建，正式主网发布仍有阻碍。** 本地已通过 74 项 Node/合约回归和 13 项 Chrome 端到端测试。BSC 业务联调执行公开数据只读，所有合约业务写入均在 Chain 31337。现有 V0.0.3 服务继续运行。

## 交付与验收

| 检查项 | 状态 | 结果 |
| --- | --- | --- |
| 1. Phase 04 补充验收 | DONE | 基线 HEAD `6e5041c1a97eec3b42769d282906f5da7e74d1de`，复跑 68/68。Vite 8、原生 ES 模块/CSS、自托管 Geist、ethers，以及 Node/Worker/Pages 构建栈延续。八个原有页面保留，新增两条路径。五个宽度、双语和 9 张原截图及分享卡均有验收记录。 [Phase 04 报告](PHASE_04_REPORT.md) |
| 2. 当前版本、分支和 Commit | DONE | **V1.0.3**，`agent-guardian-v1`。候选实现 Commit `05c95c03e28459f5888634003efe579182b4e74c`。最终验收提交和校验摘要写入交付目录的 `INTEGRITY.txt`。 [版本来源](../src/version.js) |
| 3. 新手引导 | DONE | 首页 Get Started → Verify → Scan → Passport。390 px Chrome 在真实 BSC 完成身份核验、扫描与下载。名称单查显示登记状态，输入已知地址可核对。 |
| 4. 前端体验 | DONE | 单层导航，移动菜单，地址缩略及复制，哈希换行，JSON 和调用参数折叠，保留键盘跳转，日期统一标注 UTC。小创形象和深色风格沿用。 [前端入口](../web/app.js) · [页面](../web/views.js) |
| 5. 扫描摘要 | DONE | 由已读资产和授权对数动态汇总。Venus 无覆盖仓位、数据缺失和实际风险分别显示。总分为 null 保持未知，已确认的高风险项单独突出。 [扫描视图](../web/views.js) |
| 6. Passport 分享及核验 | IN PROGRESS | 注册指引、回执链接、高级详情和本地分享卡已通过。Canvas 二维码已独立解码，浏览器用测试桩验证 HTTPS URL 与刷新后的状态变更。实际 BSC Registry 与正式 HTTPS origin 尚未配置，公开扫码链路待验。 |
| 7. Policy | DONE | 默认查看原生 BNB 额度、目标、无限额度限制、未知合约限制及人工确认。底层 wei、哈希、JSON 和 calldata 折叠。界面明确限制不覆盖 ERC-20 金额和 Gas，链上登记供接入方使用。 [Policy](../web/workbench.js) |
| 8. 预检查结果绑定 | DONE | 提案摘要绑定钱包、目标、链、value、calldata 和预期策略。结果摘要另外绑定 Registry、实际策略、区块、有效期与决策。浏览器核对两个摘要，遇到表单上下文变化、异步旧响应或到期撤下当前结果。单独显示等待本人确认，已去除容易误解的人工审阅 PASS。 [预检查](TRANSACTION_PRECHECK.md) |
| 9. Developers 与 Quick Start | DONE | 示例使用运行环境的 origin。独立 Node 示例构造未签名提案，本地实测无限额度授权得到 DENY → STOP。生产静态产物已扫描，示例地址没有本机 origin 或 Mock Registry 地址。 [接入文档](MCP_INTEGRATION.md) · [示例程序](../scripts/examples/agent-integration.mjs) |
| 10. 合约内部安全审查 | DONE | 完成逐函数审查、Slither 和本地不变量验证。详见下文。 |
| 11. Worker、后端与 MCP 安全审查 | DONE | 同源 POST、正文和 RPC 响应大小限制、RPC 白名单及上下文绑定已核对。限流和信任边界见下文。 |
| 12. 依赖高危项 | BLOCKED | 生产 `npm audit --omit=dev` 0 项。Hardhat 工具链仍有 3 条高危，归因同一 Zod 公告。 |
| 13. 环境隔离 | DONE | 本地演示 31337，主网只读 56，旧监控链 97。部署入口拒绝误设 local 的请求，浏览器未提供 RPC 或 Registry 切换。主网未部署时 UI 和可用 RPC 下的 API 返回 `NOT_DEPLOYED`。 |
| 14. 自动化回归 | DONE | `npm run test:all` 74/74（Node 49/49，合约及集成 25/25）。另跑的主网 Fork 1 项失败，独立记录。 |
| 15. 浏览器端到端 | DONE | Chrome Playwright 13/13，涵盖 10 路径、双语、375/390/768/1024/1440 px。真实读链和本地 Registry、二维码验证分别标注。 |
| 16. Mainnet Release Candidate | IN PROGRESS | 已导出 ABI、创建字节码、immutable 位置、Standard JSON 与候选清单，完成只读估算。未有主网地址或回执，主网 Fork 未通过。 |
| 17. 参数及费用 | DONE | Chain 56、官方身份合约及构造参数格式已核对。只读估算 `2,258,947` Gas，费率 `0.05 gwei`，约 `0.00011294735 BNB`，20% Gas 预算 `0.00013553685 BNB`。实际公开参数待负责人核定。 [部署计划](MAINNET_RELEASE_CANDIDATE.md) |
| 18. Cloudflare 发布与回滚 | IN PROGRESS | 本地 Pages/Worker 构建和 D1 三个迁移通过。10 条 SPA、CSP、缓存、6 个 MCP 工具及 D1 预算已验。隔离 Workerd 的 Chain 97 Cron 在上游读取时失败，远端预览和 HTTPS 未验。方案含独立项目、D1、Worker、变量及回滚步骤。 |
| 19. 真实链上用户统计 | DONE | 统计器仅接受 Chain 56，核对活动时间、确认块、Registry、事件、回执及历史身份。测试涵盖去重、失败交易排除、拒绝本地链和归档不足。主网数据等待项目合约部署。 [统计程序](../scripts/security/participation.js) |
| 20. GitHub 同步 | BLOCKED | HTTPS dry-run 曾返回缺少密码，后续请求也出现 TLS 失败。GitHub 只读 API 实查只有 `main`，指向 `88b6736684781bcc277a4e963fe60edb7d446701`。候选分支保存在本地。 |
| 21. Bundle 及源码 ZIP | DONE | 完整 Bundle 独立克隆并比较 HEAD、树和主分支。源码 ZIP 按已提交源码生成，校验每项的 Git blob 和整包 SHA-256。字节长度、哈希和文件名见交付目录 `INTEGRITY.txt`。 |
| 22. 剩余阻碍 | BLOCKED | Hardhat 开发依赖、兼容归档 RPC、Cloudflare 远端权限与 Chain 97 预览 Cron、主网 Registry 与真实钱包验收，及最终 Docker 镜像复验。 |
| 23. 负责人操作 | TODO | 恢复 GitHub 和 Cloudflare 登录。核定仓库许可证、管理员及签发者策略、RPC 与正式域名。审批发布前完成下文核对。 |
| 24. Phase 07 上线建议 | TODO | 先完成依赖风险处置、归档 Fork、隔离预览和最终镜像复验。核定所有签名地址并取得明确授权后，部署 Registry、BscScan 验证、由本人验收正常钱包写入，最后启用公开分享和统计。 |

## 智能合约内部安全审查

- **身份与越权。** 构造函数在 Chain 56 锁定官方地址。创建、更新以 `msg.sender` 为键并要求实时持有 Agent ID。吊销和禁用也只作用于调用者，失去身份后仍可收回自己的记录。生效判断实时检查持有状态，重新获得身份时仍满足其余条件的旧记录可能重新生效。策略版本从 1 单调增长，禁用不重置计数。 [合约](../contracts/AgentGuardianRegistry.sol)
- **签发与重放。** EIP-712 域含名称、版本、链和合约地址，证明含钱包、签发者、报告哈希、规则、扫描块、有效期、nonce、deadline 和签发代次。登记、更新和撤销消耗或推进 nonce。停用签发者会使其历史代次的当前报告失效，重新启用也不恢复该代次。 [签发代码](../contracts/AgentGuardianRegistry.sol)
- **管理员与资产。** `setIssuer` 由 Owner 设置或停用签发者。继承的 `transferOwnership` 由 Owner 发起，`acceptOwnership` 由 pending owner 接受，`renounceOwnership` 禁用。管理员没有代用户更新或撤销的权限。合约没有 payable、receive、fallback 或提款函数，也没有代币转移方法。外部强制送入的原生币或直接转入的 ERC-20 可能滞留。
- **有效期、外部依赖及 Gas。** 出具报告时核对非零哈希、规则版、扫描块及未来截止时间。UI 草稿限制最长 30 天，合约接受用户指定的未来时间，长期自报仍只是自报。策略白名单最多 24 个且严格排序唯一。链上身份外部调用失败会回滚，后端保留未知。外部身份服务中断会阻止创建、更新和验证。签发者的 ERC-1271 调用失败可能阻止该路径，首发可在无签发者状态下使用自报。
- **工具与性质检查。** Slither 0.11.6 基于最终 Hardhat 的 Solidity 0.8.34 AST 和编译输出，运行 102 个检测器，12 项报告，0 高危。4 项中危是两个记录存在性的哨兵比较及两个符合 Solidity 规则的默认零值，人工复核没有确认权限缺陷。7 个时间戳项有关截止时间、启用时间和创建时间哨兵，保留链上时间的边界偏差。1 个信息项是检查成功与返回长度的静态调用。使用 Chain 31337 做了 32 轮固定种子的额度和策略更新性质检查，断言版本单调和账户隔离。测试也覆盖本地 Passport 创建、更新、撤销及 Policy 创建、更新、禁用。此次属于内部审查。 [合约测试](../test/contracts/registry.test.js) · [集成测试](../test/contracts/security-integration.test.js)

## 后端、MCP 和依赖

- HTTP、MCP 共用规则引擎。对相同交易和同一区块，比较了提案摘要、策略版本和哈希、区块、判断及人工确认字段。无公开签名、广播、RPC 自选或管理员操作入口。正文到 8 KiB 截断，安全 RPC 响应最多 512 KiB，按 15 秒窗口、45 次尝试和 6 并发限制，RPC 读取方法固定。生产 POST 拒绝非同源 Origin，响应不返回跨域许可。配置的 HTTPS RPC 由服务端控制，禁止凭据式 URL 与重定向。 [Worker](../src/worker.js) · [RPC](../src/security/rpc.js)
- IP 限流和 D1 原子更新的全局加权预算限制查询量。生产全局 240 单位/分钟，单次扫描 48 单位。全局限额可能影响高峰可用性。D1 异常拒绝查询，待隔离预览实测负载、Cron 清理和日志保留。D1 后备限流键按窗口哈希，缺少保密盐，仍应按敏感日志管理。
- 普通页面用转义数据和 CSP 渲染。模型只收规则拥有的事实代码和数值，输出只允许排序既有事实。模型失败时回退确定性解读，解释排除在报告哈希之外。关键 RPC 和策略证据不足使交易判断 UNKNOWN 或明确 DENY。可比对原提案、当前策略和时效后再由用户和集成方处理。 [模型降级](../src/security/explanation.js) · [结果绑定](../src/security/precheck.js)
- **CVE-2023-54404 / GHSA-mrhx-c7xc-m3w5** 影响 `zod <4.6.6`，实装 `3.25.76` 经 `hardhat 3.18.0` 和 `@nomicfoundation/hardhat-zod-utils 3.0.9` 引入，形成审计报告三个高危条目。补丁在 Zod 4.6.6，查询时最新 Hardhat 3.24.0 仍要求 `^3.23.8`。锁文件保持兼容，未强制升级。此链负责合约配置、编译、测试及部署草稿准备，不在生产 HTTP、Worker 或浏览器构建的依赖图中。构建仅处理已审阅输入，使用隔离无签名环境。部署端从审核过的固定候选制品核对并签名，签名机无需 Hardhat。依赖风险仍需修复或由负责人审阅隔离证据。 [安全公告](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)
- **历史凭据。** Gitleaks v8.30.1 对所有引用的 Git 历史做了脱敏扫描，初次七条命中均逐项核对为本地示例中 20 字节 ERC-20 合约地址。历史三个归档另做递归文件扫描，未发现秘密凭据。当前源码 ZIP 排除环境文件、旧 ZIP、数据库和临时产物，候选二进制 Bundle 单独交付。扫描覆盖工具规则内的已知模式。

## 端到端场景与剩余验证

| 场景 | 状态 | 验证 |
| --- | --- | --- |
| A 主网身份及安全扫描 | DONE | Chrome 通过已知真实持证地址及 .ai 关联查询，验证 4 种资产、报告哈希和保守评分。 |
| B / C Registry 生命周期 | DONE | Chain 31337 本地合约写入，HTTP 验证创建、更新、撤销和禁用后的当前状态。 |
| D / E 预检查及 MCP | DONE | 有限授权 ALLOW 且等待本人、无限授权 DENY、日额度证据不足 UNKNOWN。MCP 与 HTTP 的交易、策略和区块一致，独立示例遇 DENY 停止。 |
| F 手机端引导 | DONE | 390 px 实查主网身份并下载安全报告。 |
| G Passport 二维码 | IN PROGRESS | 下载了本地分享卡。隔离浏览器用测试桩绘制 HTTPS 二维码、用独立解码器读回 URL，并刷新读取了撤销状态。公开 HTTPS 与 BSC 实际登记待验。 |
| H 结果过期与旧请求 | DONE | 浏览器推进时间使旧判断失效，延迟响应不能覆盖更新提案。钱包、网络、金额及策略版本编辑立即撤下旧结果。 |
| I 故障降级 | DONE | 自动化覆盖 RPC 超时、错误链、快照变化、模型失败，保持保守结果及规则解释。 |
| J 主网未部署状态 | DONE | 主网只读环境的 Registry 状态明确为 NOT_DEPLOYED，页面和 API 没有回落到 Mock。 |

## 发布门槛

1. **可用性。** BSC Fork 复测失败于历史状态。Workerd 独立预览的远程 Chain 97 Cron 和健康读取失败，原有正式 `/healthz` 已只读核验 V0.0.3、Chain 97、心跳正常。Docker 初次构建曾拉取并安装生产依赖成功，最终提交的复验遇 Docker Hub Registry 或授权服务 EOF。需重跑最终制品。 [健康入口](https://bnb-guardian.pages.dev/healthz)
2. **权限和真实钱包。** Wrangler 的只读登录查询显示令牌过期，当前网络无法刷新。负责人在自己的终端完成 `wrangler login`。GitHub 可执行 `gh auth login --hostname github.com --git-protocol https --web` 和 `gh auth setup-git`，确认对仓库有 Write，再用 `git push origin agent-guardian-v1:agent-guardian-v1`。本机官方 CLI v1.11.0 已验证 preview 参数，钱包状态只读查询返回 `NETWORK_ERROR`、`fetch failed`。
3. **开源与上线授权。** 仓库根目录没有 LICENSE。合约 SPDX 为 MIT，应用仓库许可与品牌素材分发范围需由负责人决定。待兼容归档 RPC、依赖处置、隔离预览与签名账户准备完成，才能提交正式部署审批。 [发布与回滚](MAINNET_RELEASE_CANDIDATE.md)
