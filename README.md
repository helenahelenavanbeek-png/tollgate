<p align="center">
  <img src="docs/assets/logo-horizontal.png" alt="Tollgate" width="520">
</p>

# Tollgate

[![CI](https://github.com/tollgate-hq/tollgate/actions/workflows/ci.yml/badge.svg)](https://github.com/tollgate-hq/tollgate/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript: Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg)](tsconfig.json)

**Tollgate is a programmable spending account for AI agents on Stellar and Soroban. Set a budget, scope what an agent may pay for, and let it settle API calls on its own without ever holding your treasury key.**

> **Status: pre-audit.** The smart contract has not had a third-party security audit. Use testnet until it has.

---

## Why it exists

1. **Root keys are dangerous.** An agent that holds a full private key can be drained by one prompt injection.
2. **Wallet popups break autonomy.** Browser wallets need a human click for every payment.
3. **Gas makes micropayments impractical** on most chains, while a $0.0025 API call is routine on Stellar.
4. **Soroban state expires.** Contract storage is archived unless its rent (TTL) is kept topped up.

## Proof on Stellar (testnet)

**Demo video:** https://youtu.be/ooV5oWTlHG8

| Item | Value |
| :--- | :--- |
| Tollgate vault contract | [`CCNOW5JLIIRKHEP72REX3C42I3JHI46IBX2GBLKVSN33I3CUGPTPLX52`](https://stellar.expert/explorer/testnet/contract/CCNOW5JLIIRKHEP72REX3C42I3JHI46IBX2GBLKVSN33I3CUGPTPLX52) |
| Deployed | 2026-12-19, details in [`deployment.testnet.json`](deployment.testnet.json) |
| Example settled spend (1 XLM, 20 bps fee routed to treasury) | [`ef46dc0eb2c8e08b29a70f478e5d4dd96a9f83d8de81f13706484c27e005f937`](https://stellar.expert/explorer/testnet/tx/ef46dc0eb2c8e08b29a70f478e5d4dd96a9f83d8de81f13706484c27e005f937) |

`npm run pipeline:settle` produces this kind of transaction: a fee-routed XLM payment signed by the agent key. It does not call the vault contract. Receipt anchoring is optional and needs your own audit-trail URL.

The simulator page in `docs/` is an in-browser demo with sample values. It sends no transactions and fetches no live prices.

## Vault contract calls on testnet (limits enforced on-chain)

These transactions call the deployed vault contract directly. Steps and commands are in [docs/ONCHAIN_PROOF.md](docs/ONCHAIN_PROOF.md).

| Step | Transaction |
| :--- | :--- |
| Owner approves the vault to move up to 10 XLM | [`1977d3b9...687e`](https://stellar.expert/explorer/testnet/tx/1977d3b9e882a126ebf6c07579214dc8e63d3acbc172099dbe21e7924153687e) |
| Owner grants an allowance to an agent: 5 XLM total, 1 XLM per payment, shop address only | [`fdb7ca85...9df8`](https://stellar.expert/explorer/testnet/tx/fdb7ca85088b8c319ead113a395b7c44cc8c5289dd72d87fee0164be1f0c9df8) |
| Agent pays the shop 1 XLM through `execute_spend`: 0.998 XLM to the shop, 0.002 XLM fee to the treasury | [`1e7f33a8...a2d5`](https://stellar.expert/explorer/testnet/tx/1e7f33a8d99833f1a724f595c439cc8186c4e55bae0c4e259a970b19fdb9a2d5) |

Two payments were also refused by the contract. The CLI rejects them during simulation, so they appear in the terminal and not as on-chain transactions: a 2 XLM payment returned `Error #21` (PerTxLimitExceeded), and a payment to a receiver that is not the allowed shop returned `Error #20` (DestinationNotAllowed).
## Who it is for

Developers who run AI agents that pay for APIs and data. Tollgate gives each agent a capped, expiring, destination-scoped allowance instead of a private key. Stellar fits because fees are tiny, so a $0.0025 call is economical to settle.

## Try it in three commands

```bash
npm install
npm test
npm run demo
```

## Companion contracts

`src/lib/soroban-contracts.ts` also lists three optional companion contract clients (swarm allowance, inference escrow, profit vault). Their source is not in this repository and their addresses are not verified: for example the profit vault ID returns "Contract not found" on stellar.expert. Deploy your own and update the IDs before using those three MCP tools. The core vault above does not depend on them.

## How it works

<img width="914" height="512" alt="image" src="https://github.com/user-attachments/assets/6eb969d0-e7c0-49f9-bbd5-75bf658c71bc" />


## Features

- **Scoped allowances.** Time-limited, capped allowances with optional approved destinations and a per-transaction limit, enforced on-chain (`contracts/tollgate/src/lib.rs`) and mirrored in the SDK (`src/lib/scoped-allowance.ts`).
- **Protocol fee.** Each spend can route a small fee (default 20 bps, capped at 5%) to a treasury wallet you choose.
- **Proof-of-task escrow.** Funds are released only when a SHA-256 commitment matches (`conditional-escrow.ts` and the contract's escrow functions).
- **HTTP 402 gateway.** Middleware that verifies on-chain settlement and blocks replayed nonces (`x402-gateway.ts`, `x402-pipeline.ts`, `x402-v2.ts`).
- **Micro-streaming.** Pay-per-use calculations for metered APIs (`micro-stream.ts`).
- **TTL keeper.** Calculates when contract rent needs extending (`ttl-keeper.ts`).
- **Circuit breaker.** Admin `pause` and `unpause` to freeze all spending.
- **Market and oracle guards.** Reflector price checks for staleness and deviation, plus AXIS order-book slippage checks.
- **MCP server.** Exposes the above to Claude Desktop, Cursor and other agent runtimes.

## Quick start

Requires Node.js 20 or newer. The contract tests also need a Rust toolchain.

```bash
git clone https://github.com/tollgate-hq/tollgate.git
cd tollgate
npm install
npm test            # TypeScript tests
npm run build
cd contracts/tollgate && cargo test
```

## Configuration

Copy `.env.example` to `.env` to override the defaults.

| Variable | Purpose |
| :--- | :--- |
| `TREASURY_PUBLIC_KEY` | Wallet that receives protocol fees (defaults to the address in the code). |
| `CONTRACT_ID` | Your deployed Tollgate contract. |
| `STELLAR_NETWORK`, `HORIZON_URL`, `SOROBAN_RPC_URL` | Network endpoints (testnet by default). |
| `AUDIT_TRAIL_TESTNET_URL`, `AUDIT_TRAIL_MAINNET_URL`, `RECEIPT_VERIFY_URL` | Your own receipt-anchoring service (optional, see below). |
| `TOLLGATE_RECEIPTS=0` | Turn off pipeline receipts. |

`scripts/deploy-testnet.ts` deploys the contract to testnet. Before the companion-contract tools can work, put your own deployed contract IDs in `src/lib/soroban-contracts.ts`.

## SDK example

```typescript
import { TollgateClient, usdcToStroops } from "@helenahelenavanbeek-png/tollgate";

const client = new TollgateClient();

// 1. Give an agent a scoped allowance
client.registerAllowance({
  id: "agent-session-001",
  ownerPublicKey: "GOWNER...",
  agentPublicKey: "GAGENT...",
  maxStroops: usdcToStroops("10.00"),
  spentStroops: 0n,
  validFrom: Math.floor(Date.now() / 1000),
  validUntil: Math.floor(Date.now() / 1000) + 86400,
  active: true,
});

// 2. The agent pays for one API call
const result = client.spend({
  allowanceId: "agent-session-001",
  agentPublicKey: "GAGENT...",
  destination: "GAPIPROVIDER...",
  amountStroops: usdcToStroops("0.0025"),
  timestamp: Math.floor(Date.now() / 1000),
});

console.log(result.code, result.remainingStroops);
```

## MCP server

Add this to `claude_desktop_config.json` or your Cursor MCP settings (the package is on npm as `@helenahelenavanbeek-png/tollgate`):

```json
{
  "mcpServers": {
    "tollgate": {
      "command": "npx",
      "args": ["-y", "@helenahelenavanbeek-png/tollgate"]
    }
  }
}
```

To run from source instead, run `npm run build` and point `command` at `node` with `dist/cli/mcp-stdio.js`.

Tools exposed:

| Tool | What it does |
| :--- | :--- |
| `tollgate_discover_services`, `tollgate_register_service` | Find and register paid services. |
| `tollgate_evaluate_spend` | Pre-check budget, expiry and address-poisoning risk. |
| `tollgate_settle_x402_challenge` | Verify and settle an HTTP 402 payment challenge. |
| `tollgate_get_oracle_price` | Oracle price with staleness and deviation guards. |
| `tollgate_issue_agent_badge` | Build verification-credential metadata for an agent. |
| `tollgate_sentinel_audit` | Scan a transaction for memo injection, bad addresses and cap breaches. |
| `tollgate_swarm_node_status`, `tollgate_inference_escrow_status`, `tollgate_profit_vault_status` | Query companion contracts you have deployed. |

## Optional receipts

After a spend or a proof-of-task check you can build a canonical receipt and anchor only its SHA-256 hash to an audit-trail service. The receipt itself stays with you, and a failed anchor never blocks a payment (`anchorReceipt` returns `{ ok: false }`).

```typescript
import { anchorReceipt, buildSpendReceipt, createAuditTrailProvider } from "@helenahelenavanbeek-png/tollgate";

const provider = createAuditTrailProvider(); // uses AUDIT_TRAIL_TESTNET_URL
const receipt = buildSpendReceipt(request, result, { contractId: "CCONTRACT...", txHash });
const anchored = await anchorReceipt(receipt, provider, { tag: "tollgate-spend" });
```

The pipeline helper `executeOnChainPipelineSpend` anchors a receipt after each settled spend by default. Turn that off with `TOLLGATE_RECEIPTS=0` or `anchorReceiptFlag: false`. The service URLs are placeholders, so point them at your own node first. Nothing is sent when `CI` or `VITEST` is set.

## Project layout

| Path | Contents |
| :--- | :--- |
| `contracts/tollgate/` | Soroban smart contract (Rust) and its tests |
| `src/lib/` | Core library: allowances, escrow, x402, oracle, receipts |
| `src/cli/` | MCP stdio server and pipeline helpers |
| `src/sdk/` | `TollgateClient` |
| `scripts/` | Deploy, demo and settlement scripts |
| `tests/` | Vitest suites |
| `docs/` | Browser simulator, manifesto and integration notes |

## Documentation

- [`RUNBOOK.md`](RUNBOOK.md): operations, circuit breaker and monitoring
- [`SECURITY.md`](SECURITY.md): reporting vulnerabilities
- [`CONTRIBUTING.md`](CONTRIBUTING.md): development guidelines
- [`BENCHMARKS.md`](BENCHMARKS.md), [`CHANGELOG.md`](CHANGELOG.md)

## License

Released under the [MIT License](LICENSE).
