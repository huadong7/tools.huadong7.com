/*
 * Compact MD5 implementation for browser use. WebCrypto does not provide MD5.
 * Input: Uint8Array. Output: lowercase hex string.
 */
(function (global) {
  'use strict';

  function toHex(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i++) {
      out += ('0' + bytes[i].toString(16)).slice(-2);
    }
    return out;
  }

  function md5(input) {
    var msg = input instanceof Uint8Array ? input : new Uint8Array(input);
    var originalLen = msg.length;
    var bitLen = originalLen * 8;
    var paddedLen = (((originalLen + 8) >> 6) + 1) * 64;
    var data = new Uint8Array(paddedLen);
    data.set(msg);
    data[originalLen] = 0x80;
    var view = new DataView(data.buffer);
    view.setUint32(paddedLen - 8, bitLen >>> 0, true);
    view.setUint32(paddedLen - 4, Math.floor(bitLen / 4294967296), true);

    var K = new Uint32Array(64);
    for (var i = 0; i < 64; i++) {
      K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296);
    }
    var S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];

    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;

    for (var chunk = 0; chunk < paddedLen; chunk += 64) {
      var M = new Uint32Array(16);
      for (var j = 0; j < 16; j++) {
        M[j] = view.getUint32(chunk + j * 4, true);
      }
      var A = a0, B = b0, C = c0, D = d0;
      for (var k = 0; k < 64; k++) {
        var f, g;
        if (k < 16) {
          f = (B & C) | (~B & D);
          g = k;
        } else if (k < 32) {
          f = (D & B) | (~D & C);
          g = (5 * k + 1) % 16;
        } else if (k < 48) {
          f = B ^ C ^ D;
          g = (3 * k + 5) % 16;
        } else {
          f = C ^ (B | ~D);
          g = (7 * k) % 16;
        }
        f = (f + A + K[k] + M[g]) >>> 0;
        A = D;
        D = C;
        C = B;
        var shift = S[(k >> 4) * 4 + (k % 4)];
        var rotated = ((f << shift) | (f >>> (32 - shift))) >>> 0;
        B = (B + rotated) >>> 0;
      }
      a0 = (a0 + A) >>> 0;
      b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0;
      d0 = (d0 + D) >>> 0;
    }

    var digest = new Uint8Array(16);
    var outView = new DataView(digest.buffer);
    outView.setUint32(0, a0, true);
    outView.setUint32(4, b0, true);
    outView.setUint32(8, c0, true);
    outView.setUint32(12, d0, true);
    return toHex(digest);
  }

  global.MD5 = { digest: md5, toHex: toHex };
})(typeof window !== 'undefined' ? window : globalThis);
