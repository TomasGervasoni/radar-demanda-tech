# Importación diaria (la dispara el Programador de tareas de Windows a las 6:00).
# Abre Docker Desktop si hace falta, levanta PostgreSQL, importa todas las fuentes (cierra las que ya no existen) y clasifica lo nuevo.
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

# Clasificar lo nuevo antes de que cuente: nada sin clasificar entra al cálculo.
# Se levantan Ollama y el clasificador si no están, y se clasifica en tandas con pausas (para no recalentar la placa).
if (-not (Get-Process -Name ollama -ErrorAction SilentlyContinue)) {
  Start-Process "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe" -ArgumentList "serve" -WindowStyle Hidden
  Start-Sleep -Seconds 8
}
if (-not (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue)) {
  Get-Content ".env" | ForEach-Object { if ($_ -match '^\s*([A-Z_]+)=(.*)$') { Set-Item -Path "Env:$($Matches[1])" -Value $Matches[2] } }
  Start-Process "services\classifier\.venv\Scripts\python.exe" -ArgumentList "-m uvicorn app.main:app --port 8000" -WorkingDirectory "$repo\services\classifier" -WindowStyle Hidden
  Start-Sleep -Seconds 8
}
$env:CLASSIFY_BATCH_SIZE = "15"
$env:CLASSIFY_PAUSE_SECONDS = "45"
npm run classify *>> $log
