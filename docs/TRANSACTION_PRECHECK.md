# Agent Guardian V1.0.1 交易预检查

`POST /v1/agent/precheck` 接受 `walletAddress`、`chainId`、`to`、`valueWei`（原生 wei 十进制字符串）、`data`。可提交希望使用的 `policyVersion` 与 `policyHash`。REST 也接受 `address`、`value` 和 `expectedPolicyHash` 作为对应字段的单独替代。多种命名同时传入会拒绝。MCP 使用标准字段。该接口排除用户传入的已审批标记或每日累积金额。

| 支持场景 | 核验 |
| --- | --- |
| 原生 BNB 转账 | 目标无链上代码、非保留低地址、且 calldata 为空。核对单笔上限、日额度与已知累计支出，再对目标只读仿真 |
| ERC-20 transfer | 目录代币上的标准完整 ABI，核验原生值、合约目标、接收方和仿真真假返回 |
| ERC-20 approve | 目录代币上的标准完整 ABI，核对授权地址、当前支持状态、策略允许目标及无限额度限制。有限授权仍要求人工复核 |
| 协议调用 | 明确支持主网 WBNB 的 deposit 与 withdraw。其余协议动作、批量调用、无法识别的 calldata 及未核验代理按未知处理，链上策略明文禁止此类调用时拒绝 |

先验证 RPC Chain ID 和区块，再读策略并复算哈希。caller、target、value 和 calldata 原样用于当前区块的 `eth_call`。已识别的 EIP-1967 implementation/beacon 和标准 EIP-1167 最小代理要求实现核验；无法读槽或识别代理时不会给出 ALLOW。本期没有通用代理识别和批量解码。核对快照哈希后才输出，通常有效期 45 秒或快照新鲜度上限。

- `ALLOW` 表示在当前规则、数据和仿真范围内通过。仍可能要求人工审批。
- `DENY` 表示错误网络、明确违反策略或可确认的仿真失败。超日额度规则可拒绝单笔价值本身已经超额的交易。
- `UNKNOWN` 表示关键证据缺失。没有完整每日原生 BNB 支出来源，因此非零 BNB 金额即使低于上限仍不能判定符合每日额度。Gas、代币转账和授权额度不与 BNB 支出直接相加。零原生值不会增加本接口跟踪的原生转账金额。

输出包括 `decision`、`riskLevel`、`checks`、`reasons`、中英文 `reasonDetails`、策略版本与哈希、`simulated`、`simulation`、区块、有效期和 `requiresHumanApproval`。模拟成功只覆盖当前快照。钱包负责实际确认，接口始终返回 `broadcast=false`。安全策略登记不会接管链上账户。

[本地 ALLOW / DENY / UNKNOWN 完整实测样例](examples/phase03-local.json) · [策略和字段约定](ARCHITECTURE.md)
