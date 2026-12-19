#!/usr/bin/env node
import { provisionSandbox, executeSandboxSpend, inspectBalance, anchorSandboxReceipt } from "../src/cli/sandbox.js";
import { createAuditTrailProvider } from "../src/lib/audit-trail-provider.js";

// Opt-in: `npm run demo -- --receipt` anchors a public receipt for the sandbox spend.
const WITH_RECEIPT = process.argv.includes("--receipt");

async function runDemo() {
  console.log("================================================================================");
  console.log("🚂 TOLLGATE: AUTONOMOUS AI AGENT MICRO-SETTLEMENT PROTOCOL (SOROBAN / STELLAR)");
  console.log("================================================================================");
  console.log("Contract ID:      CCNOW5JLIIRKHEP72REX3C42I3JHI46IBX2GBLKVSN33I3CUGPTPLX52");
  console.log("Mode:             LOCAL SANDBOX (in-memory, no on-chain tx). Contract is on Stellar Testnet");
  console.log("Treasury Address: GDAY6BKXN462PT5XOG3KAO3RH6ZW3TSFUIMFAYNA5GIPY7TVT6GH7BXQ");
  console.log("Protocol Fee:     20 bps (0.20% Automated On-Chain Routing)");
  console.log("--------------------------------------------------------------------------------\n");

  console.log("1. Provisioning Autonomous Agent Sandbox Session...");
  const env = provisionSandbox("Claude-Code-Agent-7", "25.00", 20);
  console.log(`   [OK] Agent Name:       ${env.agent.name}`);
  console.log(`   [OK] Agent Public Key: ${env.agent.publicKey.substring(0, 16)}...`);
  console.log(`   [OK] Scoped Allowance: $25.00 USDC (TTL: 24 Hours)`);
  console.log(`   [OK] Owner Public Key: ${env.ownerAddress.substring(0, 16)}...`);

  console.log("\n2. Inspecting Initial Balance...");
  let bal = inspectBalance(env, env.allowance.id);
  console.log(`   [Balance] Remaining: $${bal.remainingUsdc} USDC (${bal.remainingStroops} stroops)`);
  console.log(`   [Status]  Active: ${bal.active} | Expired: ${bal.isExpired}`);

  console.log("\n3. Simulating Autonomous AI Agent LLM Inference Micro-Spend ($0.45 USDC)...");
  const spend = executeSandboxSpend(env, "0.45", "inference:gemini-1.5-pro");
  const { result, feeStroops, netStroops } = spend;

  if (result.ok) {
    console.log(`   [SUCCESS] Spend authorized by the Tollgate allowance engine (local sandbox, no on-chain tx)`);
    console.log(`   [Split]   Gross Spend:     $0.4500000 USDC`);
    console.log(`   [Split]   Protocol Fee:    ${feeStroops} stroops (20 bps -> Treasury ${env.treasuryAddress.substring(0, 10)}...)`);
    console.log(`   [Split]   Net to Provider: ${netStroops} stroops`);
    console.log(`   [Circuit] Circuit Breaker Status: HEALTHY (Unpaused)`);
  } else {
    console.error(`   [FAILED] Spend rejected: ${result.message}`);
  }

  console.log("\n4. Inspecting Updated Post-Spend Balance...");
  bal = inspectBalance(env, env.allowance.id);
  console.log(`   [Balance] Remaining: $${bal.remainingUsdc} USDC (${bal.remainingStroops} stroops)`);
  console.log(`   [Spent]   Accumulated Spent: ${bal.spentStroops} stroops`);

  if (WITH_RECEIPT) {
    console.log("\n5. Anchoring a Public Receipt for the Sandbox Spend (opt-in --receipt)...");
    const anchored = await anchorSandboxReceipt(spend, createAuditTrailProvider());
    if (anchored.ok) {
      console.log(`   [Receipt] Only the SHA-256 left Tollgate: ${anchored.contentSha256}`);
      console.log(`   [Receipt] Verify it yourself: ${anchored.verifyUrl}`);
      console.log("   [Note]    Tagged tollgate-sandbox: this spend was simulated, not settled on-chain.");
    } else {
      console.log(`   [Receipt] Not anchored (${anchored.error}). The spend above is unaffected.`);
    }
  }

  console.log("\n================================================================================");
  console.log("✅ TOLLGATE SANDBOX DEMO COMPLETED (local simulation)");
  console.log("================================================================================");
}

runDemo().catch((err) => {
  console.error("Demo failed:", err);
  process.exit(1);
});
