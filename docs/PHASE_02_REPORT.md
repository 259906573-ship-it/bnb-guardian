# AGENT GUARDIAN — PHASE 02 REPORT

2026 年 12 月 4 日，北京时间。Agent Guardian V1.0.0 的 Phase 02 工程交付已完成。持证钱包真实交互、公共链部署和主网 Fork 的状态见下表及说明。

## 1. GitHub 和 Cloudflare 权限

- **BLOCKED** GitHub 公开读取成功，连接器未能确认协作者权限，Git push dry-run 无 HTTPS 凭据。远端只看到原有 main。
- **DONE** Cloudflare OAuth 覆盖项目账号并具有 Workers、Pages、D1 写入 scope。读取到 `bnb-guardian` Pages、后台 Worker 的两个部署记录和 D1 数据库信息。后台检查为只读，无实际写入测试。

## 2. 开发分支及 Commit

**DONE** 持久化工作区为 `/Users/kevin/Documents/ChatGPT/bnb`。分支 `agent-guardian-v1`，代码提交 `54f05bf92f0f5879b271b9b00d06d86fbc23ecb1`。验收文档另外提交，当前完整历史可用 `git log -2 --oneline` 核对。

## 3. Phase 01 遗留项

**DONE** 已初始化工作区、创建开发分支、保存自动核验通过的 Git bundle、写入 AGENTS.md、六份阶段文档及环境配置。远端和本地 `main`、本地 `baseline-v0.0.3` 均指向 `88b6736684781bcc277a4e963fe60edb7d446701`。备份位于 `.git/bnb-guardian-V0.0.3.bundle`。

## 4. 官方 Agentic Wallet 调用路径

**DONE** 本人在 Binance App 领取 `.ai`、开启并确认 Developer Mode。核对钱包地址和额度后，用官方 `baw contract-call preview` 提交 Chain 56、实际钱包地址、已验证的目标合约、零原生值和 calldata。用户检查模拟、风险和授权变化并明确同意，再用该预览的 `requestId` 进入 `execute`。钱包需要二次确认时由本人在 App 操作，最终按回执核对发起地址、目标和业务事件。未找到官方要求第三方合约逐个加白的公开条款。实际能否通过风控待验证。 [官方流程与八项核查](AGENT_ID_INTEGRATION.md)

## 5. Agent Verify

**DONE** `GET /v1/agent/verify?address=…` 提供 Chain 56 的持有状态、余额字符串、官方名称、区块、时间、来源和错误。验证地址格式、返回网络、区块时效和合约代码，读取同一区块的 `balanceOf` 和 `handleOf`。无 Agent ID 返回 200，RPC 异常返回 503 且持有状态为 null。名称失败与余额失败分别报告。 [实现](../src/agent-verify.js) · [路由](../src/worker.js)

## 6. AgentGuardianRegistry.sol

**DONE** 单一非托管注册合约实现地址绑定护照和策略。Chain 56 构造时固定官方身份合约。创建、更新与登记检查调用者是否持有 Agent ID。允许撤销本人护照和禁用本人策略。两步所有权管理只控制签发者名单；用户数据的更新依赖各自地址。无代理，所有业务写入为非 payable。 [合约源码](../contracts/AgentGuardianRegistry.sol)

## 7. ABI 和关键函数

**DONE** 已生成 JSON ABI。身份调用为 `hasAgentId`。护照调用为 `registerPassport`、`updatePassport`、`revokePassport`、`getPassport`、`isPassportValid`。策略调用为 `registerPolicy`、`updatePolicy`、`disablePolicy`、`getPolicy`、`isPolicyActive`。另有 `setIssuer`、`issuers`、`attestationNonces` 和六个业务事件。 [ABI](../deployments/AgentGuardianRegistry.abi.json)

## 8. Passport 数据和信任

**DONE** 存储 Agent 地址、报告哈希、规则版、扫描块、创建/更新时间、有效期、签发者、撤销状态及类型。SelfReported 明确标记本人提交。Attested 要求授权签发者的 EIP-712 证明，域绑定链和合约，结构绑定 Agent、报告、nonce、有效期及签发者代次。停用签发者使所属代次的报告失效。 [信任与密钥管理](SECURITY.md)

## 9. Policy 数据和执行边界

**DONE** 存储每日及单笔原生币额度、最多 24 个允许目标、人工确认标记、未知合约及无限授权标记、版本、哈希、生效时间和禁用状态。链上字段足以重算政策哈希。策略用于接入方的预检查；钱包保留自己的执行决定。 [字段与哈希规范](ARCHITECTURE.md)

## 10. 合约测试

**DONE** Mock 合约 19/19。覆盖身份不可用、无身份和地址隔离，报告状态、两种签发类型、授权与撤销代次、签名域、Nonce 和到期，策略哈希、额度、版本和事件，以及管理员权限与拒收 BNB。

## 11. 原有回归

