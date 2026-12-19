# 自建 WebDAV 书签同步服务

已有可用的 WebDAV 服务时，可以直接[配置客户端](../README.md#配置-webdav)。如果要自己托管，可用 Docker 运行 rclone，由 nginx 提供 HTTPS 入口。

```text
浏览器扩展 Floccus  ⇄  HTTPS  ⇄  nginx  ⇄  rclone WebDAV  ⇄  bookmarks.xbel
```

示例中的域名、用户名和密码均需替换。请将 `.env` 保存在服务器上，勿提交到代码仓库。

## 目录与凭据

```bash
mkdir -p /opt/stacks/floccus-webdav/data/floccus
cd /opt/stacks/floccus-webdav
umask 077
printf 'DAV_USER=floccus\nDAV_PASS=请替换为强随机密码\n' > .env
chmod 600 .env
```

## docker-compose.yml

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

## nginx 反向代理

将下面的 `location` 放入 HTTPS 站点的 `server` 块。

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

客户端通过 `https://dav.example.com/floccus/` 访问服务，使用 HTTP Basic 认证。

### 为什么 `proxy_pass` 不能带尾斜杠

`proxy_pass http://127.0.0.1:18085/;` 会剥掉 `/floccus/` 前缀。
WebDAV 的 `MOVE` 请求中 `Destination` 仍指向 `/floccus/...`，但后端收到的是 `/...`，
于是返回 **403**，Floccus 侧则显示 **E018「Couldn't authenticate」**。
改成**不带尾斜杠**后，完整 URI 被保留，`MOVE` 返回 201，同步恢复正常。

## 健康检查

替换域名和用户名后运行以下命令。curl 会提示输入密码，预期返回 `207`。

```bash
# 期望 207 Multi-Status
curl -sS -o /dev/null -w '%{http_code}\n' \
  --user floccus \
  -X PROPFIND https://dav.example.com/floccus/ -H 'Depth: 0'

docker ps --filter name=floccus-webdav
docker logs floccus-webdav --tail 20
grep -c '<bookmark ' /opt/stacks/floccus-webdav/data/floccus/bookmarks.xbel
```

首次同步成功后，定期备份服务器上的 `data/floccus/bookmarks.xbel`，并保留多个历史版本。WebDAV 端口只监听回环地址，对外仅开放 HTTPS。可以使用 `--htpasswd` 文件管理账号，按需轮换密码。若启用端到端加密，请单独保管加密密码。
