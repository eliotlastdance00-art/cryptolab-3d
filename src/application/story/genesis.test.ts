import {
  decodeGenesisHeadline,
  GENESIS,
  GENESIS_SCENES,
  GENESIS_TARGET_HEX,
  genesisFields,
  genesisMiningJob,
  verifyGenesisNonce,
} from './genesis';

describe('genesis story data', () => {
  it('cuts the header into its six real fields', () => {
    const fields = genesisFields();
    expect(fields.map((f) => f.key)).toEqual([
      'version',
      'prevBlock',
      'merkleRoot',
      'time',
      'bits',
      'nonce',
    ]);
    expect(fields.map((f) => f.hex).join('')).toBe(GENESIS.headerHex);
    expect(fields[1]!.hex).toBe('0'.repeat(64)); // no parent block
    expect(fields[5]!.hex).toBe('1dac2b7c'); // 2083236893, little-endian
  });

  it('decodes the headline from the coinbase script', () => {
    const d = decodeGenesisHeadline();
    expect(d.headline).toBe(
      'The Times 03/Jan/2009 Chancellor on brink of second bailout for banks',
    );
    expect(d.pushes.map((p) => p.hex.length / 2)).toEqual([4, 1, 69]);
  });

  it('has a target of difficulty 1 and verifies Satoshi’s nonce', () => {
    expect(GENESIS_TARGET_HEX).toBe('00000000ffff' + '0'.repeat(52));
    expect(verifyGenesisNonce(GENESIS.nonce)).toEqual({
      hash: GENESIS.hash,
      zeroBits: 43,
      valid: true,
    });
    expect(verifyGenesisNonce(GENESIS.nonce + 1).valid).toBe(false);
  });

  it('builds searches that must pass through the real nonce', () => {
    for (const reach of [1_000_000, 50_000_000, 'all'] as const) {
      const job = genesisMiningJob(reach);
      expect(job.start).toBeLessThanOrEqual(GENESIS.nonce);
      expect(job.end).toBeGreaterThan(GENESIS.nonce);
      expect(job.end).toBeLessThanOrEqual(2 ** 32);
    }
    expect(genesisMiningJob('all').start).toBe(0);
  });

  it('dates every scene and cites a source for each', () => {
    for (const s of GENESIS_SCENES) {
      expect(Number.isNaN(Date.parse(s.at))).toBe(false);
      expect(s.sources.length).toBeGreaterThan(0);
    }
    expect(new Date(GENESIS.time * 1000).toISOString()).toBe('2009-01-03T18:15:05.000Z');
  });
});
