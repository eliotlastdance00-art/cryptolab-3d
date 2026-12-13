import type { ReferenceCryptoLoader } from '@application/index';

/**
 * Lazy loader: the noble/scure libraries become a separate chunk that is only
 * downloaded the first time a lab asks for a reference result.
 */
export const loadReferenceCrypto: ReferenceCryptoLoader = () =>
  import('./NobleReferenceCrypto').then((m) => m.nobleReferenceCrypto);
