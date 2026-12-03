# AGENT GUARDIAN — PHASE 03 REPORT

2026 年 12 月 4 日，北京时间。Agent Guardian **V1.0.1**。已完成本阶段安全后端、合约联调和 4 个验收场景。

| 检查 | 状态 | 结果 |
| --- | --- | --- |
| 1. 分支和 Commit | DONE | `agent-guardian-v1`。实现 Commit `44b4e0cf4d7054abcce3221fc487c17c512cd730`，验收文件另有同分支提交。Phase 02 基准 `970e3f6022bc34c2382c285248efc19a97dc6b70`。 |
| 2. Agent Security Engine | DONE | 固定区块的 Chain 56 余额、授权、Venus、身份和 Registry 状态，确定性评分与 HTTP/MCP 同入口。RPC 支持超时、重试、并发预算、重定向拦截和最终区块校验。 |
| 3. 主网资产 | DONE | 原生 BNB、WBNB、USDT、USDC。官方目录、链上地址、symbol 和 decimals 已核对，现货价格缺失返回 null。 [资产及官方来源](SECURITY_SCORING.md) |
| 4. 授权覆盖 | DONE | 3 个代币对 PancakeSwap V2 Router，加 USDT 对 vUSDT 和 USDC 对 vUSDC，共 5 组。可配置经审核的补充对象。按实时 allowance 确认余额关系、策略和无限额度，未发现结果仅覆盖已查组。 |
| 5. Venus 主网 | DONE | BSC Core Comptroller、Resilient Oracle、vBNB、vUSDT 和 vUSDC。真实主网样本完成市场和预言机读取并得到无仓位；高风险和会计核账由确定性的 Mock 验证。本次额外抽查窗口未找到覆盖市场的活跃借款事件。 |
| 6. 确定性评分 | DONE | v1，授权 40%、DeFi 30%、策略 20%、经核验暴露 10%。按维度取最重扣分，隔离重复暴露，Agent ID 不作为安全评分依据。 |
| 7. 数据不足 | DONE | 未知适用项或缺失关键证据时总分为空，已确认风险和未知项分别保留。样本缺少主网 Registry 和审核清单，按预期为 UNKNOWN。 |
| 8. 报告 Schema | DONE | Schema 1.0.0。Chain/区块、资产/授权/DeFi、政策、评分、证据及覆盖。 [接口说明](API_REFERENCE.md) |
| 9. 报告哈希 | DONE | UTF-8 规范化 JSON 加 Keccak-256。输入重排结果一致，余额篡改检测失败，AI 解释排除在哈希之外。真实样本与本地护照摘要均核对成功。 |
| 10. AI 解释 | DONE | Ollama `qwen3.5:9b-mlx` 实际返回规则条目排序，报告哈希一致。支持现有 OpenAI 配置，未开展付费调用。中英文固定解释可降级；模型只看到已验证的规则 ID、覆盖状态和确定性输出。 |
| 11. 交易预检查 | DONE | 支持 BNB 原生转账、目录代币 transfer/approve、WBNB deposit/withdraw。核对地址、链、策略版本/哈希、目标、额度、无限授权、代码与代理迹象；在支持范围内做 `eth_call`。 |
| 12. 决策样例 | DONE | 有效策略下有限 approve 仿真成功 → ALLOW 且要求人工确认；策略禁止无限 approve → DENY；单笔未越限但累计日额度未知的原生转账 → UNKNOWN。 [本地实证](examples/phase03-local.json) |
| 13. Passport / Policy | DONE | 本地链 31337 写入本人报告护照和策略，HTTP 读取、哈希复算和预检查通过。主网缺少地址返回 NOT_DEPLOYED。 |
| 14. MCP | DONE | 新增 `agent_verify`、`agent_security_scan`、`agent_get_passport`、`agent_get_policy`、`agent_transaction_precheck`。机器可读输入输出 Schema 和第三方调用样例已提供。 [MCP 说明](MCP_INTEGRATION.md) |
| 15. 自动化 | DONE | Node 46/46，合约及本地联调 22/22，总计 **68/68**。 |
| 16. 旧版回归 | DONE | 原有回归 26/26、Phase 02 Node 6/6、原有合约 19/19，合计 **51/51**。原测试文件保留。 |
| 17. 四个验收场景 | DONE | A 主网只读、B 危险授权拒绝、C 本地护照和策略、D 第三方 MCP。实际输出、复现方式、网络和写入边界见下节。 |
| 18. API 文档和改动文件 | DONE | 增加 5 份阶段文件、2 项实际样例、10 个安全模块、2 个演示脚本、2 个测试文件和 1 个本地 Mock 合约。完整分组见末尾。 |
| 19. GitHub、Cloudflare、备份 | DONE / BLOCKED | 远端 main 仍为 V0.0.3 基线；新分支 dry-run 因 HTTPS 凭据不足未通过。Cloudflare dry-run、本地 Pages/D1 和真实 RPC 读取通过，生产健康复核为 V0.0.3。Git bundle 置于 `.git/bnb-guardian-phase01-phase03.bundle`，范围为原始基线和开发历史，仅包含 Git 已提交内容。 |
| 20. 剩余安全与环境风险 | BLOCKED / TODO | Hardhat 最新 3.24.0 仍要求 Zod 3，完整扫描保留同一链路的 3 个高危条目，生产依赖审计 0 项。完整日额度数据、钱包级授权发现、生产签发运维和归档 Fork 等仍有缺口。 |
| 21. 负责人事项 | TODO | 恢复 GitHub 开发分支写权限；确认生产 Registry 管理员和部署授权；提供兼容归档 RPC 或补充历史数据能力；在自控钱包上验收真实交互。 |
| 22. Phase 04 | TODO | 接入主要 5 个 HTTP 路径，优先显示范围、未知状态和调用结论；美化前先通过真实钱包验证。保留合约确认边界，按要求制作并集成小创 favicon 与 PWA 图标。 |
| 23. 整体进度 | DONE / TODO | Phase 03 已完成代码及四场景验收。主网部署、正式钱包写入和 Phase 04 前端留待后续授权或指令。 |

