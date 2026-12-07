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
    $frontendUrl = 'https://garabitoshoprd-frontend.vercel.app'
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

function Start-GarabitoTunnel {
    while ($true) {
        if (Test-Path $tunnelLog) { Remove-Item $tunnelLog -Force }
        $tunnelProcess = Start-Process 'cloudflared' -ArgumentList "tunnel --url http://localhost:$backendPort" -PassThru -NoNewWindow -RedirectStandardError $tunnelLog
        $url = $null
        $rateLimited = $false

        for ($i = 0; $i -lt 45 -and -not $url; $i++) {
            if ($tunnelProcess.HasExited) { break }
            if (Test-Path $tunnelLog) {
                $log = Get-Content $tunnelLog -Raw -ErrorAction SilentlyContinue
                if ($log -match '(https://[a-zA-Z0-9-]+\.trycloudflare\.com)') {
                    $url = $matches[1]
                }
                if ($log -match '429 Too Many Requests|status 429') {
                    Write-Host 'Cloudflare devuelve 429. Esperando 60 segundos...' -ForegroundColor Yellow
                    $rateLimited = $true
                    break
                }
            }
            Start-Sleep -Seconds 1
        }

        if ($url) {
            return [pscustomobject]@{ Process = $tunnelProcess; Url = $url }
        }

        if (-not $tunnelProcess.HasExited) {
            Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue
        }
        if ($rateLimited) {
            Start-Sleep -Seconds 60
        } else {
            Start-Sleep -Seconds 5
        }
    }
}

function Publish-GarabitoTunnelUrl([string]$url) {
    Push-Location "$root\backend"
    try {
        php artisan app:send-tunnels $url $frontendUrl
        if ($LASTEXITCODE -ne 0) {
            Write-Host 'No se pudo publicar la URL del tunel.' -ForegroundColor Red
        }
    } finally {
        Pop-Location
    }
}

$tunnel = Start-GarabitoTunnel
$process = $tunnel.Process
$backendUrl = $tunnel.Url
Write-Host "API publica: $backendUrl" -ForegroundColor Green
Publish-GarabitoTunnelUrl $backendUrl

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

$lastTunnelCheck = Get-Date
$failedTunnelChecks = 0
while ($true) {
    Start-Sleep -Seconds 10
    $restartTunnel = $process.HasExited

    if (-not $restartTunnel -and ((Get-Date) - $lastTunnelCheck).TotalSeconds -ge 30) {
        $lastTunnelCheck = Get-Date
        try {
            $null = Invoke-WebRequest -Uri "$backendUrl/api/config-url" -Method Get -TimeoutSec 8 -UseBasicParsing -ErrorAction Stop
            $failedTunnelChecks = 0
        } catch {
            $failedTunnelChecks++
            Write-Host "Comprobacion del tunel fallida ($failedTunnelChecks/3)." -ForegroundColor Yellow
            if ($failedTunnelChecks -ge 3) {
                $restartTunnel = $true
            }
        }
    }

    if ($restartTunnel) {
        Write-Host 'El tunel dejo de responder; generando y publicando una URL nueva...' -ForegroundColor Yellow
        if (-not $process.HasExited) {
            Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        }

        $tunnel = Start-GarabitoTunnel
        $process = $tunnel.Process
        $backendUrl = $tunnel.Url
        Write-Host "Nueva API publica: $backendUrl" -ForegroundColor Green
        Publish-GarabitoTunnelUrl $backendUrl
        $failedTunnelChecks = 0
        $lastTunnelCheck = Get-Date
    }
}
