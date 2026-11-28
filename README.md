# ego-synchronization

> 基于 [Floccus](https://github.com/floccusaddon/floccus) 5.14.0 的个人定制分支：
> 重做浅色 UI，并配合自托管 WebDAV 为 **ego lite** 等 Chromium 浏览器提供跨设备书签同步。

- 上游项目：[floccusaddon/floccus](https://github.com/floccusaddon/floccus)
- 上游许可证：MPL-2.0（本仓库沿用）
- 本仓库为**私有定制分支**，不随上游更新自动合并

---

## 1. 为什么有这个仓库

ego lite 不支持账号级书签同步（官方 issue #500 / #509），Chromium 自带同步也被关闭。
因此采用下面的方案：

```
浏览器扩展 Floccus  ⇄  HTTPS  ⇄  nginx  ⇄  rclone WebDAV (Docker)  ⇄  bookmarks.xbel
```

Floccus 是 Manifest V3 扩展，可在 ego lite / Chrome / Edge 等 Chromium 浏览器中安装；
书签以 XBEL 文件形式保存在自己服务器的 WebDAV 目录中，不经过第三方服务。

## 2. 本分支做了什么

仅改动 UI，不改同步逻辑：

| 文件 | 改动 |
| --- | --- |
| `src/ui/plugins/vuetify.js` | 强制浅色主题，自定义配色 |
| `src/ui/App.vue` | 移除顶部捐赠条与页脚捐赠入口；注入全局浅色样式；标签页打开时限制为 560px 居中列 |
| `src/ui/views/Overview.vue` | 配置列表与操作区重新排版 |
| `src/ui/components/AccountCard.vue` | 卡片改为轻盈留白风（大圆角、浅阴影、状态色点胶囊） |
| `html/options.html` | 页面/滚动条改为浅色 |

功能行为与上游 5.14.0 一致。

## 3. 构建与加载（开发）

要求：Node.js 24+，npm。

```bash
npm ci

# 只构建扩展本体（推荐；跳过 Capacitor 原生步骤，无需 CocoaPods）
npx gulp build

# 组装可加载目录
mkdir -p ../floccus-unpacked
cp -R dist icons _locales lib ../floccus-unpacked/
cp manifest.chrome.json ../floccus-unpacked/manifest.json
```

加载方式：

1. 打开 `chrome://extensions`，开启「开发者模式」
2. 点击「加载未打包的扩展程序」，选择 `floccus-unpacked`
3. 修改代码后重新执行构建，再在扩展页点「重新加载」

> **不要同时启用商店版和未打包版**：两者会各自启动同步，抢同一个 WebDAV 文件。
> 未打包版的扩展 ID 由路径决定，与商店版不同，存储是隔离的。

## 4. 服务端：自托管 WebDAV

以下示例使用 Docker + rclone + nginx，所有域名、账号、密码均为占位符。

### 4.1 目录与凭据

```bash
mkdir -p /opt/stacks/floccus-webdav/data/floccus
cd /opt/stacks/floccus-webdav
printf 'DAV_USER=floccus\nDAV_PASS=请替换为强随机密码\n' > .env
chmod 600 .env
```

### 4.2 docker-compose.yml

```yaml
services:
  floccus-webdav:
    image: rclone/rclone:latest
    container_name: floccus-webdav
    restart: unless-stopped
    mem_limit: 128m
    memswap_limit: 128m
    ports:
      - "127.0.0.1:18085:8080"   # 只绑定本机，由 nginx 对外
    volumes:
      - ./data:/data
    environment:
      - DAV_USER=${DAV_USER}
      - DAV_PASS=${DAV_PASS}
    command: >
      serve webdav /data
      --addr=:8080
      --user=${DAV_USER}
      --pass=${DAV_PASS}
      --dir-cache-time=10s
```

```bash
docker compose up -d
```

### 4.3 nginx 反向代理

在 HTTPS 站点内新增：

```nginx
location /floccus/ {
    client_max_body_size 20m;
    proxy_pass http://127.0.0.1:18085;   # 注意：结尾不要加斜杠
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_request_buffering off;
    proxy_buffering off;
    proxy_read_timeout 60s;
}
```

```bash
nginx -t && nginx -s reload
```

对外地址形如：`https://你的域名/floccus/`（Basic Auth）。

#### 为什么 `proxy_pass` 不能带尾斜杠

`proxy_pass http://127.0.0.1:18085/;` 会剥掉 `/floccus/` 前缀：
WebDAV 的 `MOVE` 请求中 `Destination` 仍指向 `/floccus/...`，但后端收到的是 `/...`，
于是返回 **403**，Floccus 侧则显示 **E018「Couldn't authenticate」**。
改成**不带尾斜杠**后，完整 URI 被保留，`MOVE` 返回 201，同步恢复正常。

### 4.4 健康检查

```bash
# 期望 207 Multi-Status
curl -sk -o /dev/null -w '%{http_code}\n' \
  -u "floccus:你的密码" \
  -X PROPFIND https://你的域名/floccus/ -H 'Depth: 0'

docker ps --filter name=floccus-webdav
docker logs floccus-webdav --tail 20
grep -c '<bookmark ' /opt/stacks/floccus-webdav/data/floccus/bookmarks.xbel
```

## 5. 客户端：Floccus 配置

1. 在浏览器扩展商店安装 Floccus（≥ 5.14，Manifest V3），或在开发者模式加载本仓库构建产物
2. 打开弹窗 →「添加配置」
3. 选择 **WebDAV 共享**
4. 填写：
   - 服务器地址：`https://你的域名/floccus/`
   - 用户名 / 密码：与服务端 `.env` 一致
   - 书签文件：`bookmarks.xbel`，类型 `XBEL`
   - 本地文件夹：`书签栏`
   - 同步策略：合并（推荐）
   - 同步间隔：15 分钟；建议开启「启动时同步」
5. 首次同步前先备份浏览器书签

**第二台设备**：安装 Floccus → 同样的地址与凭据 → 本地目标「书签栏」即可。

## 6. 备份与安全

- Floccus 官方明确：**同步不是备份**。建议每日 cron 复制 `bookmarks.xbel` 并保留 N 天。
- 凭据只放在服务端 `.env`（权限 600），不要提交进仓库。
- WebDAV 仅监听 `127.0.0.1`，对外只走 HTTPS + Basic Auth。
- 如需更强保护：改用 `--htpasswd` 文件、定期轮换密码，或在 Floccus 中启用端到端加密（密码短语丢失不可恢复，请先确认）。
- 不建议同时开启浏览器自带的账号同步，否则书签可能重复。

## 7. 常见问题

| 现象 | 原因 / 处理 |
| --- | --- |
| Floccus 报 E018，服务端日志见 `MOVE 403` | nginx `proxy_pass` 带了尾斜杠，去掉即可 |
| Floccus 报 E034「Remote bookmarks file is unreadable」 | 用脚本改写 XBEL 时丢了 DOCTYPE。请保留原文件格式做字符串插入，或直接由 Floccus 写入 |
| 同步成功但书签重复 | 检查是否同时启用了两个 Floccus 实例，或浏览器自带同步 |
| 扩展被重置 | 某些浏览器（如 ego lite 的「设置保护」）可能重置手动安装的扩展，重新加载并确认配置仍在 |

## 8. 许可证

本项目沿用上游 **MPL-2.0**，见 `LICENSE.txt`。上游版权归 Floccus 作者所有；
本分支仅包含个人 UI 定制。
