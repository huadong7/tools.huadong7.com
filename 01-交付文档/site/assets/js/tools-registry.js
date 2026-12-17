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
      description: '生成 MD5、SHA-1、SHA-256 摘要。规划中。',
      href: '',
      tags: ['MD5', 'SHA'],
      status: 'soon'
    },
    {
      id: 'base64',
      name: 'Base64 编解码',
      category: '加密与编码',
      description: '文本与 Base64 互转，支持 URL-safe 变体。规划中。',
      href: '',
      tags: ['Base64'],
      status: 'soon'
    },
    {
      id: 'timestamp',
      name: '时间戳转换',
      category: '开发与运维',
      description: 'Unix 时间戳与日期互转，支持毫秒/秒。规划中。',
      href: '',
      tags: ['时间'],
      status: 'soon'
    }
  ];

  global.TOOLS_REGISTRY = TOOLS;
})(typeof window !== 'undefined' ? window : globalThis);
