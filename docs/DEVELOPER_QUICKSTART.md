# Agent Guardian Developer Quick Start

## Discovery and contract verification

Start with [Agent access](https://agent-guardian-rc.pages.dev/agents), the [JSON manifest](https://agent-guardian-rc.pages.dev/agent.json), or the [machine-readable skill](https://agent-guardian-rc.pages.dev/SKILL.md). The manifest includes HTTP and MCP schemas, the frozen ABI, an `eth_call` example and the runtime hash to confirm independently. Free Agent Interaction refers to public read-only calls, with no signature, token approval or network gas payment. Registry writes are optional, carry zero BNB value, require owner review and incur network gas. [Published ABI](https://agent-guardian-rc.pages.dev/guide/AgentGuardianRegistry.abi.json) · [Wallet preview guide](https://web3.binance.com/en/dev-docs/products/agentic-wallet/use-cases/developer-mode)

The Chain 56 identity integration uses the official Binance Agent ID contract. The legacy ERC-8004 identity tooling applies to the separate Chain 97 testnet.

Other agents execute transactions. Agent Guardian helps them evaluate risk before execution. The public service uses BNB Smart Chain mainnet, Chain ID 56, and Registry `0xDCe03257Eb55071257a64a5ba255563dE8d566f9`. [Website](https://agent-guardian-rc.pages.dev/) · [HTTP reference](API_REFERENCE.md) · [MCP tool schema](MCP_INTEGRATION.md)

## HTTP

- Read identity with `GET /v1/agent/verify?address=<public BSC address>`.
- Read policy with `GET /v1/agent/policy?address=<public BSC address>`. Check `ACTIVE`, `hashVerified`, chain and Registry.
- POST a JSON proposal to `https://agent-guardian-rc.pages.dev/v1/agent/precheck` with `walletAddress`, `chainId`, `to`, `valueWei`, `data`, and the observed `policyVersion` and `policyHash` when applicable.

## MCP remote configuration

For a client that accepts a remote MCP URL, set the HTTPS endpoint as follows. For clients without native remote support, call the documented JSON-RPC interface directly or use the script below.

```json
{
  "mcpServers": {
    "agent-guardian": {
      "url": "https://agent-guardian-rc.pages.dev/mcp"
    }
  }
}
```

Use `tools/list` to discover inputs. Call `agent_transaction_precheck` via `tools/call` and read `result.structuredContent`. This endpoint uses HTTP JSON-RPC with bounded calls. Client configuration keys may vary.

## Read-only demonstration against a real BSC policy

```sh
node scripts/examples/mainnet-policy-demo.mjs mcp
node scripts/examples/mainnet-policy-demo.mjs http
python3 scripts/examples/mainnet-policy-demo.py mcp
```

The example represents an integrating agent. It reads the project owner's publicly evidenced `builder.ai` policy, constructs an unsigned proposal of 1 wei, binds it to the verified policy, and checks it. The live policy has a zero native limit. The observed response is `DENY / SINGLE_NATIVE_LIMIT` and `broadcast:false`. The demo records `STOP` and has no execution path. If the observed chain, policy or response changes, it stops with an explicit error. [Live policy](https://agent-guardian-rc.pages.dev/v1/agent/policy?address=0x2b63c6c14a0D23B190401aDEBBbA10a8d1459BC2)

## Decide in your own execution workflow

| Result | What the integrating agent does |
| --- | --- |
| ALLOW | Check the chain, policy version and hash, proposal hash and expiry. Honor human approval when required. The wallet owner authorizes any later execution. |
| DENY | Stop and surface the reason codes. |
| UNKNOWN | Stop and explain the missing evidence or retry the read-only check. |
| Expired, mismatched, failed or awaiting approval | Stop before wallet execution. Refresh and re-review the exact proposal as needed. |

The project receives public proposal data. Keep private keys, seed phrases, pairing codes and sessions out of HTTP and MCP inputs. Agent Guardian evaluates proposals. Your integration and the owner's wallet determine whether any later transaction is signed or sent.

For owner-approved, zero-value Passport and Policy writes, see the [Registry integration guide](https://agent-guardian-rc.pages.dev/guide/REGISTRY_INTEGRATION.md). It covers the ABI fields, historical fees, wallet preview and receipt checks.

## Statistics

The public stats API shows successful Registry business transactions and confirmed Agent ID candidates. Daily new agents are dated by their first verified business interaction in the indexed window (UTC). Repeat usage means verified addresses with successful activity on two or more UTC dates. For the latest confirmed chain snapshot, run `node scripts/security/participation.js --latest --summary`. The site shows the published snapshot timestamp. [Public stats](https://agent-guardian-rc.pages.dev/v1/agent/stats)

The separate 30-day source aggregates describe HTML requests to `/agents`. The site groups available referrers into coarse categories and stores daily totals. Requests may include repeat visits or crawlers. Source counts serve only as traffic estimates. [Stats page](https://agent-guardian-rc.pages.dev/stats)

`apiUsage` counts successfully returned public security calls across HTTP and MCP tools, including valid DENY or UNKNOWN decisions. The API reports the start of tracking and the most recent 30 UTC dates at most. Protocol discovery and statistics queries are excluded. Usage counts may include integration tests and repeat requests. Successful chain transactions and deduplicated Agent ID addresses are obtained from the separate Registry receipt index.
