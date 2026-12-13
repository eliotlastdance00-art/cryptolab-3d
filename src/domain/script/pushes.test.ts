import { bytesFromHex } from '../bytes';
import { readPushes } from './pushes';

/** Genesis coinbase scriptSig (mempool.space /api/tx/4a5e1e4b…/hex, bytes 42…118). */
const GENESIS_SCRIPT_SIG =
  '04ffff001d0104455468652054696d65732030332f4a616e2f32303039204368616e63656c6c6f72206f6e206272696e6b206f66207365636f6e64206261696c6f757420666f722062616e6b73';

describe('readPushes', () => {
  it('splits the genesis coinbase into nBits, 4 and the newspaper headline', () => {
    const pushes = readPushes(bytesFromHex(GENESIS_SCRIPT_SIG));
    expect(pushes.map((p) => p.opcode)).toEqual([0x04, 0x01, 0x45]);
    expect([...pushes[0]!.data]).toEqual([0xff, 0xff, 0x00, 0x1d]);
    expect([...pushes[1]!.data]).toEqual([0x04]);
    expect(new TextDecoder().decode(pushes[2]!.data)).toBe(
      'The Times 03/Jan/2009 Chancellor on brink of second bailout for banks',
    );
    expect(pushes[2]!.offset).toBe(7);
  });

  it('reads OP_PUSHDATA1 and OP_PUSHDATA2', () => {
    expect(readPushes(new Uint8Array([0x4c, 2, 7, 8]))[0]!.data).toEqual(new Uint8Array([7, 8]));
    expect(readPushes(new Uint8Array([0x4d, 1, 0, 9]))[0]!.data).toEqual(new Uint8Array([9]));
  });

  it('refuses non-push opcodes and truncated pushes', () => {
    expect(() => readPushes(new Uint8Array([0x76]))).toThrow(/not a data push/);
    expect(() => readPushes(new Uint8Array([0x05, 1, 2]))).toThrow(/past the end/);
    expect(() => readPushes(new Uint8Array([0x4d, 1]))).toThrow(/truncated/);
  });
});
