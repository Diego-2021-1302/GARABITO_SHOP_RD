$root = $PSScriptRoot
$backendPort = 8050
$frontendPort = 5178
$tunnelLog = Join-Path $root 'backend_tunnel.log'
$frontendUrl = $env:GARABITO_FRONTEND_URL
if ([string]::IsNullOrWhiteSpace($frontendUrl)) {
    $backendEnv = Join-Path $root 'backend\.env'
    if (Test-Path $backendEnv) {
        foreach ($line in Get-Content $backendEnv) {
            if ($line -match '^\s*GARABITO_FRONTEND_URL\s*=\s*(.*?)\s*$') {
                $frontendUrl = $matches[1].Trim().Trim('"').Trim("'")
                break
            }
        }
    }
}
if ([string]::IsNullOrWhiteSpace($frontendUrl)) {
    $frontendUrl = 'N/A'
}

# Let Laravel load Redis settings from this project's backend\.env instead of
# inheriting a generic REDIS_* URL from another project or shell session.
Get-ChildItem Env: |
    Where-Object { $_.Name -like 'REDIS_*' } |
    ForEach-Object { Remove-Item "Env:$($_.Name)" -ErrorAction SilentlyContinue }

Write-Host 'Deteniendo procesos anteriores del proyecto...' -ForegroundColor Gray
$ports = @($backendPort, $frontendPort)
foreach ($port in $ports) {
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}

Get-CimInstance Win32_Process -Filter "name='cloudflared.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match "localhost:$backendPort" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

Write-Host 'Iniciando backend Laravel...' -ForegroundColor Yellow
Start-Process 'cmd.exe' -ArgumentList "/k TITLE Garabito API & cd /d `"$root\backend`" & php artisan serve --host=0.0.0.0 --port=$backendPort" -WorkingDirectory "$root\backend"

Write-Host 'Iniciando frontend Vite...' -ForegroundColor Yellow
Start-Process 'cmd.exe' -ArgumentList "/k TITLE Garabito Frontend & cd /d `"$root\frontend`" & npm run dev -- --host=0.0.0.0 --port=$frontendPort" -WorkingDirectory "$root\frontend"

Start-Sleep -Seconds 8

$cloudflared = Get-Command cloudflared -ErrorAction SilentlyContinue
if (-not $cloudflared) {
    Write-Host 'cloudflared no esta instalado o no esta en PATH.' -ForegroundColor Red
    Write-Host "Local: http://localhost:$frontendPort"
    Write-Host "API: http://localhost:$backendPort"
    while ($true) { Start-Sleep -Seconds 10 }
}

$backendUrl = $null
while (-not $backendUrl) {
    if (Test-Path $tunnelLog) { Remove-Item $tunnelLog -Force }
    $process = Start-Process 'cloudflared' -ArgumentList "tunnel --url http://localhost:$backendPort" -PassThru -NoNewWindow -RedirectStandardError $tunnelLog

    for ($i = 0; $i -lt 45 -and -not $backendUrl; $i++) {
        if (Test-Path $tunnelLog) {
            $log = Get-Content $tunnelLog -Raw -ErrorAction SilentlyContinue
            if ($log -match '(https://[a-zA-Z0-9-]+\.trycloudflare\.com)') {
                $backendUrl = $matches[1]
            }
            if ($log -match '429 Too Many Requests|status 429') {
                Write-Host 'Cloudflare devuelve 429. Esperando 60 segundos...' -ForegroundColor Yellow
                Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
                Start-Sleep -Seconds 60
                break
            }
        }
        Start-Sleep -Seconds 1
    }

    if (-not $backendUrl) {
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 5
    }
}

Write-Host "API publica: $backendUrl" -ForegroundColor Green
Set-Location "$root\backend"
php artisan app:send-tunnels $backendUrl $frontendUrl

$frontendScheme = 'http'
if ((Test-Path "$root\frontend\certs\dev.pem") -and (Test-Path "$root\frontend\certs\dev-key.pem")) {
    $frontendScheme = 'https'
}

Write-Host ''
Write-Host '===============================================' -ForegroundColor Green
Write-Host " Frontend: ${frontendScheme}://localhost:$frontendPort" -ForegroundColor Magenta
Write-Host " Frontend de red: ${frontendScheme}://10.0.0.117:$frontendPort" -ForegroundColor Magenta
Write-Host " API local: http://localhost:$backendPort" -ForegroundColor Magenta
Write-Host " API Cloudflare: $backendUrl" -ForegroundColor Magenta
Write-Host '===============================================' -ForegroundColor Green

while ($true) { Start-Sleep -Seconds 10 }