**DONE** 原有 26/26，新 Node 测试 6/6，合计 Node 32/32。干净源码快照重新安装锁定依赖，完整 51/51。Docker 构建和运行正常，镜像内旧 `/healthz` 及新版 Verify 均返回 200。

## 12. Mock、Fork、测试网及主网

- **DONE** 在 Chain 31337 本地部署和执行了 Registry 测试。
- **DONE** 主网只读样本在区块 `137229331` 验证官方余额为 1 和名称解析成功。另在本地 Node、Pages 和 Docker 验证无 Agent ID 返回 200。样本只有读操作。
- **BLOCKED** 三个 BSC 公共 RPC 的 Fork 分别出现历史 trie 缺失、Fork 读取合约失败和 HTTP 429。保留 Fork 脚本，需兼容的归档端点。
- **DONE** 本地 Pages/Worker 共享 D1 的 Chain 97 Cron 联调，两个服务读到同一心跳区块 `146363508`。这是本地运行时读测试链。
- **TODO** 公共测试网部署。**BLOCKED** 新项目实际主网钱包交互，等待已验证合约、真实持证钱包和授权。本机官方 CLI 的只读状态检查返回 `NETWORK_ERROR`。

## 13. 安全修复

**DONE** 旧订阅签名重复请求复用首次持久化报告和哈希，竞争写入测试使用真实 SQLite。旧身份与新版链上证明分开。Verify 加全局预算，公开监控可配置为只显示状态，精确授权草稿走只读仿真。Docker 补齐迁移和可写目录，支持绑定容器接口。生产 D1 配额与负载尚无新版流量数据。 [安全设计](SECURITY.md)

## 14. 依赖审计

**DONE** 生产依赖 `npm audit --omit=dev` 为 0 项。全量仍有 3 个高危条目，来自 Hardhat 用到的 Zod 3 和上游链路。当前补丁位于不兼容的 Zod 4 版本，保留兼容依赖。受影响的开发验证路径未暴露给生产 HTTP，编译和测试仅运行审阅过的仓库输入。已升级 ethers 和 Wrangler，并将 `ws`、`tmp` 兼容锁定到 8.23.1、0.2.7。 [锁文件](../package-lock.json) · [Zod 安全公告](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)

## 15. 预计主网部署成本

**DONE** Chain 56 只读估算为 **2,258,947 Gas**。同期费率 **0.05 gwei**，费用约 **0.00011294735 BNB**，考虑 20% Gas 余量约 **0.00013553685 BNB**。采用公开测试构造参数，不涉及签名或广播。Mock 的实测构造消耗为 2,240,186 Gas。 [估算脚本与验证手册](../deployments/README.md)

## 16. 新增及修改文件

**DONE** 共 33 个路径。新增 `AGENTS.md`、`hardhat.config.js`、`contracts/AgentGuardianRegistry.sol`、`contracts/mocks/MockAgentId.sol`、`deployments/AgentGuardianRegistry.abi.json`、`deployments/README.md`、`scripts/deploy/{export-abi,prepare,wallet-intent}.js`、`src/{agent-verify,agent-report}.js`、`test/agent-verify.test.js`、`test/contracts/{registry,fork}.test.js`，以及 `docs/{PRODUCT_SPEC,ARCHITECTURE,DEVELOPMENT_PLAN,SECURITY,PROGRESS,AGENT_ID_INTEGRATION,PHASE_02_REPORT}.md`。修改 `.env.example`、`.gitignore`、`Dockerfile`、`README.md`、`package.json`、`package-lock.json`、`src/{local-store,marketplace,prepare,server,worker}.js`、`test/ai-market.test.js`。

## 17. GitHub 提交记录

**BLOCKED** GitHub 分支发布因凭据未提供而未执行。功能提交和验收文档提交都保存在本地开发分支。远端 `main` 仍为原始基线。

## 18. 尚未解决

**BLOCKED** GitHub 写入、可靠归档 RPC、实际 Agentic Wallet 主网交互。**TODO** 获授权后开展公共测试网/主网部署和 BscScan 源码验证，建设完整的扫描、预检查和交互式前端。原代码仓库未发现明确许可证，新增核心合约有 MIT SPDX 标记，正式开源范围需负责人确认。

## 19. 需要项目负责人配合

**TODO** 恢复 GitHub 对开发分支的写入授权。确认管理员公开地址（推荐组织多签）、签发者及密钥管理、部署账户和预算。本人在 Binance App 领取 Agent ID，准备受控环境下的官方 CLI 和 Developer Mode。正式部署及源码验证获授权后，由本人进行一次真实业务调用并确认回执。

## 20. Phase 03 建议

**TODO** 优先跑通真实持证钱包登记策略或自报护照。随后按既定接口完成有限范围内的授权扫描、可解释评分、报告读取和预检查。交互页需要标注数据覆盖、证据区块、报告类型和未知情况，并集成和核验小创 favicon/PWA 图标。官方提交窗口截至 **2026 年 12 月 9 日 16:00，北京时间**。 [官方比赛规则](https://www.binance.com/en/square/post/389517582957261)
