# Reproduce the on-chain proof (Stellar testnet)

Requires the [Stellar CLI](https://github.com/stellar/stellar-cli/releases). Run in PowerShell. All keys are throwaway testnet keys.

```powershell
stellar keys generate owner  --network testnet --fund
stellar keys generate agent  --network testnet --fund
stellar keys generate shop   --network testnet --fund
stellar keys generate other  --network testnet --fund

$C     = "CCNOW5JLIIRKHEP72REX3C42I3JHI46IBX2GBLKVSN33I3CUGPTPLX52"   # Tollgate vault
$TOKEN = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"   # native XLM (testnet)
$OWNER = stellar keys address owner
$AGENT = stellar keys address agent
$SHOP  = stellar keys address shop
$OTHER = stellar keys address other

# 1. Owner lets the vault move up to 10 XLM (100000000 stroops)
$ledger = (Invoke-RestMethod -Method Post -Uri https://soroban-testnet.stellar.org -ContentType 'application/json' -Body '{"jsonrpc":"2.0","id":1,"method":"getLatestLedger"}').result.sequence
$exp = $ledger + 100000
stellar contract invoke --id $TOKEN --source owner --network testnet -- approve --from $OWNER --spender $C --amount 100000000 --expiration_ledger $exp

# 2. Owner grants the agent an allowance: 5 XLM total, 1 XLM per payment, shop only
$until = [DateTimeOffset]::UtcNow.AddDays(1).ToUnixTimeSeconds()
$dest = '"' + $SHOP + '"'
stellar contract invoke --id $C --source owner --network testnet -- grant_scoped_allowance --owner $OWNER --agent $AGENT --allowed_destination $dest --max_stroops 50000000 --per_tx_limit 10000000 --valid_until $until

# Check that allowed_destination is the shop address and not null
stellar contract invoke --id $C --source agent --network testnet --send=no -- get_allowance --owner $OWNER --agent $AGENT

# 3. Agent pays the shop 1 XLM (succeeds, fee goes to the treasury)
stellar contract invoke --id $C --source agent --network testnet -- execute_spend --owner $OWNER --agent $AGENT --destination $SHOP --amount 10000000

# 4. Limits: both must be refused
stellar contract invoke --id $C --source agent --network testnet -- execute_spend --owner $OWNER --agent $AGENT --destination $SHOP --amount 20000000    # Error #21
stellar contract invoke --id $C --source agent --network testnet -- execute_spend --owner $OWNER --agent $AGENT --destination $OTHER --amount 10000000   # Error #20
```

Notes:
- Error numbers come from `contracts/tollgate/src/lib.rs` (#20 DestinationNotAllowed, #21 PerTxLimitExceeded).
- The optional destination must be passed as JSON (a quoted string). Check `get_allowance` shows the shop address; `null` means the restriction was not applied.
- Amounts are in stroops (1 XLM = 10,000,000).