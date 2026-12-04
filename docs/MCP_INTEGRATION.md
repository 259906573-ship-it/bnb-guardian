# Agent Guardian V1.0.3 MCP

`POST /mcp` 接受 JSON-RPC 2.0。服务保留 `venus_position` 及既有 MCP 初始化版本，以兼容旧客户端。新工具标记为只读，每项在 `tools/list` 返回输入和输出 JSON Schema。无钱包会话、签名或交易广播工具。

| Tool | 输入关键字段 | 输出与网络 |
| --- | --- | --- |
| `agent_verify` | `address` | 官方 Chain 56 余额与 `.ai` 名称 |
| `agent_security_scan` | `address`，可选 `language` | 资产、授权、Venus、覆盖和扫描报告 |
| `agent_get_passport` | `address`，可选 `reportHash` | 记录类型、签发者、有效状态和哈希比较 |
| `agent_get_policy` | `address` | 当前规则、启停、版本和哈希核验 |
| `agent_transaction_precheck` | `walletAddress`、`chainId`、`to`、`valueWei`、`data`，可选 `policyVersion`、`policyHash` | ALLOW、DENY 或 UNKNOWN，证据、确认要求与有效期 |

扫描、护照、策略、预检查返回 Chain 56 或显式配置的 `LOCAL_MOCK`（Chain 31337）。成功的工具结果含 `structuredContent` 和同内容的文本形式。无效输入及 RPC 错误会返回 `isError`。交易结论 UNKNOWN 是有效的工具输出，调用者应停止或补足证据。

## 第三方 Agent 利用预检查阻止无限授权

第三方 Agent 为备选 ERC-20 授权提案生成未签名参数，然后调用 `tools/call`。下面例子是本地演示的形状，交易参数从测试 ABI 构造。

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "agent_transaction_precheck",
    "arguments": {
      "walletAddress": "<演示调用钱包>",
      "chainId": 31337,
      "to": "<本地 ERC-20>",
      "valueWei": "0",
      "data": "<本地 ERC-20 ABI 编码的 approve 调用>"
    }
  }
}
```

```sh
npm run compile:contracts
mkdir -p work
npm run demo:security -- local > work/phase03-local-report.json
```

该运行在本地部署 Registry 和测试币，登记限制无限授权的策略，并真实调用 MCP。返回 `structuredContent.decision=DENY`、`UNLIMITED_APPROVAL` 和 `requiresHumanApproval=true`。Agent 遇到 DENY 停止该提案，遇到 UNKNOWN 停止并补充证据。若返回 ALLOW 且要求人工审阅，Agent 仍须等待由用户确认。 [完整本地输出](examples/phase03-local.json) · [执行边界](TRANSACTION_PRECHECK.md)

## 接入方执行约定

接入方须把结果与原提案、网络、钱包、当前策略及检查快照绑定。遇到 DENY、UNKNOWN、证据过期、提案或策略变化、RPC 失败、哈希不匹配或仍待人工确认，立即停止自动执行。人工确认后重新核对当前提案及最新策略。详见 [预检查绑定](TRANSACTION_PRECHECK.md)。部署实例的 Quick Start 提供同源示例和可下载程序。
