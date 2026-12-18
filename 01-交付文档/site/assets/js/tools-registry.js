/*
 * Tool registry - single source of truth for the toolbox homepage.
 * To add a new tool: append one object below and create its page under tools/<id>/index.html.
 * No change to index.html or site.js is required.
 */
(function (global) {
  'use strict';

  var TOOLS = [
    {
      id: 'jasypt',
      name: 'Jasypt 加解密',
      category: '加密与编码',
      description: '兼容 Jasypt PBEWithHmacSHA256AndAES_128 的加密与解密，可直接处理 ENC(...) 密文。',
      href: 'tools/jasypt/',
      tags: ['Jasypt', 'AES', '口令'],
      status: 'ready'
    },
    {
      id: 'md5',
      name: 'MD5 / 哈希生成',
      category: '加密与编码',
      description: '生成 MD5、SHA-1、SHA-256、SHA-512 摘要，纯本地计算。',
      href: 'tools/hash/',
      tags: ['MD5', 'SHA'],
      status: 'ready'
    },
    {
      id: 'base64',
      name: 'Base64 编解码',
      category: '加密与编码',
      description: '文本与 Base64 互转，支持 URL-safe 变体与中文 UTF-8。',
      href: 'tools/base64/',
      tags: ['Base64'],
      status: 'ready'
    },
    {
      id: 'timestamp',
      name: '时间戳转换',
      category: '开发与运维',
      description: 'Unix 时间戳与日期互转，支持秒/毫秒与当前时间。',
      href: 'tools/timestamp/',
      tags: ['时间'],
      status: 'ready'
    },
    {
      id: 'ump',
      name: 'UMP 账密加解密',
      category: '加密与编码',
      description: '兼容 UMP6.0 数据库账密工具（AES-128-ECB，固定密钥），支持批量加解密。',
      href: 'tools/ump/',
      tags: ['UMP', 'AES', '账密'],
      status: 'ready'
    }
  ];

  global.TOOLS_REGISTRY = TOOLS;
})(typeof window !== 'undefined' ? window : globalThis);
