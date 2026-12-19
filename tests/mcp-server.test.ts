import { describe, it, expect, beforeEach } from "vitest";
import { TollgateMcpServer } from "../src/lib/mcp-server.js";
import { AgentRegistry } from "../src/lib/agent-registry.js";
import { X402Gateway } from "../src/lib/x402-gateway.js";
import { ScopedAllowance } from "../src/types.js";

describe("TollgateMcpServer - LLM Tool Integration", () => {
  let mcp: TollgateMcpServer;
  let registry: AgentRegistry;
  let gateway: X402Gateway;

  const agentWallet = "GAMTQVO67WYDPGBFANIHYF2D2N3YIIEFNMJXEVKCRFMJMA2Q5IZXBSAI";
  const merchantWallet = "GDAY6BKXN462PT5XOG3KAO3RH6ZW3TSFUIMFAYNA5GIPY7TVT6GH7BXQ";

  beforeEach(() => {
    registry = new AgentRegistry();
    gateway = new X402Gateway(merchantWallet, 500000n, "stellar:pubnet");
    mcp = new TollgateMcpServer(registry, gateway);
  });

  it("should register core tools on initialization", () => {
    const tools = mcp.getTools();
    expect(tools.length).toBeGreaterThanOrEqual(4);
    const names = tools.map(t => t.name);
    expect(names).toContain("tollgate_discover_services");
    expect(names).toContain("tollgate_register_service");
    expect(names).toContain("tollgate_evaluate_spend");
    expect(names).toContain("tollgate_settle_x402_challenge");
  });

  it("should execute tollgate_register_service and tollgate_discover_services through MCP", async () => {
    const regResult = await mcp.executeTool("tollgate_register_service", {
      agentPublicKey: agentWallet,
      serviceId: "agent-researcher",
      name: "Autonomous Arxiv Researcher",
      description: "Summarizes crypto and ML papers",
      tags: ["research", "academic"],
      endpointUrl: "https://api.example.com/research",
      costStroops: "300000",
    });

    expect(regResult.success).toBe(true);
    expect(regResult.registrationHash).toBeDefined();

    const discoveryResult = await mcp.executeTool("tollgate_discover_services", {
      tag: "research",
    });

    expect(discoveryResult.count).toBe(1);
    expect(discoveryResult.services[0].serviceId).toBe("agent-researcher");
    expect(discoveryResult.services[0].costUSDC).toBe("0.0300");
  });

  it("should enforce allowance spend evaluation through MCP", async () => {
    const mockAllowance: ScopedAllowance = {
      id: "agent-session-1",
      ownerPublicKey: merchantWallet,
      agentPublicKey: agentWallet,
      maxStroops: 5000000n,
      spentStroops: 0n,
      validFrom: Math.floor(Date.now() / 1000) - 100,
      validUntil: Math.floor(Date.now() / 1000) + 3600,
      allowedDestinations: [merchantWallet],
      active: true,
      protocolFeeBps: 20,
    };

    mcp.registerAllowance(mockAllowance);

    const spendResult = await mcp.executeTool("tollgate_evaluate_spend", {
      allowanceId: "agent-session-1",
      agentPublicKey: agentWallet,
      destinationAddress: merchantWallet,
      spendStroops: "500000",
    });

    expect(spendResult.authorized).toBe(true);
    expect(spendResult.remainingBudgetStroops).toBe("4500000"); // 5,000,000 - 500,000
  });
});
