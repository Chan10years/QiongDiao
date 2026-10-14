# Windows 本地预览

地址：http://127.0.0.1:3001/farm/coffee

运行 `scripts/install-local-preview-startup.ps1` 后，会安装当前用户的登录计划任务 `QiongDiao Local Preview`，并在 Windows“启动”目录生成同名快捷方式。计划任务在登录后延迟 15 秒运行，允许使用电池时启动，启动失败会重试；快捷方式作为另一启动入口。脚本中的互斥锁确保两个入口不会重复启动服务。打开 Codex 内的上述地址即可查看。第一次加载可能需要等待 Next.js 编译页面。

启动入口先运行 `scripts/start-local-preview.vbs`，通过 Windows 自带的图形脚本宿主创建独立的隐藏控制台，并等待 `scripts/start-local-preview.ps1` 持续运行，避免启动器随控制台关闭而退出。使用项目所在目录作为工作目录。PowerShell 脚本使用互斥锁避免重复启动；服务退出后会尝试恢复。Node.js 优先使用本机的 `D:\Program Files\nodejs\node.exe`，该路径不存在时从 PATH 查找。

需要手动恢复时，双击项目根目录下的 `start-local-preview.cmd`。重复启动不会创建第二个服务。

日志位于 `data/local-preview/launcher.log`、`server.log` 和 `server-error.log`。任务计划程序中的 `QiongDiao Local Preview` 应保持启用；启动文件夹的快捷方式也应保留。修改项目位置或更换 Windows 用户后，需重新运行安装脚本。
