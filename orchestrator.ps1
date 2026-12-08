$root = $PSScriptRoot
$backendPort = 8050
$frontendPort = 5178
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
    ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
        $null = Wait-Process -Id $_.ProcessId -Timeout 10 -ErrorAction SilentlyContinue
    }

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
        $tunnelLog = Join-Path $root ("backend_tunnel_{0}.log" -f [guid]::NewGuid().ToString('N'))
        $tunnelProcess = Start-Process 'cloudflared' -ArgumentList "tunnel --protocol http2 --url http://localhost:$backendPort" -PassThru -NoNewWindow -RedirectStandardError $tunnelLog
        $url = $null
        $connected = $false
        $rateLimited = $false

        for ($i = 0; $i -lt 60 -and (-not $url -or -not $connected); $i++) {
            if ($tunnelProcess.HasExited) { break }
            if (Test-Path $tunnelLog) {
                $log = Get-Content $tunnelLog -Raw -ErrorAction SilentlyContinue
                if ($log -match '(https://[a-zA-Z0-9-]+\.trycloudflare\.com)') {
                    $url = $matches[1]
                }
                if ($log -match 'Registered tunnel connection') {
                    $connected = $true
                }
                if ($log -match '429 Too Many Requests|status 429') {
                    Write-Host 'Cloudflare devuelve 429. Esperando 120 segundos...' -ForegroundColor Yellow
                    $rateLimited = $true
                    break
                }
            }
            Start-Sleep -Seconds 1
        }

        if ($url -and $connected) {
            return [pscustomobject]@{ Process = $tunnelProcess; Url = $url; LogPath = $tunnelLog }
        }

        if (-not $tunnelProcess.HasExited) {
            Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue
            $null = Wait-Process -Id $tunnelProcess.Id -Timeout 10 -ErrorAction SilentlyContinue
        }
        try {
            Remove-Item -LiteralPath $tunnelLog -Force -ErrorAction Stop
        } catch {
            Write-Host "No se pudo limpiar el log del intento; se conservara en $tunnelLog" -ForegroundColor DarkGray
        }
        if ($rateLimited) {
            Start-Sleep -Seconds 120
        } elseif ($url -and -not $connected) {
            Write-Host 'Cloudflared no registro una conexion activa; esperando antes de solicitar otro tunel.' -ForegroundColor Yellow
            Start-Sleep -Seconds 120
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
$tunnelLog = $tunnel.LogPath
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

while ($true) {
    Start-Sleep -Seconds 10
    if ($process.HasExited) {
        Write-Host 'El tunel dejo de responder; generando y publicando una URL nueva...' -ForegroundColor Yellow
        $null = Wait-Process -Id $process.Id -Timeout 10 -ErrorAction SilentlyContinue
        try { Remove-Item -LiteralPath $tunnelLog -Force -ErrorAction Stop } catch {
            Write-Host "No se pudo limpiar el log del tunel anterior; se conservara en $tunnelLog" -ForegroundColor DarkGray
        }

        $tunnel = Start-GarabitoTunnel
        $process = $tunnel.Process
        $backendUrl = $tunnel.Url
        $tunnelLog = $tunnel.LogPath
        Write-Host "Nueva API publica: $backendUrl" -ForegroundColor Green
        Publish-GarabitoTunnelUrl $backendUrl
    }
}
