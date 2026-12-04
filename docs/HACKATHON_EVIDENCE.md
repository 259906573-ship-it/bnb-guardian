# Agent Guardian Hackathon Evidence

**Every AI Agent Needs a Guardian.** Agent Guardian is live on BNB Smart Chain. The Registry accepts Passport and Policy registrations from wallets that hold the official Agent ID. HTTP and MCP check unsigned proposals against verified policy records. [Website](https://agent-guardian-rc.pages.dev/) · [GitHub development branch](https://github.com/259906573-ship-it/bnb-guardian/tree/agent-guardian-v1)

## Public mainnet records

| Evidence | Result |
| --- | --- |
| Chain and Registry | Chain 56 · `0xDCe03257Eb55071257a64a5ba255563dE8d566f9` [BscScan source and ABI](https://bscscan.com/address/0xDCe03257Eb55071257a64a5ba255563dE8d566f9#code) |
| Deployment | Block 137328430. Actual fee `0.000114985837817024 BNB`. [Receipt](https://bscscan.com/tx/0xd8991e956bdd8ca60503905f58cb1a20d2ab2f2088d78ac9649c88edc949cb7f) |
| Passport | `builder.ai`, self-reported, block 137337757. Actual fee `0.00003405518358193 BNB`. [Receipt](https://bscscan.com/tx/0x8d349db48c93787fd09027e2f2b8e4c7907593b3733c2257d0d58a6ce4e0a96e) · [Verify current record](https://agent-guardian-rc.pages.dev/passport?address=0x2b63c6c14a0d23b190401adebbba10a8d1459bc2) |
| Policy | `builder.ai`, version 1, block 137342531. Actual fee `0.00001092354584958 BNB`. [Receipt](https://bscscan.com/tx/0x4b7a3e4e4fbbe79ee0ce97b473c29640e534e049f5140940321543068374ebaf) · [Verify current policy](https://agent-guardian-rc.pages.dev/v1/agent/policy?address=0x2b63c6c14a0D23B190401aDEBBbA10a8d1459BC2) |
| Precheck | HTTP and MCP returned `DENY`, `SINGLE_NATIVE_LIMIT`, `broadcast:false` for a 1 wei proposal, bound to the same verified live policy. [Machine-readable proof](../deployments/mainnet/business-evidence.json) · [Reproduce with MCP](DEVELOPER_QUICKSTART.md) |
| Source | [Solidity](../contracts/AgentGuardianRegistry.sol) · [ABI](../deployments/AgentGuardianRegistry.abi.json) · [Deployment record](../deployments/mainnet/deployment.json) · [Solidity Standard JSON](../deployments/mainnet/registry-standard-input.json) |

The Registry owner can manage designated attesters and initiate a two-step ownership transfer. Initial authorized issuers were empty. There is no asset custody, user fund withdrawal, trading pause or token minting in the Registry. The frontend publishes only records and unsigned parameters. Wallet confirmation stays with the owner. [Access controls and disclosure](../contracts/AgentGuardianRegistry.sol)

## Candidate users and event scope

The public snapshot reads confirmed successful Registry events and transaction receipts. Passport and Policy registration counts are distinct address counts. The candidate count deduplicates direct callers that held Agent ID at the event block. The deployment transaction, verification page visits, scans and read-only prechecks are excluded. Missing historical identity evidence is shown as unknown. [Public stats](https://agent-guardian-rc.pages.dev/stats) · [Stats JSON](https://agent-guardian-rc.pages.dev/v1/agent/stats)

The organizers count interactions with submitted contracts during November 18, 2026 at 08:00 UTC through December 9, 2026 at 08:00 UTC. The project Registry was deployed after the campaign started. The project snapshot begins at the verified deployment timestamp. The Innovation Award also requires a live product with at least 30 distinct Agent ID addresses interacting in the window. Final eligibility, weighting and other qualifying transaction details are determined by the organizers. [Official event rules](https://www.binance.com/en-AE/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf)

## Reproducible owner-side commands

```sh
node scripts/deploy/verify-frozen-build.js deployments/mainnet
node scripts/security/participation.js 0xDCe03257Eb55071257a64a5ba255563dE8d566f9 137328429 137342802 2026-12-04T05:54:03.000Z 2026-12-04T07:56:09.000Z --summary
node scripts/examples/mainnet-policy-demo.mjs mcp
```

The sample statistics command replays the first audited two-transaction snapshot. For a new snapshot, replace the final block and exclusive cutoff timestamp with a matched, confirmed block pair within the official window. The block following the final height must have a timestamp at or after the exclusive cutoff. Use `AGENT_PARTICIPATION_RPC_URL` when the default node lacks required historical state. To publish the resulting aggregate, rerun with `--d1-sql`, review the single-key update and target only the isolated Agent Guardian D1. [Indexer implementation](../scripts/security/participation.js) · [Release controls](MAINNET_RELEASE_CANDIDATE.md#比赛链上用户统计)

## Safety limits

Verification and scans are free. Registry writes are optional and use ordinary network gas. An Agent ID confirms identity ownership, and Passport status reflects a record. Neither provides a wallet safety certification or Organizer endorsement. Precheck is a decision service. Integrators enforce its result in their own workflows. The project has no wallet login, credential collection or transaction broadcaster in its public site.
