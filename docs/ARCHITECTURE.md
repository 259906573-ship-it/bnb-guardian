# Agent Guardian V1.0.1 架构与接口

## 服务与存储

Node.js 和 Cloudflare Worker 共享 `src/worker.js`。本地存储用 SQLite，Pages 与后台 Worker 通过 D1 交换 Chain 97 心跳和状态。Chain 56 通过独立 RPC 配置访问官方 Agent ID。Verify 先比对 Chain ID，使用同一返回区块读取合约代码、余额和名称。Agent ID 由余额判定，名称查询出错仍保留已验证的持有状态。

旧活动的 `GET /healthz` 继续返回 V0.0.3 的 `registered` 兼容字段，显式的 `legacyIdentity` 标记其属于 Chain 97 ERC-8004 配置状态。新版身份由 `GET /v1/agent/verify` 和合约分别校验。

## Phase 03 实际接口

扫描、护照、策略和预检查路径已接通。请按 [Phase 03 HTTP API](API_REFERENCE.md) 和 [当前报告规范](SECURITY_SCORING.md) 集成。下方保留 Phase 02 的原始接口基线与注册合约设计，供兼容对照。

## Phase 02 HTTP 接口基线

| 路径 | 状态 | 查询或请求 | 结果 |
| --- | --- | --- | --- |
| `GET /v1/agent/verify` | DONE | `address` 为 EVM 地址 | `address`、`chainId`、`hasAgentId`、`agentIdBalance` 十进制字符串、`agentName`、`agentNameStatus`、`verificationStatus`、`blockNumber`、`blockHash`、`checkedAt`、`sourceContract`、`error` |
| `GET /v1/agent/scan` | TODO | `address`，可选 `blockNumber` | 确定性扫描报告。覆盖不足时仍返回可核对的 findings 和 unknownData |
| `GET /v1/agent/passport` | TODO | `address` | 当前护照、有效性、签发类型、来源合约、读取区块及报告可用性 |
| `GET /v1/agent/policy` | TODO | `address` | 策略字段、版本、是否生效、哈希、允许目标及读取区块 |
| `POST /v1/agent/precheck` | TODO | `address`、`chainId`、`to`、`data`、`valueWei`，可选 `expectedPolicyHash` | `allow\|deny\|unknown`、理由、政策版本、区块、人工确认标记、有效期 |

Verify 对非法地址返回 400，对共享预算耗尽返回 429，对 RPC 不可用或错误链返回 503。无 Agent ID 返回 200，`verificationStatus=no_agent_id`、`hasAgentId=false`、`agentIdBalance="0"`。查询失败时两个值为 `null`。持有者对应 `verified_holder`。`agentNameStatus` 可为 `resolved`、`unavailable`、`not_applicable` 或 `not_queried`。持有状态适用于返回区块，链上写入会重新检查。预留路由当前按普通未定义路由返回 404。

## 扫描报告与确定性哈希

```json
{
  "walletAddress": "0x000000000000000000000000000000000000dEaD",
  "chainId": 56,
  "blockNumber": 137224924,
  "scanTimestamp": "2026-12-03T17:00:00.000Z",
  "ruleVersion": 1,
  "coverage": { "status": "insufficient", "sources": [] },
  "findings": [],
  "riskLevel": "unknown",
  "securityScore": null,
  "unknownData": [{ "scope": "token_allowances", "reason": "index_unavailable" }]
}
```

`coverage.status` 可为 `complete`、`partial` 或 `insufficient`。评分使用 0–100 整数。无法评分时 `securityScore=null`、`riskLevel=unknown`。金额原始值用十进制字符串传递。报告响应另有 `reportHash`，调用 `src/agent-report.js` 的 `scanReportHash` 生成。

哈希输入只包含上面十项字段。地址规范化为小写，所有对象键按 JavaScript UTF-16 字符顺序递归排序，保留数组顺序，以无空白 JSON 字符串编码。数字限安全整数，文本按 UTF-8 后计算 Keccak-256。生产扫描器承担稳定的 findings、coverage 和 unknownData 数组排序。模型说明独立存放。Phase 03 计划用 D1 按报告哈希保存获得授权的结构化报告，默认由用户选择分享范围。哈希校验文件内容，文件访问由保存和分享规则决定。

## 注册合约

一个 `AgentGuardianRegistry`，无代理。官方 Agent ID 合约在 Chain 56 上固定。Passport 和 Policy 按 `msg.sender` 分区，历史依靠事件及链上存档。所有业务写入为非 payable。

### Passport

`getPassport` 返回 Agent 地址、`reportHash`、`ruleVersion`、`scanBlock`、`validUntil`、创建与更新时间、issuer、签发者代次、撤销字段和 `reportType`。自报类型使用全空 Attestation，issuer 记为 Agent 地址。授权签发类型包含 EIP-712 证明。过期或撤销、Agent ID 不再持有或签发者代次失效时，`isPassportValid` 返回 false。底层身份合约异常时读取会报错。持有者失去身份后仍可撤销自己的记录。

### Policy

`getPolicy` 公开当前版本及其所有原始链上字段。额度单位是 BNB 原生 wei，零允许声明零额度。允许目标最多 24 个，按数值升序且唯一。策略更新按地址递增版本，替换当前记录。未来生效的版本在到期前处于未生效状态。禁用保留旧哈希和版本，再启用通过更新生成新版本。

`policyHash` 为下列值的 Solidity `abi.encode` 后 Keccak-256

```text
POLICY_TYPEHASH, chainId, registry, agent, version,
dailyLimitWei, perTransactionLimitWei, effectiveAt,
requiresHumanConfirmation, blockUnknownContracts, blockUnlimitedApprovals,
keccak256(abi.encode(allowedTargets))
```

策略本体存在合约。读者从 `getPolicy` 获取输入并自行重算。禁用状态和更新时间独立读取，哈希绑定版本对应的声明字段。每日累计额度需依赖可核对的支出快照和明确的计量窗口。未知 calldata、金额或授权无法可靠判断时，预检查应返回 `unknown`。合约不执行交易或扣减支出。
