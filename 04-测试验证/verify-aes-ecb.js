'use strict';

const path = require('path');
const crypto = require('crypto');

const aesPath = path.join(
  __dirname, '..', '01-交付文档', 'site', 'assets', 'js', 'aes-ecb.js'
);
require(aesPath);
const A = globalThis.AesEcb;

const key = new TextEncoder().encode('xuanwuAES@123456');
const cases = [
  '',
  'x',
  'abc123',
  'P@ssw0rd!#$%',
  '测试密码abc123',
  'a'.repeat(31),
  'b'.repeat(32),
  'c'.repeat(33),
  '混合中文ABC123!@#'
];

let pass = 0;
for (const s of cases) {
  const data = new TextEncoder().encode(s);
  const mine = A.bytesToBase64(A.encryptBytes(data, key));
  const cipher = crypto.createCipheriv('aes-128-ecb', key, null);
  const ref = Buffer.concat([cipher.update(Buffer.from(data)), cipher.final()]).toString('base64');
  const encOk = mine === ref;
  let decOk = false;
  let back = '';
  try {
    back = new TextDecoder().decode(A.decryptBytes(A.base64ToBytes(mine), key));
    decOk = back === s;
  } catch (e) {
    decOk = false;
  }
  console.log((encOk && decOk ? 'OK' : 'FAIL'), JSON.stringify(s.slice(0, 20)),
    encOk ? 'enc-match' : 'ENC-DIFF', decOk ? 'dec-match' : 'DEC-DIFF');
  if (encOk && decOk) pass++;
}

const javaVectors = [
  ['abc123', 'NvLBo6l9lByxEy6pKtyE2Q=='],
  ['P@ssw0rd!#$%', 'oQ3vMys1G1ZwzmCmULxXDQ=='],
  ['测试密码abc123', 'M4Sitw1CnSRL3pvzSMk5G/pi7Ifx5YK4KsOtJ0Uz7j8=']
];
for (const [plain, cipherText] of javaVectors) {
  const mine = A.bytesToBase64(A.encryptBytes(new TextEncoder().encode(plain), key));
  console.log(mine === cipherText ? 'OK' : 'FAIL', 'java-vector', JSON.stringify(plain));
  if (mine === cipherText) pass++;
}

console.log('\npassed', pass, '/', cases.length + javaVectors.length);
if (pass !== cases.length + javaVectors.length) process.exit(1);
