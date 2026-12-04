# Agent Guardian User Guide

Start with a free check. You can verify an identity, scan a wallet, view a published Passport, and run a transaction precheck from a phone or computer without connecting a wallet. Passport and Policy registration is optional. Agent Guardian charges no registration service fee. On-chain writes use BNB for network gas. [Get Started](https://agent-guardian-rc.pages.dev/activate)

## Phone

1. In the Binance App, open Wallet, then the Agent ID entry on the wallet homepage. Confirm or claim your own `.ai` name, then copy the **BSC address of the Agentic Wallet that holds it**. The organizer documents the claim route and its eligibility conditions. [Official rules and Agent ID links](https://www.binance.com/en-AE/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf)
2. Open Agent Guardian and tap **Get Started**. Paste the address. You can query a `.ai` name to see its registration status. To verify the name against your wallet and continue, enter the known wallet address. [Agent Verify](https://agent-guardian-rc.pages.dev/verify)
3. Tap **Run Free Security Scan**. Open the coverage and risk details before interpreting the score. If the data is insufficient, the score can remain unavailable. You can save the report and finish here. [Security Scan](https://agent-guardian-rc.pages.dev/scan)
4. To register, continue on a computer for the official CLI workflow below. Use the phone for Binance App pairing and any wallet confirmation prompt. After registration, open Passport on your phone, read the current status, and copy the English or Chinese X text or download the share card. [Public Passport example](https://agent-guardian-rc.pages.dev/passport?address=0x2b63c6c14a0d23b190401adebbba10a8d1459bc2)

## Computer and on-chain registration

1. Open **Get Started**, verify the same BSC address and run a fresh scan. Select **Register Passport**, read the registry record and select **Registration parameters**. If a record already exists, use **Update parameters** when an update is needed. The unsigned draft contains the report hash, expiry, chain and registry address. A self-reported Passport records the wallet owner's submission. [Get Started](https://agent-guardian-rc.pages.dev/activate)
2. Follow Binance's official installation and connection instructions for the `baw` CLI. Pair with your own Agentic Wallet in Binance App and enable Developer Mode in the wallet settings. Use the site's **Copy official preview command**. In its result, check the sender, Chain 56, target Registry `0xDCe03257Eb55071257a64a5ba255563dE8d566f9`, operation, zero BNB call amount and fee information. If the fee is unclear, stop and verify it before approving. The website prepares a call and the CLI supplies the current wallet decision. [Binance Developer Mode](https://web3.binance.com/en/dev-docs/products/agentic-wallet/use-cases/developer-mode)
3. When you decide to submit, use the fresh wallet preview's request ID with the official CLI execute step. Some previews can broadcast immediately when executed. Follow the Binance App prompt if the wallet requires it. Wait for a successful receipt before repeating an operation. Read the Passport again by address and check the record against your report hash. [Registry on BscScan](https://bscscan.com/address/0xDCe03257Eb55071257a64a5ba255563dE8d566f9#code)
4. In **Policy**, read your address, set per-transaction and daily BNB limits and choose the controls you want. Review any allowlist carefully. Prepare the registration or update and use the same personal wallet preview and approval flow. Re-read the Policy after success and check its version and hash. [Agent Policy](https://agent-guardian-rc.pages.dev/policy)
5. In **Precheck**, enter an unsigned proposal, including the current Policy version and hash when available. Stop on DENY, UNKNOWN, expiry, mismatch or pending human approval. Your software applies the decision in its own workflow. [Transaction Precheck](https://agent-guardian-rc.pages.dev/precheck)
6. Open the Passport page, read the record and share its public HTTPS URL. The downloadable card requires a verified .ai name. It includes an address-based QR code so readers can check current status. It omits balances. A valid Passport indicates record status and does not certify wallet safety or imply Binance endorsement. [Verify a public Passport](https://agent-guardian-rc.pages.dev/passport?address=0x2b63c6c14a0d23b190401adebbba10a8d1459bc2)

## Troubleshooting

| What you see | What to do |
| --- | --- |
| Name registered, no wallet verified | Check the Agentic Wallet's BSC address in Binance App and enter it alongside the name. |
| RPC unavailable or scope incomplete | Retry the lookup. Keep unknown risks marked unknown. |
| No fresh report or expired preview | Scan again as needed, then create a new preview. Use the request ID from that preview only. |
| Network error after submission | Look for the receipt or pending order and check the public record before retrying. |
| Different address, operation or unclear fee | Stop and check the details in the official wallet. |
| QR opens an inactive record | The QR opens the current record. Read its expiry and revocation status on the site. |

Keep private keys, seed phrases, login pairing codes and session credentials inside the official wallet workflow. Neither verification nor scanning asks for a wallet signature or token approval. Use optional on-chain writes only for records you intend to publish.
