import { toHex } from '../hashing/bits';
import { sha256 } from '../hashing/sha256';
import { invariant } from '../shared/DomainError';
import { decodeFields, readUintLE, readVarInt, type ByteField, type DecodedField } from './fields';

export interface TxInput {
  /** The coin this input spends: its transaction id (display order) and output index. */
  readonly prevTxid: string;
  readonly vout: number;
  readonly scriptSig: Uint8Array;
  readonly sequence: number;
  /** No previous coin: the all-zero txid with index 0xffffffff marks a coinbase input. */
  readonly coinbase: boolean;
}

export interface TxOutput {
  /** Amount in satoshi (1 BTC = 100,000,000 sat). */
  readonly valueSat: bigint;
  readonly scriptPubKey: Uint8Array;
}

export interface Transaction {
  readonly version: number;
  readonly inputs: readonly TxInput[];
  readonly outputs: readonly TxOutput[];
  readonly locktime: number;
  /** SHA-256d of the serialized bytes, in display (reversed) order. */
  readonly txid: string;
  /**
   * Every byte, mapped to a field. Keys are `version`, `inputCount`,
   * `input[i].prevTxid|vout|scriptLength|scriptSig|sequence`, `outputCount`,
   * `output[i].value|scriptLength|scriptPubKey` and `locktime`.
   */
  readonly fields: readonly DecodedField[];
}

const NO_COIN = '00'.repeat(32);
const NO_INDEX = 0xffffffff;

/**
 * Reads a legacy (pre-SegWit) transaction, byte by byte. Every Bitcoin
 * transaction before August 2017 is in this format, including all the ones the
 * story shows. SegWit's marker byte is refused rather than misread.
 */
export function parseTransaction(bytes: Uint8Array): Transaction {
  const fields: ByteField[] = [];
  let at = 0;
  const take = (key: string, length: number, encoding: ByteField['encoding']) => {
    invariant(length > 0 && at + length <= bytes.length, `geçirim gysga: ${key}`);
    fields.push({ key, start: at, end: at + length, encoding });
    const raw = bytes.subarray(at, at + length);
    at += length;
    return raw;
  };
  const count = (key: string) => {
    const v = readVarInt(bytes, at);
    take(key, v.size, 'varint');
    return Number(v.value);
  };

  const version = Number(readUintLE(take('version', 4, 'uint-le')));
  invariant(bytes[at] !== 0x00, 'SegWit geçirimleri goldanmaýar');

  const inputs: TxInput[] = [];
  const inputCount = count('inputCount');
  for (let i = 0; i < inputCount; i++) {
    const p = `input[${i}]`;
    const prev = take(`${p}.prevTxid`, 32, 'hash');
    const vout = Number(readUintLE(take(`${p}.vout`, 4, 'uint-le')));
    const scriptSig = take(`${p}.scriptSig`, count(`${p}.scriptLength`), 'bytes');
    const sequence = Number(readUintLE(take(`${p}.sequence`, 4, 'uint-le')));
    const prevTxid = toHex(prev.slice().reverse());
    inputs.push({
      prevTxid,
      vout,
      scriptSig: scriptSig.slice(),
      sequence,
      coinbase: prevTxid === NO_COIN && vout === NO_INDEX,
    });
  }

  const outputs: TxOutput[] = [];
  const outputCount = count('outputCount');
  for (let i = 0; i < outputCount; i++) {
    const p = `output[${i}]`;
    const valueSat = readUintLE(take(`${p}.value`, 8, 'uint-le'));
    const scriptPubKey = take(`${p}.scriptPubKey`, count(`${p}.scriptLength`), 'bytes');
    outputs.push({ valueSat, scriptPubKey: scriptPubKey.slice() });
  }

  const locktime = Number(readUintLE(take('locktime', 4, 'uint-le')));
  invariant(at === bytes.length, `geçirimden soň artyk ${bytes.length - at} baýt bar`);

  return {
    version,
    inputs,
    outputs,
    locktime,
    txid: toHex(sha256(sha256(bytes)).reverse()),
    fields: decodeFields(bytes, fields),
  };
}

/** A coinbase transaction has exactly one input, and it spends no previous coin. */
export const isCoinbase = (tx: Transaction): boolean =>
  tx.inputs.length === 1 && tx.inputs[0]?.coinbase === true;

/** The sum of all outputs, in satoshi. */
export const valueOut = (tx: Transaction): bigint =>
  tx.outputs.reduce((sum, o) => sum + o.valueSat, 0n);
