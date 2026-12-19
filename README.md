# 书签同步 · ego-synchronization

在 ego lite、Google Chrome 和 Microsoft Edge 之间同步书签或标签页。这个版本基于 [Floccus 5.14.0](https://github.com/floccusaddon/floccus)，提供简体中文界面。点开工具栏图标，就能查看上次同步时间、添加配置和修改设置。

**[下载最新版扩展 ZIP](https://github.com/NootGanYu/ego-synchronization/releases/latest/download/floccus-ego-sync.zip)**　·　[版本说明与校验文件](https://github.com/NootGanYu/ego-synchronization/releases/latest)　·　[Windows 安装指南](doc/windows-client.md)

<p align="center">
  <img src="doc/screenshots/overview.png" width="420" alt="书签同步首页，显示书签栏的同步状态、上次同步时间和双向合并方式">
</p>

## 首次安装

1. 下载上方的 **`floccus-ego-sync.zip`**，解压到一个准备长期保留的文件夹。安装包已经编译好，GitHub 自动生成的 `Source code` 压缩包仅供开发使用。
2. 在 ego lite 或 Chrome 中打开 `chrome://extensions`。Edge 用户打开 `edge://extensions`。
3. 开启「开发者模式」，点击「加载已解压的扩展程序」，选中**直接包含 `manifest.json` 的文件夹**。
4. 把「Floccus 书签同步」固定到工具栏，点击图标，选择「添加配置」。

> **升级已有版本**　先备份书签，并从「导入与导出」保存配置。等同步完成，把新 ZIP 解压后的文件覆盖到原安装目录，再到扩展管理页点「重新加载」。保留原目录和扩展，避免卸载重装或让两个扩展同时写入同一份书签文件。配置导出文件可能包含登录信息，请妥善保管。

## 在扩展里管理同步

| 添加配置 | 同步设置 |
| :---: | :---: |
| <img src="doc/screenshots/add-profile.png" width="370" alt="添加配置的第一步，选中 WebDAV 共享"> | <img src="doc/screenshots/settings.png" width="370" alt="同步设置的五个标签页，当前显示定时同步、仅提醒和同步策略"> |

「添加配置」依次引导你选择服务、命名、连接、指定同步内容和设置同步方式。使用需要登录授权的服务时，浏览器会打开服务商的授权页。

已有配置可点「设置」，在**连接、内容、同步、高级、管理**之间切换。跨标签修改后点击「保存更改」。如果希望先确认变化再同步，可在「同步」中开启「仅提醒，不自动同步」。

## 配置 WebDAV

准备一个可以读写的 WebDAV 目录。已有服务可以直接使用，也可以按[自建 WebDAV 指南](doc/webdav.md)部署 Docker、rclone 和 nginx。首次同步前，请分别导出各设备的书签作为备份。

| 步骤 | 示例 |
| --- | --- |
| 1. 服务 | 选择「WebDAV 共享」 |
| 2. 名称 | 填写方便识别的名称，例如「个人 WebDAV」 |
| 3. 连接 | 填写目录地址 `https://dav.example.com/floccus/` 及自己的用户名和密码 |
| 4. 内容 | 书签文件填 `bookmarks.xbel`，格式选 XBEL，本地选择「书签栏」 |
| 5. 同步 | 首次使用建议选「双向合并」，按需开启启动时同步或每 15 分钟同步，点击「添加配置」 |

回到首页，点击「立即同步」。看到「同步正常」后，在第二台设备上使用相同的 WebDAV 地址、账号和文件路径，重新选择这台设备的本地书签文件夹。若使用文件加密，两端需要填写相同的加密密码。

**同步会传播删除操作。** 请保留独立的历史备份。若浏览器自带的同步也在管理同一批书签，建议只保留一套同步方式。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 加载时找不到清单文件 | 检查所选目录的第一层是否包含 `manifest.json`，以及下载的是否为 `floccus-ego-sync.zip` |
| 升级后看不到原配置 | 确认浏览器用户配置和扩展安装路径与升级前一致。先保留原文件夹，再检查扩展是否被禁用 |
| 导入配置后报 E038 | 在「设置 → 内容」里重新选择本地书签文件夹。手工构造的导入文件中，`localRoot` 应是字符串 ID，例如 `"1"` |
| 同步报 E018，服务端有 `MOVE 403` | 检查登录信息及 [nginx 的路径转发](doc/webdav.md#为什么-proxy_pass-不能带尾斜杠) |
| 同步报 E034 | 检查 XBEL 文件是否损坏，特别是手工编辑后是否丢失 `DOCTYPE`。优先从备份恢复 |
| 出现重复书签 | 检查商店版、本扩展和浏览器自带同步是否同时启用 |

## 从源码构建

使用 Node.js 24 和 npm，在仓库根目录执行以下命令。此流程只构建扩展所需资源，无需准备移动端开发环境。

```bash
npm ci
npx gulp build
mkdir -p builds/unpacked
cp -R dist icons _locales lib builds/unpacked/
cp manifest.chrome.json builds/unpacked/manifest.json
```

加载 `builds/unpacked`。修改代码后，重新构建并复制文件，再到扩展管理页重新加载。Windows 用户可以参考 [PowerShell 构建步骤](doc/windows-client.md#在-windows-本地构建)。

## 项目与许可

这是面向 Chromium 浏览器的独立定制版，沿用 Floccus 的同步引擎，主要改动集中在中文界面、配置向导和分栏设置。上游更新需单独合入。感谢 [Floccus](https://github.com/floccusaddon/floccus) 的作者和贡献者。项目采用 [MPL-2.0](LICENSE.txt) 许可证。

[文档索引](doc/README.md) · [反馈问题](https://github.com/NootGanYu/ego-synchronization/issues) · 如果这款扩展对你有帮助，欢迎在 [GitHub](https://github.com/NootGanYu/ego-synchronization) 点个 Star。
