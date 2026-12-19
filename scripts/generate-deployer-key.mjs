// Creates a throwaway TESTNET deployer key in .deployer_key.json (git-ignored).
// Never reuse a wallet that holds real money for this.
import { Keypair } from "@stellar/stellar-sdk";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const keyPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.deployer_key.json");
if (fs.existsSync(keyPath)) {
  const existing = JSON.parse(fs.readFileSync(keyPath, "utf-8"));
  console.log("Deployer key already exists.");
  console.log("Deployer public key:", existing.publicKey);
} else {
  const kp = Keypair.random();
  fs.writeFileSync(keyPath, JSON.stringify({ publicKey: kp.publicKey(), secretKey: kp.secret() }, null, 2));
  console.log("New testnet deployer key created in .deployer_key.json (keep it private).");
  console.log("Deployer public key:", kp.publicKey());
}
