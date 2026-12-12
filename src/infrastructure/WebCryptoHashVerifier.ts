import type { HashVerifier } from '@application/index';

/** Adapter: the platform's native SHA-256 (WebCrypto), used to cross-check our implementation. */
export class WebCryptoHashVerifier implements HashVerifier {
  constructor(private readonly subtle: SubtleCrypto | null = globalThis.crypto?.subtle ?? null) {}

  async sha256(message: Uint8Array): Promise<Uint8Array> {
    if (!this.subtle) throw new Error('WebCrypto is not available (requires a secure context)');
    return new Uint8Array(await this.subtle.digest('SHA-256', message as BufferSource));
  }
}
