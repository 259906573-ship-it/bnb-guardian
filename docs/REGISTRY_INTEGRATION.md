# Agent Guardian Passport 与 Policy 主网接入

网络为 **BNB Smart Chain 主网（Chain ID 56）**，Registry 为 `0xDCe03257Eb55071257a64a5ba255563dE8d566f9`。请使用持有官方 Binance Agent ID 的本人钱包。 [身份核验](https://agent-guardian-rc.pages.dev/verify) · [合约 ABI](https://agent-guardian-rc.pages.dev/guide/AgentGuardianRegistry.abi.json) · [BscScan 源码](https://bscscan.com/address/0xDCe03257Eb55071257a64a5ba255563dE8d566f9#code) · [Sourcify 核验](https://repo.sourcify.dev/56/0xDCe03257Eb55071257a64a5ba255563dE8d566f9)

2026 年 12 月 6 日核验，Sourcify 的创建字节码和运行时代码均为 **Exact Match**。Etherscan 官方查询返回该 BSC 合约的已验证源码，ABI 与冻结产物一致，20 个源文件内容逐一匹配。 [Sourcify 数据](https://sourcify.dev/server/v2/contract/56/0xDCe03257Eb55071257a64a5ba255563dE8d566f9)

## 费用和权限

| 操作 | 业务用途 | 已确认主网实例 |
| --- | --- | --- |
| `registerPassport` | 以本人地址登记扫描报告哈希、扫描区块、规则版本和有效期，供第三方核对报告完整性。 | 168,070 Gas，**0.00003405518358193 BNB**。[回执](https://bscscan.com/tx/0x8d349db48c93787fd09027e2f2b8e4c7907593b3733c2257d0d58a6ce4e0a96e) |
| `registerPolicy` | 保存本人策略的参数、版本和哈希，供集成方对未签名的交易提案执行预检查。 | 108,758 Gas，**0.00001092354584958 BNB**。[回执](https://bscscan.com/tx/0x4b7a3e4e4fbbe79ee0ce97b473c29640e534e049f5140940321543068374ebaf) |

两类写入的交易金额均为 **0 BNB（0 wei）**。项目服务费为 0，发送钱包支付实际网络 Gas。Gas 随方法、参数、存储状态和报价变化，表中数值是历史回执。两类写入均不转移资产、无需代币 `approve`、Permit 或授权额度。公开读取、扫描及预检查无需签名或网络 Gas。

Registry 将记录绑定到调用者自己的地址，并在登记和更新时核验官方 Agent ID 持有状态。普通登记无需管理员权限。合约所有者可管理指定护照签发者，以及发起两步所有权转移。 [Registry 源码](https://github.com/259906573-ship-it/bnb-guardian/blob/agent-guardian-v1/contracts/AgentGuardianRegistry.sol)

## Passport

1. 用自己的 BSC 地址核验 Agent ID，再执行一次新扫描并保留报告 JSON。 [运行扫描](https://agent-guardian-rc.pages.dev/scan)
2. 打开 Passport，输入相同地址并点击「读取护照」。首次选择「登记参数」。已有记录且确实需要更新时选择「更新参数」。前者对应 `registerPassport(report, proof)`，后者对应 `updatePassport(report, proof)`。 [Passport](https://agent-guardian-rc.pages.dev/passport)
3. 核对 `reportHash`（bytes32）、`ruleVersion`（uint32）、`scanBlock`（uint64）和 `validUntil`（UTC Unix 秒，uint64）。网站默认生成约 24 小时的有效期。自报模式使用零地址 issuer、0 nonce、0 deadline、0 issuerEpoch 和空签名。自报护照用于证明登记的报告哈希，报告内容和钱包安全性仍需独立判断。
4. 按下方流程预览本人草稿。成功确认后，核对回执的 `PassportRegistered` 或 `PassportUpdated` 事件。重新查询当前状态、报告哈希和有效期。

## Policy

1. 在 Policy 读取自己地址的当前记录。首次选择「登记参数」。修改已有策略时使用「更新参数」。输入表单的本地名称只保留在草稿中。 [Policy](https://agent-guardian-rc.pages.dev/policy)
2. 核对单笔和每日原生 BNB 限额。ABI 中两者是 `uint128` 的 wei 整数，单笔额度不得超过每日额度。Gas 与代币金额有各自的口径。核对生效时间 `effectiveAt`（UTC Unix 秒，0 表示立即生效）、人工确认、未知合约调用限制、无限授权限制，以及最多 24 个允许目标地址。
3. 成功确认后核对 `PolicyRegistered` 或 `PolicyUpdated` 事件，以及读回的版本、哈希和 `hashVerified`。将当前版本和哈希绑定到下游交易预检查。Policy 由接入方读取并遵守，钱包签名始终由持有人控制。 [预检查参数与结果](https://agent-guardian-rc.pages.dev/guide/TRANSACTION_PRECHECK.md)

## Binance Agentic Wallet 预览与确认

在官方 Binance App 登录本人 Agentic Wallet，启用 Developer Mode。终端运行 `baw wallet settings --json` 确认已启用。使用页面「复制官方预览命令」，其中地址和 calldata 来自当前草稿。 [官方 Developer Mode 说明](https://web3.binance.com/en/dev-docs/products/agentic-wallet/use-cases/developer-mode)

```bash
baw contract-call preview \
  --binanceChainId 56 \
  --from "$WALLET_ADDRESS" \
  --to 0xDCe03257Eb55071257a64a5ba255563dE8d566f9 \
  --value 0 --inputData "$DRAFT_CALLDATA" --json
```

核对链、钱包、目标合约、解码的方法和参数、交易金额、Gas、仿真及风险。检查余额、授权和权限变化。预览受拦截、过期、结果或费用不清楚时暂停，重新获取有效预览。持有人应逐笔作出确认决定。经本人明确确认后，才由本人使用官方钱包处理该 `requestId`。CLI 的执行步骤可能立即广播。

链上成功后核对交易状态、`from`、`to`、事件及读回值。实际网络费用为回执中的 `gasUsed × effectiveGasPrice`。共享护照链接或策略哈希即可，避免公开未必要的本地报告字段。

## 免费读取

```bash
curl -fsS "https://agent-guardian-rc.pages.dev/v1/agent/passport?address=$WALLET_ADDRESS"
curl -fsS "https://agent-guardian-rc.pages.dev/v1/agent/policy?address=$WALLET_ADDRESS"
```

免费 API 调用、成功写入交易和独立 Agent ID 地址各有统计口径。一个地址成功登记两条业务记录会有两笔交易和一个独立地址。只读调用不产生链上回执。 [公开看板](https://agent-guardian-rc.pages.dev/stats)
