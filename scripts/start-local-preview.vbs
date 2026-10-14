Option Explicit
Dim taskShell, taskFiles, taskDirectory, taskPowerShell, taskScript, taskCommand, taskExit
Set taskShell = CreateObject("WScript.Shell")
Set taskFiles = CreateObject("Scripting.FileSystemObject")
taskDirectory = taskFiles.GetParentFolderName(WScript.ScriptFullName)
taskPowerShell = taskShell.ExpandEnvironmentStrings("%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe")
taskScript = taskFiles.BuildPath(taskDirectory, "start-local-preview.ps1")
taskShell.CurrentDirectory = taskFiles.GetParentFolderName(taskDirectory)
taskCommand = """" & taskPowerShell & """ -NoProfile -ExecutionPolicy Bypass -File """ & taskScript & """"
' GUI host creates an independent hidden console and waits for the supervisor.
taskExit = taskShell.Run(taskCommand, 0, True)
WScript.Quit taskExit
