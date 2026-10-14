$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$logDirectory = Join-Path $projectRoot 'data\local-preview'
New-Item -ItemType Directory -Force -Path $logDirectory | Out-Null
$mutex = New-Object System.Threading.Mutex($false, 'Local\QiongDiaoPreview3001')
$ownsMutex = $false
try {
    try { $ownsMutex = $mutex.WaitOne(0) }
    catch [System.Threading.AbandonedMutexException] { $ownsMutex = $true }
    if (-not $ownsMutex) { exit 0 }
    $env:APP_BASE_URL = 'http://127.0.0.1:3001'
    $env:PORT = '3001'
    $env:HOSTNAME = '127.0.0.1'
    $launcherLog = Join-Path $logDirectory 'launcher.log'
    Add-Content -LiteralPath $launcherLog -Value "$(Get-Date -Format o) Launcher started. Project: $projectRoot"
    while ($true) {
        try {
            $listener = Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue
            if ($listener) {
                Add-Content -LiteralPath $launcherLog -Value "$(Get-Date -Format o) Port 3001 is already in use. Waiting without starting a duplicate server."
                Start-Sleep -Seconds 30
                continue
            }
            $nodeExecutable = 'D:\Program Files\nodejs\node.exe'
            if (-not (Test-Path -LiteralPath $nodeExecutable)) {
                $nodeExecutable = (Get-Command node.exe -ErrorAction Stop).Source
            }
            $nextExecutable = Join-Path $projectRoot 'node_modules\next\dist\bin\next'
            if (-not (Test-Path -LiteralPath $nextExecutable)) { throw 'Next.js dependencies are missing. Run corepack pnpm install in the project folder.' }
            Add-Content -LiteralPath $launcherLog -Value "$(Get-Date -Format o) Starting server at http://127.0.0.1:3001 with $nodeExecutable"
            $service = Start-Process -FilePath $nodeExecutable -ArgumentList 'node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port','3001' -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDirectory 'server.log') -RedirectStandardError (Join-Path $logDirectory 'server-error.log') -PassThru
            $service.WaitForExit()
            Add-Content -LiteralPath $launcherLog -Value "$(Get-Date -Format o) Service exited (code $($service.ExitCode)); retrying in 15 seconds."
        } catch {
            Add-Content -LiteralPath $launcherLog -Value "$(Get-Date -Format o) Launch failed: $($_.Exception.Message). Retrying in 15 seconds."
        }
        Start-Sleep -Seconds 15
    }
} finally {
    if ($ownsMutex) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
