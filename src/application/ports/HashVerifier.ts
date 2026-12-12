/** Port: an independent, trusted SHA-256 (e.g. the platform's WebCrypto) to cross-check ours. */
export interface HashVerifier {
  sha256(message: Uint8Array): Promise<Uint8Array>;
}
