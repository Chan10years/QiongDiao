$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$startupDirectory = [Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startupDirectory 'QiongDiao Local Preview.lnk'
$hiddenHostPath = Join-Path $env:SystemRoot 'System32\wscript.exe'
$hiddenLauncherPath = Join-Path $PSScriptRoot 'start-local-preview.vbs'
$shellApp = New-Object -ComObject WScript.Shell
$shortcut = $shellApp.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $hiddenHostPath
$shortcut.Arguments = "//B //NoLogo `"$hiddenLauncherPath`""
$shortcut.WorkingDirectory = $projectRoot
$shortcut.WindowStyle = 7
$shortcut.Description = 'Start the QiongDiao local preview at http://127.0.0.1:3001 after Windows login.'
$shortcut.Save()
Write-Output "Installed login startup: $shortcutPath"

# A logon task survives Startup-folder cleanup and retries if the project drive
# becomes available a little later than the Windows desktop.
$taskName = 'QiongDiao Local Preview'
$taskUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$taskAction = New-ScheduledTaskAction -Execute $hiddenHostPath -Argument $shortcut.Arguments -WorkingDirectory $projectRoot
$taskTrigger = New-ScheduledTaskTrigger -AtLogOn -User $taskUser
$taskTrigger.Delay = 'PT15S'
$taskPrincipal = New-ScheduledTaskPrincipal -UserId $taskUser -LogonType Interactive -RunLevel Limited
$taskSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $taskName -Action $taskAction -Trigger $taskTrigger -Principal $taskPrincipal -Settings $taskSettings -Description 'Run the QiongDiao local preview in the background after Windows login.' -Force | Out-Null
Write-Output "Installed logon task: $taskName"
Write-Output 'Preview URL: http://127.0.0.1:3001/farm/coffee'
