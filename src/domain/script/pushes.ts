import { invariant } from '../shared/DomainError';

/** One element of a script made only of data pushes (as in a coinbase scriptSig). */
export interface ScriptPush {
  /** Offset of the opcode byte. */
  readonly offset: number;
  /** The push opcode: 0x01…0x4b pushes that many bytes, 0x4c/0x4d use a length prefix. */
  readonly opcode: number;
  readonly data: Uint8Array;
}

/**
 * Splits a push-only script into its pushes. Opcodes 0x01–0x4b push that many
 * bytes; OP_PUSHDATA1 (0x4c) and OP_PUSHDATA2 (0x4d) read a 1- or 2-byte
 * little-endian length first. Anything else is not a push and is refused.
 */
export function readPushes(script: Uint8Array): ScriptPush[] {
  const pushes: ScriptPush[] = [];
  let i = 0;
  while (i < script.length) {
    const offset = i;
    const opcode = script[i++] ?? 0;
    let length: number;
    if (opcode >= 0x01 && opcode <= 0x4b) length = opcode;
    else if (opcode === 0x4c) length = script[i++] ?? -1;
    else if (opcode === 0x4d) {
      length = (script[i] ?? 0) | ((script[i + 1] ?? 0) << 8);
      invariant(i + 2 <= script.length, 'truncated OP_PUSHDATA2 length');
      i += 2;
    } else invariant(false, `opcode 0x${opcode.toString(16)} is not a data push`);
    invariant(length >= 0 && i + length <= script.length, 'push runs past the end of the script');
    pushes.push({ offset, opcode, data: script.subarray(i, i + length) });
    i += length;
  }
  return pushes;
}