## 四个场景

- **A 真实主网只读**。2026 年 12 月 4 日 02:12:35（北京时间）在区块 `137234999` 查询到 Agent ID 持有状态及名称。4 项余额、5 组当前 allowance 和官方 Venus oracle 可读，报告摘要 `0x4cd3acf5b9d80aa5c8dc568f61622f202001209dcb04023f868856f3a5ea0f16` 复算成功。保存完整报告于 `work/phase03-live-report.json`。去除钱包标识和余额的摘录可公开核对。 [真实只读摘录](examples/phase03-mainnet-summary.json)
- **B 本地危险授权**。用有效的本地策略预检查假设的 MaxUint256 approve，返回 DENY 和 UNLIMITED_APPROVAL。调用前后真实本地 allowance 未改变。
- **C 本地 Registry**。Chain 31337 用真实本地合约完成资产与授权扫描、报告哈希、Self-reported 护照存证、策略登记、API 读回和预检查。本地真实写入仅限该模拟网络。
- **D MCP 调用**。通过 MCP HTTP 路由提交第三方工具调用，结构化输出 DENY、机器代码和人工确认状态。 [B/C/D 完整响应](examples/phase03-local.json)

```sh
mkdir -p work
npm run compile:contracts
AGENT_MAINNET_RPC_URL=https://bsc-rpc.publicnode.com npm run --silent demo:security -- live > work/phase03-live-report.json
npm run demo:security -- verify work/phase03-live-report.json
npm run --silent demo:security -- local > work/phase03-local-report.json
npm run test:all
```

可显式传入公开地址以替代最近 Agent ID 登记事件发现。两类报告分别标记 BSC_MAINNET 或 LOCAL_MOCK。

## 验证差异和阻碍

- 初次新增 Venus 风险测试发现调用旧规则时漏传加权抵押量。补齐后，欠抵押 fixture 给出协议缺口和独立的 Coverage Ratio，最终 68 项通过。
- 首次本地 Cloudflare 扫描失败，原因是 Workerd 不支持 `redirect:error`。已调整为手动拒绝重定向，重新构建并在本地 Pages 对真实 Chain 56 读取到 HTTP 200、4 项资产、5 组授权和有效报告哈希。
- 完整 Docker 镜像重新构建两次在 Docker Registry 的基础镜像 manifest 请求处返回 EOF。使用前阶段已验证的基础容器和只读挂载本阶段源码/ABI，实际启动并取得旧健康检查与新版主网扫描 HTTP 200。全新镜像构建尚待镜像仓库连接恢复。
- 主网历史状态探测在 BNB 公共节点、NodeReal、1RPC、PublicNode 分别返回历史状态缺失、缺 trie、区块头不可用或需要个人归档令牌。当前 Fork 维持 BLOCKED。没有采购或申请付费服务。
- 本期只读访问公网和生产状态。完整自动化中的写入仅在 Hardhat 本地网络，正式主网部署、签名、发送交易和 Cloudflare 生产发布均未执行。

## 新增及修改文件

新增 `src/security/{catalog,explanation,precheck,registry,report,rpc,scan,scoring,service,venus}.js`、`scripts/security/{demo,local-demo}.js`、`contracts/mocks/MockScanToken.sol`、`test/security-engine.test.js`、`test/contracts/security-integration.test.js`、`docs/{API_REFERENCE,SECURITY_SCORING,TRANSACTION_PRECHECK,MCP_INTEGRATION,PHASE_03_REPORT}.md`、`docs/examples/phase03-local.json` 和 `docs/examples/phase03-mainnet-summary.json`。更新 `.env.example`、`AGENTS.md`、`Dockerfile`、`README.md`、`package.json`、`package-lock.json`、`docs/{ARCHITECTURE,PROGRESS}.md`、`src/{agent-report,agent-verify,ai,worker}.js`。
