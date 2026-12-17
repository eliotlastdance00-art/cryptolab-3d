import { bytesFromHex } from './fields';
import { isCoinbase, parseTransaction, valueOut } from './transaction';

/** mempool.space /api/tx/4a5e1e4b…/hex: the coinbase of the genesis block. */
const GENESIS_COINBASE =
  '01000000010000000000000000000000000000000000000000000000000000000000000000ffffffff4d04ffff001d0104455468652054696d65732030332f4a616e2f32303039204368616e63656c6c6f72206f6e206272696e6b206f66207365636f6e64206261696c6f757420666f722062616e6b73ffffffff0100f2052a01000000434104678afdb0fe5548271967f1a67130b7105cd6a828e03909a67962e0ea1f61deb649f6bc3f4cef38c4f35504e51ec112de5c384df7ba0b8d578a4c702b6bf11d5fac00000000';

describe('parseTransaction', () => {
  const tx = parseTransaction(bytesFromHex(GENESIS_COINBASE));

  it('reads the genesis coinbase: one input that spends no coin, one 50 BTC output', () => {
    expect(tx.version).toBe(1);
    expect(tx.inputs).toHaveLength(1);
    expect(tx.inputs[0]?.coinbase).toBe(true);
    expect(tx.inputs[0]?.vout).toBe(0xffffffff);
    expect(tx.inputs[0]?.scriptSig).toHaveLength(0x4d);
    expect(tx.outputs).toHaveLength(1);
    expect(tx.outputs[0]?.valueSat).toBe(5_000_000_000n);
    expect(tx.outputs[0]?.scriptPubKey).toHaveLength(0x43);
    expect(tx.locktime).toBe(0);
    expect(isCoinbase(tx)).toBe(true);
    expect(valueOut(tx)).toBe(5_000_000_000n);
  });

  it('hashes to the genesis merkle root, since it is the only transaction', () => {
    expect(tx.txid).toBe('4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b');
  });

  it('maps every byte to a named field, in order', () => {
    expect(tx.fields.map((f) => f.key)).toEqual([
      'version',
      'inputCount',
      'input[0].prevTxid',
      'input[0].vout',
      'input[0].scriptLength',
      'input[0].scriptSig',
      'input[0].sequence',
      'outputCount',
      'output[0].value',
      'output[0].scriptLength',
      'output[0].scriptPubKey',
      'locktime',
    ]);
    expect(tx.fields.at(-1)?.end).toBe(GENESIS_COINBASE.length / 2);
    tx.fields.slice(1).forEach((f, i) => expect(f.start).toBe(tx.fields[i]?.end));
  });

  it('is not a coinbase when the input spends a real coin', () => {
    const spend = GENESIS_COINBASE.replace('0000000000ffffffff4d', '0100000000ffffffff4d');
    const parsed = parseTransaction(bytesFromHex(spend));
    expect(parsed.inputs[0]?.coinbase).toBe(false);
    expect(isCoinbase(parsed)).toBe(false);
  });

  it('refuses truncated, padded and SegWit bytes', () => {
    expect(() => parseTransaction(bytesFromHex(GENESIS_COINBASE.slice(0, -2)))).toThrow();
    expect(() => parseTransaction(bytesFromHex(`${GENESIS_COINBASE}00`))).toThrow(/artyk/);
    expect(() => parseTransaction(bytesFromHex('010000000001'))).toThrow(/SegWit/);
  });
});
