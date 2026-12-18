# dong的工具箱（tools.huadong7.com）

面向开发与运维场景的静态工具站，所有工具均在浏览器本地运行，不上传数据。

## 目录结构

```
tools.huadong7.com/
├── 00-项目概览/          本说明
├── 01-交付文档/
│   ├── site/             站点源码（部署时同步此目录）
│   │   ├── index.html    首页，由工具注册表驱动
│   │   ├── assets/       共享样式与脚本
│   │   └── tools/        各工具页面，每个工具一个子目录
│   └── deploy/           Nginx 配置模板
├── 02-故障与事件/        故障记录
├── 03-资产库/算法参考/   原 Java 工具源码包备份
├── 04-测试验证/          Java/JS 双向兼容性测试
├── 05-工作记录/会话记录/ 跨 PC 接续的会话进展
└── 99-归档/              历史版本
```

## 已上线工具

### Jasypt 加解密

- 路径：`/tools/jasypt/`
- 算法：`PBEWithHmacSHA256AndAES_128`
- 参数：PBKDF2-HMAC-SHA256，1000 次迭代，AES-128-CBC，salt 16 字节，IV 16 字节，Base64 输出
- 兼容：org.jasypt:jasypt 1.9.3 `StandardPBEStringEncryptor`，与 `jasypt-tool-1.0.jar` 双向互认
- 口令输入框已预填 `R2oaSp7soSIgJQAJfg`，标签后灰字提示"与应用中 jasypt.encryptor.password 一致"

### MD5 / 哈希生成

- 路径：`/tools/hash/`
- 支持 MD5、SHA-1、SHA-256、SHA-512，MD5 为本地 JS 实现，SHA 系列使用 WebCrypto
- 已用 Node crypto 对空串、ASCII、中文、长文本校验摘要一致

### Base64 编解码

- 路径：`/tools/base64/`
- 文本与 Base64 互转，按 UTF-8 处理中文，支持 URL-safe 变体

### 时间戳转换

- 路径：`/tools/timestamp/`
- 秒/毫秒时间戳与本地日期互转，显示当前时间与所在时区

### UMP 配置账密加解密

- 路径：`/tools/ump/`
- 来源：`UMP应用配置账密加解密工具` 目录下的 `dbEncrypt.jar`（加密）与 `ump-decrypt.jar`（解密）
- 算法：`AES/ECB/PKCS5Padding`，固定密钥 `xuanwuAES@123456`（16 字节），明文 UTF-8，密文 Base64
- ECB 无随机因子，同一明文与密钥得到完全一致的密文；支持批量输入输出
- 因浏览器 WebCrypto 不支持 ECB，采用本地 JS 实现 `assets/js/aes-ecb.js`，已用 Node crypto 与 Java 向量双向校验通过（含中文）
- 说明：原工具解密端用 GBK 还原，中文会乱码；本页按 UTF-8 对称还原，中文正常，ASCII 与原工具完全一致
- 密钥框可修改以适配同类 AES-128-ECB 工具，需为 16 字节

## 站点扩展方式

首页工具列表由 `01-交付文档/site/assets/js/tools-registry.js` 单一数据源驱动。新增工具步骤：

1. 在 `site/tools/<工具id>/index.html` 新建页面，引用共享 CSS/JS。
2. 在 `tools-registry.js` 的 `TOOLS` 数组追加一项，`href` 指向 `tools/<工具id>/`。
3. 首页自动出现该工具卡片，无需修改 `index.html` 或 `site.js`。
4. 如需新增分类，同时在 `index.html` 的分栏 chip 中添加对应 `data-category`。
5. 规划中的工具可将 `status` 设为 `soon`，卡片显示为不可点击的"规划中"。

当前五个工具均已上线，状态均为 `ready`。

## 部署说明

操作账号：服务器 SSH 用户 `ubuntu`，通过 `sudo` 写入系统目录（已配置免密）。

```bash
SITE=./01-交付文档/site
ssh -i ~/.ssh/id_ed25519 ubuntu@1.15.111.51 'mkdir -p /tmp/tools-site-stage'
scp -i ~/.ssh/id_ed25519 -r "$SITE/." ubuntu@1.15.111.51:/tmp/tools-site-stage/
scp -i ~/.ssh/id_ed25519 01-交付文档/deploy/tools.huadong7.conf ubuntu@1.15.111.51:/tmp/
ssh -i ~/.ssh/id_ed25519 ubuntu@1.15.111.51 \
  'sudo rsync -a --delete /tmp/tools-site-stage/ /var/www/tools.huadong7.com/ && \
   sudo chown -R www-data:www-data /var/www/tools.huadong7.com && \
   sudo install -m 644 /tmp/tools.huadong7.conf /etc/nginx/conf.d/tools.huadong7.conf && \
   sudo nginx -t && sudo systemctl reload nginx'
```

站点根目录：`/var/www/tools.huadong7.com`
配置文件：`/etc/nginx/conf.d/tools.huadong7.conf`

DNS 与证书：复用已有 `*.huadong7.com` 泛解析与泛域名证书，无需新增记录或证书。
原有 `nas` / `king` / `frps` 等服务不受影响，因本配置使用精确 `server_name` 匹配。

## 验收命令

```bash
curl -I https://tools.huadong7.com/
curl -I https://tools.huadong7.com/tools/jasypt/
curl -I https://nas.huadong7.com/     # 期望 200，确认穿透未受影响
```

## 兼容性测试

```bash
cd 04-测试验证
node verify-compat.js
```

该脚本编译 `JasyptVerify.java`，对 ASCII、符号、中文、长文本执行 JS 与 Java 双向加解密比对，共 10 项。

## Git 维护

```bash
cd C:/Users/huado/OneDrive/2.software/dev/tools.huadong7.com
git status
git add . && git commit -m "描述"
```

`.gitignore` 已排除编译产物与测试临时文件。
