/*
 * Cross-compatibility check between the browser crypto module and the Java jasypt tool.
 * Run: node verify-compat.js [jarPath]
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const crypto = require('crypto');

if (!globalThis.crypto || !globalThis.crypto.subtle) {
  globalThis.crypto = crypto.webcrypto;
}

const cryptoModulePath = path.join(
  __dirname, '..', '01-交付文档', 'site', 'assets', 'js', 'jasypt-crypto.js'
);
require(cryptoModulePath);
const J = globalThis.JasyptCrypto;

const jarPath = process.argv[2] || path.join(
  'C:', 'Users', 'huado', 'OneDrive', '2.software', 'xuanwu',
  'ICC中间件RedisDB应用密码加解密工具', 'jasypt-tool-1.0.jar'
);
const classesDir = path.join(__dirname, 'classes');
const password = 'R2oaSp7soSIgJQAJfg';
const javaCipherFromTool = 'X8Gj5ViuPRf0gAcyxTmBq2Y+p3Qjj0jj/G3hGA+Wm4xlJ9Tig0ApvseA43W3WD8I';

const tmpDir = path.join(__dirname, 'tmp');
let serial = 0;

function runJava(mode, value) {
  fs.mkdirSync(tmpDir, { recursive: true });
  serial += 1;
  const inputFile = path.join(tmpDir, 'in-' + serial + '.txt');
  const outputFile = path.join(tmpDir, 'out-' + serial + '.txt');
  fs.writeFileSync(inputFile, value, 'utf8');
  execFileSync('java', [
    '-cp', [classesDir, jarPath].join(path.delimiter),
    'JasyptVerify', mode, password, inputFile, outputFile
  ], { stdio: 'inherit' });
  return fs.readFileSync(outputFile, 'utf8').trim();
}

function javaDecrypt(cipher) {
  return runJava('decrypt', cipher);
}

function javaEncrypt(plain) {
  return runJava('encrypt', plain);
}

async function main() {
  fs.mkdirSync(classesDir, { recursive: true });
  execFileSync('javac', [
    '-encoding', 'UTF-8',
    '-cp', jarPath,
    '-d', classesDir,
    path.join(__dirname, 'JasyptVerify.java')
  ], { stdio: 'inherit' });

  const cases = [
    'hello',
    'p@ssw0rd-with-symbols!#$%',
    '中文明文测试',
    'a'.repeat(64)
  ];

  let passed = 0;

  const fromJava = await J.decrypt('ENC(' + javaCipherFromTool + ')', password);
  if (fromJava !== 'hello') throw new Error('已知测试向量解密失败: ' + fromJava);
  console.log('[OK] Java 工具历史密文 -> JS 解密 = hello');
  passed++;

  for (const plain of cases) {
    const jsCipher = await J.encrypt(plain, password);
    const javaPlain = javaDecrypt(jsCipher);
    if (javaPlain !== plain) {
      throw new Error('JS 密文 -> Java 解密不一致: expected=' + plain + ' got=' + javaPlain);
    }
    console.log('[OK] JS 加密 -> Java 解密: ' + JSON.stringify(plain));
    passed++;

    const javaCipher = javaEncrypt(plain);
    const jsPlain = await J.decrypt(javaCipher, password);
    if (jsPlain !== plain) {
      throw new Error('Java 密文 -> JS 解密不一致: expected=' + plain + ' got=' + jsPlain);
    }
    console.log('[OK] Java 加密 -> JS 解密: ' + JSON.stringify(plain));
    passed++;
  }

  const batchInputs = ['alpha', 'beta', '中文'];
  const batch = [];
  for (const item of batchInputs) {
    batch.push('ENC(' + await J.encrypt(item, password) + ')');
  }
  const batchDecoded = [];
  for (const item of batch) {
    batchDecoded.push(await J.decrypt(item, password));
  }
  if (batchDecoded.join('|') !== batchInputs.join('|')) {
    throw new Error('批量 ENC(...) 解密失败');
  }
  console.log('[OK] 批量 ENC(...) 包裹识别');
  passed++;

  console.log('\n全部通过，共 ' + passed + ' 项');
}

main().catch(function (err) {
  console.error('[FAIL]', err && err.stack ? err.stack : err);
  process.exit(1);
});
