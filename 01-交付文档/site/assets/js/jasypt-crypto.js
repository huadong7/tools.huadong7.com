/*
 * Jasypt-compatible crypto implementation (browser WebCrypto, no dependencies).
 * Algorithm profile verified against org.jasypt:jasypt 1.9.3 StandardPBEStringEncryptor:
 *   algorithm  = PBEWithHmacSHA256AndAES_128
 *   kdf        = PBKDF2-HMAC-SHA256, iterations = 1000, dkLen = 128 bits
 *   cipher     = AES-128-CBC with PKCS#7 padding (WebCrypto AES-CBC uses PKCS#7)
 *   salt/iv    = 16 bytes each, randomly generated per encryption
 *   wire format= Base64(salt || iv || ciphertext)
 *
 * NOTE: jasypt's keyObtentionIterations default is 1000; do not change unless
 * the target application explicitly calls setKeyObtentionIterations().
 */
(function (global) {
  'use strict';

  var DEFAULT_ALGORITHM = 'PBEWithHmacSHA256AndAES_128';
  var SUPPORTED_ALGORITHMS = [DEFAULT_ALGORITHM];

  var encoder = new TextEncoder();
  var decoder = new TextDecoder('utf-8');

  function assertCrypto() {
    if (!global.crypto || !global.crypto.subtle) {
      throw new Error('当前环境不支持 WebCrypto，请通过 https 或 localhost 打开本页');
    }
  }

  function randomBytes(length) {
    return global.crypto.getRandomValues(new Uint8Array(length));
  }

  function concatBytes() {
    var parts = Array.prototype.slice.call(arguments);
    var total = 0;
    var i;
    for (i = 0; i < parts.length; i++) total += parts[i].length;
    var out = new Uint8Array(total);
    var offset = 0;
    for (i = 0; i < parts.length; i++) {
      out.set(parts[i], offset);
      offset += parts[i].length;
    }
    return out;
  }

  function bytesToBase64(bytes) {
    var binary = '';
    var CHUNK = 0x8000;
    for (var i = 0; i < bytes.length; i += CHUNK) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    var binary;
    try {
      binary = atob(b64);
    } catch (e) {
      throw new Error('密文不是合法的 Base64 编码');
    }
    var out = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  }

  function stripEncWrapper(text) {
    var value = text.trim();
    var match = /^ENC\(([\s\S]*)\)$/.exec(value);
    return match ? match[1].trim() : value;
  }

  function normalizeAlgorithm(algorithm) {
    var name = (algorithm || DEFAULT_ALGORITHM).trim();
    if (SUPPORTED_ALGORITHMS.indexOf(name) === -1) {
      throw new Error('不支持的算法: ' + name);
    }
    return name;
  }

  async function deriveAesKey(password, salt) {
    var material = await global.crypto.subtle.importKey(
      'raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']
    );
    var bits = await global.crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: 1000 },
      material,
      128
    );
    return global.crypto.subtle.importKey(
      'raw', bits, { name: 'AES-CBC' }, false, ['encrypt', 'decrypt']
    );
  }

  async function encrypt(plainText, password, algorithm) {
    assertCrypto();
    normalizeAlgorithm(algorithm);
    if (!password) throw new Error('加密口令不能为空');

    var salt = randomBytes(16);
    var iv = randomBytes(16);
    var key = await deriveAesKey(password, salt);
    var cipherBuffer = await global.crypto.subtle.encrypt(
      { name: 'AES-CBC', iv: iv }, key, encoder.encode(plainText)
    );
    return bytesToBase64(concatBytes(salt, iv, new Uint8Array(cipherBuffer)));
  }

  async function decrypt(cipherText, password, algorithm) {
    assertCrypto();
    normalizeAlgorithm(algorithm);
    if (!password) throw new Error('解密口令不能为空');

    var raw = base64ToBytes(stripEncWrapper(cipherText));
    if (raw.length < 48 || (raw.length - 32) % 16 !== 0) {
      throw new Error('密文长度不符合 Jasypt AES 密文格式（salt16 + iv16 + 密文块）');
    }
    var salt = raw.subarray(0, 16);
    var iv = raw.subarray(16, 32);
    var body = raw.subarray(32);
    var key = await deriveAesKey(password, salt);
    var plainBuffer = await global.crypto.subtle.decrypt(
      { name: 'AES-CBC', iv: iv }, key, body
    );
    return decoder.decode(plainBuffer);
  }

  global.JasyptCrypto = {
    DEFAULT_ALGORITHM: DEFAULT_ALGORITHM,
    SUPPORTED_ALGORITHMS: SUPPORTED_ALGORITHMS,
    encrypt: encrypt,
    decrypt: decrypt,
    bytesToBase64: bytesToBase64,
    base64ToBytes: base64ToBytes,
    stripEncWrapper: stripEncWrapper
  };
})(typeof window !== 'undefined' ? window : globalThis);
