/**
 * Code shown in chapter 2's "Kod" layer, as it stands in its source. It lives
 * here and not in the locale files: code is the same in every language, and its
 * braces would be read as message placeholders.
 */

/** bitcoin/bitcoin src/validation.cpp (master, checked 2026-12-17). */
export const CORE_SUBSIDY = `// bitcoin/src/validation.cpp
CAmount GetBlockSubsidy(int nHeight, const Consensus::Params& consensusParams)
{
    int halvings = nHeight / consensusParams.nSubsidyHalvingInterval;
    // Force block reward to zero when right shift is undefined.
    if (halvings >= 64)
        return 0;

    CAmount nSubsidy = 50 * COIN;
    // Subsidy is cut in half every 210,000 blocks which will occur approximately every 4 years.
    nSubsidy >>= halvings;
    return nSubsidy;
}`;

/** bitcoin/bitcoin src/validation.cpp, `ConnectBlock` (master, checked 2026-12-17). */
export const CORE_COINBASE_CHECK = `// bitcoin/src/validation.cpp, ConnectBlock
CAmount blockReward = nFees + GetBlockSubsidy(pindex->nHeight, params.GetConsensus());
if (block.vtx[0]->GetValueOut() > blockReward && state.IsValid()) {
    state.Invalid(BlockValidationResult::BLOCK_CONSENSUS, "bad-cb-amount",
                  strprintf("coinbase pays too much (actual=%d vs limit=%d)", block.vtx[0]->GetValueOut(), blockReward));
}`;

/** The loop that runs on this page (src/domain/network/relay.ts). */
export const RELAY_LOOP = `// src/domain/network/relay.ts
for (const from of frontier) {
  for (const node of graph[from] ?? []) {
    if (seen.has(node) || !online(node)) continue;
    seen.add(node);
    out.push({ node, from, hop, accepted: valid });
    if (valid) next.push(node);
  }
}`;
