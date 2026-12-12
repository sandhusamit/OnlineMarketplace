$root = Split-Path -Parent $PSScriptRoot

function Start-ServiceApp {
    param(
        [string]$Name
    )

    $path = Join-Path $root $Name

    Write-Host "Starting $Name..." -ForegroundColor Cyan

    Start-Process powershell.exe `
        -WorkingDirectory $path `
        -ArgumentList '-NoExit', '-Command', '.\mvnw.cmd spring-boot:run'
}

function Wait-ForService {
    param(
        [string]$Url,
        [int]$Timeout = 120
    )

    $deadline = (Get-Date).AddSeconds($Timeout)

    while ((Get-Date) -lt $deadline) {
        try {
            Invoke-WebRequest -Uri $Url `
                -UseBasicParsing `
                -TimeoutSec 3 `
                -ErrorAction Stop | Out-Null

            Write-Host "Service ready: $Url" -ForegroundColor Green
            return
        }
        catch {
            Start-Sleep -Seconds 2
        }
    }

    throw "Service startup timed out: $Url"
}

function Start-Frontend {
    $clientPath = Join-Path $PSScriptRoot "../marketplace-client"

    Start-Process powershell.exe `
        -WorkingDirectory $clientPath `
        -ArgumentList "-NoExit", "-Command", "npm run dev -- --strictPort"
}

# -------------------------------------------------------------------------------- Start Marketplace Application --------------------------------------------------------------------------------
# 1. Discovery Server
Start-ServiceApp "discovery-server"
Wait-ForService "http://localhost:8761"

# 2. Marketplace Service
Start-ServiceApp "marketplace-service"
Wait-ForService "http://localhost:8081/api/system/health"

# 3. Marketplace Gateway
Start-ServiceApp "marketplace-gateway"
Wait-ForService "http://localhost:8080/api/health"

Write-Host "Marketplace backend is ready!" -ForegroundColor Green

# 4. Marketplace Frontend
Start-Frontend
Wait-ForService "http://localhost:5173"

Write-Host "Marketplace frontend is ready!" -ForegroundColor Green

# 5. Open application
Start-Process "http://localhost:5173"