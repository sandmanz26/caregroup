// Node-backed stand-in for expo-crypto in unit tests (the native module isn't available under Jest).
const nodeCrypto = require('crypto')

module.exports = {
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_alg, data) => nodeCrypto.createHash('sha256').update(data).digest('hex'),
  getRandomBytes: (n) => new Uint8Array(nodeCrypto.randomBytes(n)),
}
