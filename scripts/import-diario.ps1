# Importación diaria (la dispara el Programador de tareas de Windows a las 6:00).
# Abre Docker Desktop si hace falta, levanta PostgreSQL y corre todas las fuentes.
$ErrorActionPreference = "Continue"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
New-Item -ItemType Directory -Force "data\logs" | Out-Null
$log = "data\logs\import-$(Get-Date -Format yyyy-MM-dd).log"

docker version --format "{{.Server.Version}}" *> $null
if ($LASTEXITCODE -ne 0) {
  Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
  for ($i = 0; $i -lt 36; $i++) {
    Start-Sleep -Seconds 5
    docker version --format "{{.Server.Version}}" *> $null
    if ($LASTEXITCODE -eq 0) { break }
  }
}
docker compose up -d --wait *>> $log
npm run db:migrate *>> $log
npm run import *>> $log
