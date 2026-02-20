# Terravera

> *Terra* (earth) + *Vera* (true) — **True Earth.**
> End-to-end traceability of critical minerals from mine to manufacturer, with milestone-based trade finance on IOTA.

## Problem

The EU Battery Regulation (2023/1542) mandates full supply-chain traceability for critical minerals (cobalt, lithium, tantalum, nickel, tin) by 2027. Today:

- **Conflict minerals** from the DRC fund armed groups; OECD due-diligence compliance is paper-based and unauditable.
- **Trade finance** for mineral shipments suffers a trust deficit — funders cannot verify what is shipped, from where, or whether it is conflict-free.
- **Carbon footprint** data is self-reported and unverifiable, enabling greenwashing.

## Solution

Terravera creates a **digital passport for every mineral batch**, tracking it from extraction through processing, transport, and manufacturing. An on-chain escrow releases funds progressively at each verified supply-chain step — fusing traceability and financing into a single flow.

## Architecture

```
PHYSICAL WORLD              ON-CHAIN (IOTA Move)
─────────────               ─────────────────────
Mine site              ──▶  MineralPassport (shared object)
Refinery               ──▶  ProcessingStep
Shipping               ──▶  ShipmentRecord
EU Factory             ──▶  DeliveryConfirmation

Each step triggers:
  1. Notarisation of certificates/documents
  2. Update of MineralPassport metadata
  3. Partial payment release from EscrowVault
```

### Smart Contracts

| Module | Purpose |
|--------|---------|
| `mineral_passport.move` | Batch passport with supply-chain steps and carbon tracking |
| `escrow_vault.move` | Milestone-based payment escrow tied to passport stages |
| `compliance.move` | OECD Due Diligence 5-step certification |
| `notarization.move` | Document hash anchoring and verification |

### Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| Mine Dashboard | `/` | Register mineral batches, upload extraction licences |
| Passport View | `/passport/:id` | Full supply-chain timeline, carbon chart, escrow status |
| Escrow Manager | `/escrow` | Create escrows, release milestones, track payments |
| Compliance Audit | `/compliance` | Issue OECD certificates, upload audit reports |
| Public Scanner | `/scan` | QR/ID-based read-only verification for regulators |

## Tech Stack

- **Blockchain**: IOTA Move (testnet)
- **Smart contracts**: Move 2024.beta edition
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS v4
- **IOTA integration**: `@iota/dapp-kit` + `@iota/iota-sdk`
- **State management**: `@tanstack/react-query`
- **Routing**: React Router v6

## Project Structure

```
terravera/
├── contracts/
│   ├── Move.toml
│   ├── sources/
│   │   ├── mineral_passport.move
│   │   ├── escrow_vault.move
│   │   ├── compliance.move
│   │   └── notarization.move
│   └── tests/
│       ├── mineral_passport_tests.move
│       ├── escrow_vault_tests.move
│       ├── compliance_tests.move
│       └── notarization_tests.move
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── config/constants.ts
│       ├── hooks/
│       ├── components/
│       └── pages/
├── scripts/
│   ├── deploy.sh
│   └── e2e-test.ts
├── .env.example
└── README.md
```

## Prerequisites

- [IOTA CLI](https://github.com/iotaledger/iota/releases) v1.2+
- Node.js 18+
- npm or pnpm

## Quick Start

### 1. Configure IOTA Testnet

```bash
iota client new-env --rpc "https://api.testnet.iota.cafe:443" --alias testnet
iota client switch --env testnet
iota client faucet
```

### 2. Build & Test Contracts

```bash
cd contracts
iota move build
iota move test
```

### 3. Deploy to Testnet

```bash
iota client publish --gas-budget 100000000 --json
```

Copy the `packageId` and `PassportRegistry` object ID from the output into `.env` or `frontend/src/config/constants.ts`.

### 4. Run Frontend

```bash
cd frontend
npm install
npm run dev
```

### 5. Run E2E Tests

```bash
cd scripts
npm install
npx tsx e2e-test.ts
```

## Environment Variables

Copy `.env.example` to `.env` and fill in deployed values:

```
VITE_PACKAGE_ID=0x...
VITE_PASSPORT_REGISTRY_ID=0x...
```

## Testnet Deployment

| Resource | Value |
|----------|-------|
| Package ID | `0xcc396789a9dbc4556d86ea19351f21b819c01a2ef9d885a020b569761394298c` |
| PassportRegistry | `0xb1197ffdc8a414297f1f917b9796591de5b3bddaf58dd9e466fbb137a4505c0c` |
| Network | IOTA Testnet |
| RPC | `https://api.testnet.iota.cafe:443` |
| Explorer | `https://explorer.iota.org/?network=testnet` |

## Test Coverage

**Move unit tests**: 17 tests across 4 modules — all passing.

| Module | Tests |
|--------|-------|
| mineral_passport | create, processing step, full supply chain, finalise, cannot finalise early, cannot skip stage |
| escrow_vault | create & release, cancel, cannot release future milestone, non-funder auth, amounts must match |
| compliance | issue certificate, fully compliant check, partial compliance |
| notarization | notarize, verify, tamper detection |

**E2E tests**: 12 on-chain integration tests — all passing.

## Licence

Apache-2.0
