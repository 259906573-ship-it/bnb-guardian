# Agent Guardian V1.0.5 HTTP API

本地服务使用 `npm start`。部署后请使用 Developers 或 Quick Start 页面列出的同源 API 地址。这组只读接口同时供 Dashboard、钱包扫描、风险列表、护照、策略和预检查页面使用。Chain 56 主网模式与显式配置的 Chain 31337 本地演示分开。旧 Chain 97 服务继续使用原有路径和版本。

| 方法与路径 | 输入 | 用途 |
| --- | --- | --- |
| `GET /v1/agent/verify` | `address` | BSC 官方 Agent ID 持有状态与名称 |
| `GET /v1/agent/scan` | `address`，可选 `language=zh\|en` | Dashboard、资产、授权、Venus、风险项、覆盖及评分 |
| `GET /v1/agent/passport` | `address`，可选 `reportHash` | 护照、撤销、类型、有效性、签发者、哈希对比 |
| `GET /v1/agent/policy` | `address` | 已登记策略、版本、生效状态和哈希复算结果 |
| `POST /v1/agent/precheck` | JSON，见预检查文档 | 交易意图的只读判断 |
| `GET /v1/agent/stats` | 无 | Chain 56 Registry 状态、已核验聚合和索引检查点 |
| `POST /mcp` | `tools/list` 或 `tools/call` | 第三方 AI Agent 接口和机器可读 Schema |

地址必须为 20 字节 0x EVM 地址，使用混合大小写时校验 EIP-55。Verify 固定看到 Chain 56。其它接口回传 `chainId` 与 `environment`，读取最新区块并用区块号钉住状态。在返回前再次对比该区块哈希。当前没有公开的历史区块查询参数。

HTTP 使用 `Cache-Control: no-store`。400 表示输入无效，405 表示方法错误，413 表示请求体超过 8 KiB，429 表示额度已用完，503 表示当前无法完成该读取。HTTP 200 仍可能包含 `NOT_DEPLOYED`、`NOT_REGISTERED`、`UNKNOWN` 或由分析产生的 `DENY`。新接口错误体包含机器代码和中英文消息，旧接口保留原格式。普通 RPC 发出前预留固定查询预算，扫描单次至多 45 RPC 尝试（含最终快照复核），最多 6 个并发，单次至多 3.6 秒、总窗口 15 秒，遇到传输错误、超时或明确限流至多重试一次。D1 不可用时拒绝触发新查询。

## 扫描数据契约

| 字段 | 类型或含义 |
| --- | --- |
| `schemaVersion`, `version` | 报告格式 `1.0.0` 与应用版本 `V1.0.5` |
| `walletAddress`, `chainId`, `environment` | 地址、网络和环境 |
| `agentIdentity` | 来源合约、持有状态、余额及可用的 `.ai` 名称 |
| `blockNumber`, `blockHash`, `scannedAt` | 固定区块及 UTC 扫描时间 |
| `ruleVersion`, `coverage`, `unknownData` | 规则、资产和授权对象集、市场集、评分维度和缺失证据 |
| `assets` | 代币地址、symbol、decimals、余额原始值。无原生币合约时地址为 null。价格无可信来源时为 null |
| `approvals` | Token、Spender、合约代码状态、受支持状态、当前授权、无限标记和余额关系 |
| `defiPositions` | 协议、市场、抵押和借贷原始值、抵押和债务估值、协议流动性、覆盖率和更新时点 |
| `policyStatus` | 当前 Policy API 的状态、来源和已核验记录，若有 |
| `findings`, `riskLevel`, `securityScore`, `confidenceLevel`, `observedSeverity` | 风险证据、已发现最高严重程度、总分和范围标签 |
| `reportHash`, `explanation` | 确定性哈希和单独的解释组件 |

String 金额保持最小单位。Venus 的 `*UsdWad` 和 `coverageRatioWad` 需要按 18 位定点数展示。以 `findings` 逐项展示风险，即使总分为 null。请求 `language` 会选用对应解释语言，且只有服务端已批准、模型已配置并通过共享预算时才使用模型。付费 OpenAI 另需现有 API 令牌，模型不可用时继续返回确定性结果。

## Passport 与 Policy

共同状态为 `NOT_DEPLOYED`、`NOT_REGISTERED`、`ACTIVE`、`INACTIVE`、`UNAVAILABLE` 或 `UNVERIFIED`。链上 Registry 未配置时，主网直接返回 `NOT_DEPLOYED`。本地演示需要显式的本地网络、Registry 地址和 loopback RPC。策略哈希由服务端根据链、Registry、用户、版本和所有登记内容复算。

护照 `expectedReportHashMatches` 比较输入摘要与链上摘要，完整报告须另用 `verifyReportHash(report, expectedOnchainHash)` 复算。自报告和授权签发报告各自标记。记录有效、报告数据完整、来源获信任和结论真实是独立证据。

```sh
npm run demo:security -- verify work/phase03-live-report.json
npm run demo:security -- passport <report.json> <verified-registry> registerPassport <future-unix-seconds>
```

草稿输出真实业务函数的 ABI 参数和 calldata，标明 `SELF_REPORTED`、链、来源地址、目标地址、有效时间和 `broadcast=false`。CLI 接受更新操作 `updatePassport`，生成草稿的步骤始终在签名前。

## 示例和来源

- [真实 BSC 主网只读响应摘录](examples/phase03-mainnet-summary.json)。摘录省略样本钱包及余额，摘录本身无法复算原报告哈希。完整本地报告位于 `work/phase03-live-report.json`，可重新执行场景 A。
- [本地 EDR Registry 与 MCP 实际响应](examples/phase03-local.json)。其中钱包、测试币、护照、策略为 Chain 31337 本地演示数据。
- [交易预检查](TRANSACTION_PRECHECK.md) · [MCP](MCP_INTEGRATION.md) · [评分与报告哈希](SECURITY_SCORING.md)

## 参与统计

`GET /v1/agent/stats` 按项目 Registry 返回内部事件与回执指数。未部署时为 `NOT_DEPLOYED`，计数和检查点为 null。已配置但无索引为 `AWAITING_INDEX`。归档身份读取不完整为 `PARTIAL`，同时显示未知地址数量。快照记录区块、UTC 窗口与生成时间，查询范围以该快照为准。 [发布与统计方法](MAINNET_RELEASE_CANDIDATE.md)
