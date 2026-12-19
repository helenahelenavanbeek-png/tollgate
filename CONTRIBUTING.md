# Contributing to Tollgate

Welcome to **Tollgate** — the open-source Autonomous AI Agent Scoped-Allowance & Micro-Settlement Protocol on Stellar & Soroban.

## Coding Standards

- **TypeScript `strict` mode:** The entire codebase compiles with `strict: true`. No implicit any, unchecked index accesses, or unhandled nulls.
- **Pure & Mockable:** All Stellar Horizon and Soroban RPC interactions must reside in dedicated service boundaries and be fully mockable in tests without requiring live network access or funded testnet accounts.
- **Zod Schema Validation:** Every public parameter, payload, and configuration input must be validated via Zod schemas before processing.
- **Security-First Invariants:** Never accept raw private keys. Autonomous agent authorizations must be scoped via session keypairs, expiration epochs, and maximum spending limits.

## Development Setup

```bash
git clone https://github.com/helenahelenavanbeek-png/tollgate.git
cd tollgate
npm install
npm test
npm run build
```

## Pull Request Checklist

- [ ] Linked to target issue (`Closes #NN`)
- [ ] `npm run lint` passes with zero TypeScript warnings or errors
- [ ] `npm test` passes with 100% test coverage for new functionality
- [ ] `npm run build` succeeds cleanly
- [ ] Documentation and comments preserved
