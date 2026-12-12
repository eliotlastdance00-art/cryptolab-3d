// @vitest-environment node
import { WebCryptoHashVerifier } from './WebCryptoHashVerifier';

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

describe('WebCryptoHashVerifier', () => {
  it('hashes with the platform SHA-256', async () => {
    const digest = await new WebCryptoHashVerifier().sha256(new TextEncoder().encode('abc'));
    expect(hex(digest)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('fails clearly when WebCrypto is missing', async () => {
    await expect(new WebCryptoHashVerifier(null).sha256(new Uint8Array())).rejects.toThrow(
      'WebCrypto',
    );
  });
});
