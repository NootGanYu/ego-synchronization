# 在 Windows 上使用 ego lite 同步书签

Windows 只需安装扩展。已有 WebDAV 服务时，请准备好目录地址、用户名和密码。若要搭建自己的服务，请参考[自建 WebDAV 指南](webdav.md)。

## 下载扩展

1. [下载 `floccus-ego-sync.zip`](https://github.com/NootGanYu/ego-synchronization/releases/latest/download/floccus-ego-sync.zip)。
2. 将压缩包解压到固定目录，例如 `C:\Apps\floccus-ego-sync`。如果没有该目录的写入权限，可以使用自己的用户目录。
3. 确认 `manifest.json` 直接位于目标文件夹中。尽量避开按需下载的云盘目录，确保扩展文件始终可用。

也可以在下载目录打开 PowerShell，运行以下命令完成首次解压。

```powershell
Expand-Archive -Path .\floccus-ego-sync.zip -DestinationPath C:\Apps\floccus-ego-sync
Test-Path C:\Apps\floccus-ego-sync\manifest.json
```

## 加载及升级

在 ego lite 或 Chrome 打开 `chrome://extensions`，Edge 打开 `edge://extensions`。开启「开发者模式」，选择「加载已解压的扩展程序」，然后选中包含 `manifest.json` 的目录。确认「Floccus 书签同步」已启用，再把它固定到工具栏。

**升级时保留原安装目录。** 例如旧版已从 `C:\Apps\unpacked` 加载，就继续使用该目录。先备份书签和配置，在同步结束后用新版文件覆盖原文件，再到扩展管理页点「重新加载」。移动或重命名未打包的扩展目录可能改变扩展 ID，导致浏览器无法读取原配置。

## 配置 WebDAV

先在书签管理器中将本机书签导出为 HTML。打开扩展，点「添加配置」，按[配置示例](../README.md#配置-webdav)完成五步设置。让两台设备共用同一个 WebDAV 地址和 `bookmarks.xbel`，但要在每台设备上分别选择本地「书签栏」。

建议首次使用「双向合并」。点「立即同步」后检查状态和两端书签。避免让商店版和本扩展同时操作同一份文件。

## 验证连接

在 PowerShell 中把地址和用户名替换成自己的信息，运行命令后按提示输入密码。

```powershell
curl.exe -sS -o NUL -w "%{http_code}`n" --user floccus -X PROPFIND https://dav.example.com/floccus/ -H "Depth: 0"
```

预期输出 `207`。如果是内部证书，请确认 Windows 信任签发证书的机构，且证书域名与访问地址一致。

| 现象 | 处理 |
| --- | --- |
| 找不到扩展或配置 | 检查原始安装路径、浏览器用户配置、扩展启用状态和 ego lite 的设置保护 |
| 更新后界面没变化 | 确认覆盖的是当前加载的文件夹，然后点「重新加载」 |
| 同步后书签重复，或报 E018、E034、E038 | 参考[常见问题](../README.md#常见问题) |

## 其他安装方式

### 在 Windows 本地构建

准备好 Node.js 24 和 npm，在仓库根目录打开 PowerShell。只需构建浏览器扩展时，执行以下命令。

```powershell
npm ci
npx gulp build
New-Item -ItemType Directory -Force builds\unpacked | Out-Null
Copy-Item -Recurse -Force dist,icons,_locales,lib builds\unpacked
Copy-Item -Force manifest.chrome.json builds\unpacked\manifest.json
```

加载 `builds\unpacked`。若本机原来是从其他目录安装的，请按上面的升级步骤更新原目录。

### 从 macOS 拷贝已有构建

在 macOS 的仓库根目录打包现成的 `builds/unpacked`。

```bash
cd builds
zip -r -X floccus-unpacked.zip unpacked
```

把 `floccus-unpacked.zip` 传到 Windows（局域网共享、U 盘或网盘均可），解压到**固定路径**。

```powershell
New-Item -ItemType Directory -Force C:\Apps | Out-Null
Expand-Archive -Force .\floccus-unpacked.zip -DestinationPath C:\Apps
```

确认 `C:\Apps\unpacked\manifest.json` 存在，后续加载的目录就是 `C:\Apps\unpacked`。
