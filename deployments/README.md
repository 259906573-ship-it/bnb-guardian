# Agent Guardian Registry 部署

## BSC 主网已部署产物

Registry `0xDCe03257Eb55071257a64a5ba255563dE8d566f9` 已在 Chain 56 部署。`mainnet/registry-manifest.json` 是部署前的原始编译冻结记录，保留当时字段。链上状态、部署者、管理员、费用、Runtime Hash 和 BscScan 链接以主网部署记录为准。 [主网部署记录](mainnet/deployment.json) · [真实业务证据](mainnet/business-evidence.json)

本目录的 ABI 由 `npm run export:abi` 从 Hardhat 编译结果生成。工具链为 Node.js 22.13+、Hardhat 3、Solidity 0.8.34、OpenZeppelin 5，优化器 200 runs 和 EVM Cancun。Hardhat 保持现有 Node/ethers 工程与测试入口一致，固定 npm 编译器可离线复现。BSC Tycho 已支持所需的 MCOPY 指令。

## 本地与 Fork

```sh
npm ci --ignore-scripts
npm run test:all
npm run export:abi
AGENT_FORK_RPC_URL=<具有归档能力的 BSC HTTPS RPC> npm run test:fork
```

Fork 路由需要 RPC 支持历史块的合约代码和存储，允许用 `AGENT_FORK_BLOCK` 固定高度。Mock 独立在 31337 运行。测试网如需使用 Chain 97，预计使用独立部署的 Mock，只供集成验证。部署团队应明确标记网络及身份来源。

## 生成未签名部署草稿

```sh
AGENT_GUARDIAN_OWNER=<管理账户或多签地址> \
AGENT_GUARDIAN_DEPLOYER=<部署者公开地址> \
npm run deploy:prepare -- --chain 56
```

测试网使用 `--chain 97` 并设置 `AGENT_GUARDIAN_TESTNET_ID_REGISTRY=<已部署的测试 Registry>` 和独立 `RPC_URL`。草稿输出完整 calldata、构造参数、估算 Gas、费率、20% Gas 预算和两分钟复查时间。准备阶段只执行 RPC 读取和仿真。实际部署由负责人核对链、构造参数和费用后，在自己控制的签名环境中进行。

2026 年 12 月 4 日样例估算使用公开测试参数，通过 Chain 56 `eth_estimateGas` 得到 2,258,947 Gas。同期 `eth_gasPrice` 为 0.05 gwei，约 0.00011294735 BNB，加 20% Gas 预算为 0.00013553685 BNB。该估算只覆盖 Registry 构造交易，签发者管理和业务写入分别计费。真实参数确认后重新估算。

## BscScan 源码验证

1. 使用最终冻结 Commit 编译，记录部署交易、区块、合约地址、构造参数 `(identityContract, initialOwner)`、运行时代码和 Chain ID。
2. 在 BscScan 选择 Solidity Standard JSON Input 验证方法。取当前 Registry Artifact 对应的 `artifacts/build-info/solc-*.json` 中的 `input`。编译器完整版本记录为 `solcLongVersion`，合约名为 `contracts/AgentGuardianRegistry.sol:AgentGuardianRegistry`。保持优化器、EVM 版本和源文件路径一致。
3. 源码验证后对照 owner、多签、官方身份地址和业务 ABI。确认许可证，公开代码及管理员权限描述，按官方表单提交正式 URL 和合约地址。将最终地址与真实回执写入此目录，当前阶段仅含 ABI 和准备说明。

## 生成业务调用资料

把如下形状保存为自己的本地输入 JSON。所有占位项由用户实际核对后填写。创建或更新以实际扫描和策略数据为准。从 BscScan 取得经过源码验证的目标地址。

```json
{
  "chainId": 56,
  "registryAddress": "<已验证的项目合约地址>",
  "from": "<本人 Agentic Wallet 地址>",
  "action": "registerPassport",
  "args": [
    {
      "reportHash": "<32 字节报告哈希>",
      "ruleVersion": 1,
      "scanBlock": "<已验证的扫描区块>",
      "validUntil": "<未来的 Unix 秒>"
    },
    ["0x0000000000000000000000000000000000000000", 0, 0, 0, "0x"]
  ]
}
```

`node scripts/deploy/wallet-intent.js <input.json>` 生成目标、操作、金额和 calldata。返回内容作为官方 CLI preview 的输入。签名前检查最新状态和两分钟复查窗口。详见 [官方钱包交互](../docs/AGENT_ID_INTEGRATION.md)。

来源 [BSC 主网硬分叉与 MCOPY](https://forum.bnbchain.org/t/bnb-chain-roadmap-mainnet/936) · [BscScan 源码验证](https://bscscan.com/verifyContract)
