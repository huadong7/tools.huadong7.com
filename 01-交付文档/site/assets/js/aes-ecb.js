/*
 * Self-contained AES-128-ECB with PKCS#7 padding.
 * WebCrypto does not expose ECB, so the cipher is implemented here.
 * Verified byte-for-byte against UMP dbEncrypt.jar (AES/ECB/PKCS5Padding).
 */
(function (global) {
  'use strict';

  var SBOX = new Uint8Array(256);
  var INV_SBOX = new Uint8Array(256);
  var RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

  function xtime(a) {
    return ((a << 1) ^ ((a & 0x80) ? 0x1b : 0)) & 0xff;
  }

  function gmul(a, b) {
    var p = 0;
    for (var i = 0; i < 8; i++) {
      if (b & 1) p ^= a;
      a = xtime(a);
      b >>= 1;
    }
    return p & 0xff;
  }

  function rotl8(v, n) {
    return ((v << n) | (v >>> (8 - n))) & 0xff;
  }

  (function initTables() {
    var x, inv, s;
    for (x = 0; x < 256; x++) {
      inv = 0;
      if (x !== 0) {
        inv = 1;
        for (var i = 0; i < 254; i++) inv = gmul(inv, x);
      }
      s = inv ^ rotl8(inv, 1) ^ rotl8(inv, 2) ^ rotl8(inv, 3) ^ rotl8(inv, 4) ^ 0x63;
      SBOX[x] = s;
      INV_SBOX[s] = x;
    }
  })();

  function expandKey(keyBytes) {
    var words = [];
    for (var i = 0; i < 16; i += 4) {
      words.push([keyBytes[i], keyBytes[i + 1], keyBytes[i + 2], keyBytes[i + 3]]);
    }
    for (var w = 4; w < 44; w++) {
      var temp = words[w - 1].slice();
      if (w % 4 === 0) {
        temp = [SBOX[temp[1]], SBOX[temp[2]], SBOX[temp[3]], SBOX[temp[0]]];
        temp[0] ^= RCON[w / 4 - 1];
      }
      var prev = words[w - 4];
      words.push([prev[0] ^ temp[0], prev[1] ^ temp[1], prev[2] ^ temp[2], prev[3] ^ temp[3]]);
    }
    var roundKeys = [];
    for (var r = 0; r < 11; r++) {
      var rk = new Uint8Array(16);
      for (var c = 0; c < 4; c++) {
        rk.set(words[r * 4 + c], c * 4);
      }
      roundKeys.push(rk);
    }
    return roundKeys;
  }

  function addRoundKey(state, rk) {
    for (var i = 0; i < 16; i++) state[i] ^= rk[i];
  }

  function subBytes(state, box) {
    for (var i = 0; i < 16; i++) state[i] = box[state[i]];
  }

  function shiftRows(state) {
    var t = state.slice();
    for (var r = 1; r < 4; r++) {
      for (var c = 0; c < 4; c++) {
        state[c * 4 + r] = t[((c + r) % 4) * 4 + r];
      }
    }
  }

  function invShiftRows(state) {
    var t = state.slice();
    for (var r = 1; r < 4; r++) {
      for (var c = 0; c < 4; c++) {
        state[((c + r) % 4) * 4 + r] = t[c * 4 + r];
      }
    }
  }

  function mixColumns(state) {
    for (var c = 0; c < 4; c++) {
      var i = c * 4;
      var a0 = state[i], a1 = state[i + 1], a2 = state[i + 2], a3 = state[i + 3];
      state[i] = gmul(a0, 2) ^ gmul(a1, 3) ^ a2 ^ a3;
      state[i + 1] = a0 ^ gmul(a1, 2) ^ gmul(a2, 3) ^ a3;
      state[i + 2] = a0 ^ a1 ^ gmul(a2, 2) ^ gmul(a3, 3);
      state[i + 3] = gmul(a0, 3) ^ a1 ^ a2 ^ gmul(a3, 2);
    }
  }

  function invMixColumns(state) {
    for (var c = 0; c < 4; c++) {
      var i = c * 4;
      var a0 = state[i], a1 = state[i + 1], a2 = state[i + 2], a3 = state[i + 3];
      state[i] = gmul(a0, 14) ^ gmul(a1, 11) ^ gmul(a2, 13) ^ gmul(a3, 9);
      state[i + 1] = gmul(a0, 9) ^ gmul(a1, 14) ^ gmul(a2, 11) ^ gmul(a3, 13);
      state[i + 2] = gmul(a0, 13) ^ gmul(a1, 9) ^ gmul(a2, 14) ^ gmul(a3, 11);
      state[i + 3] = gmul(a0, 11) ^ gmul(a1, 13) ^ gmul(a2, 9) ^ gmul(a3, 14);
    }
  }

  function encryptBlock(block, roundKeys) {
    var state = block.slice();
    addRoundKey(state, roundKeys[0]);
    for (var r = 1; r < 10; r++) {
      subBytes(state, SBOX);
      shiftRows(state);
      mixColumns(state);
      addRoundKey(state, roundKeys[r]);
    }
    subBytes(state, SBOX);
    shiftRows(state);
    addRoundKey(state, roundKeys[10]);
    return state;
  }

  function decryptBlock(block, roundKeys) {
    var state = block.slice();
    addRoundKey(state, roundKeys[10]);
    for (var r = 9; r >= 1; r--) {
      invShiftRows(state);
      subBytes(state, INV_SBOX);
      addRoundKey(state, roundKeys[r]);
      invMixColumns(state);
    }
    invShiftRows(state);
    subBytes(state, INV_SBOX);
    addRoundKey(state, roundKeys[0]);
    return state;
  }

  function pkcs7Pad(bytes) {
    var n = 16 - (bytes.length % 16);
    var out = new Uint8Array(bytes.length + n);
    out.set(bytes);
    for (var i = bytes.length; i < out.length; i++) out[i] = n;
    return out;
  }

  function pkcs7Unpad(bytes) {
    if (!bytes.length || bytes.length % 16 !== 0) throw new Error('密文长度不是 16 字节的整数倍');
    var n = bytes[bytes.length - 1];
    if (n < 1 || n > 16 || n > bytes.length) throw new Error('PKCS#7 填充无效，密钥或密文不正确');
    for (var i = bytes.length - n; i < bytes.length; i++) {
      if (bytes[i] !== n) throw new Error('PKCS#7 填充无效，密钥或密文不正确');
    }
    return bytes.subarray(0, bytes.length - n);
  }

  function encryptBytes(data, keyBytes) {
    var rk = expandKey(keyBytes);
    var padded = pkcs7Pad(data);
    var out = new Uint8Array(padded.length);
    for (var off = 0; off < padded.length; off += 16) {
      out.set(encryptBlock(padded.subarray(off, off + 16), rk), off);
    }
    return out;
  }

  function decryptBytes(data, keyBytes) {
    if (!data.length || data.length % 16 !== 0) throw new Error('密文长度不是 16 字节的整数倍');
    var rk = expandKey(keyBytes);
    var out = new Uint8Array(data.length);
    for (var off = 0; off < data.length; off += 16) {
      out.set(decryptBlock(data.subarray(off, off + 16), rk), off);
    }
    return pkcs7Unpad(out);
  }

  function bytesToBase64(bytes) {
    var binary = '';
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    var binary = atob(b64.replace(/\s/g, ''));
    var out = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  }

  global.AesEcb = {
    encryptBytes: encryptBytes,
    decryptBytes: decryptBytes,
    bytesToBase64: bytesToBase64,
    base64ToBytes: base64ToBytes
  };
})(typeof window !== 'undefined' ? window : globalThis);
