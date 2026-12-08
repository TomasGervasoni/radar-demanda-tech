<#
 Conexión por USB para probar la app en Expo Go (método por defecto en desarrollo).
 `adb reverse` hace que el celular vea "localhost" como la PC: así no depende del wifi
 (que salta entre extensor, 2,4 y 5 GHz). Es idempotente: se puede correr las veces que haga falta.
 Uso:  npm run movil            (aplica una vez y abre Expo Go)
       npm run movil -- -Watch  (queda vigilando y re-aplica al reconectar el cable)
#>
param([switch]$Watch)
$adb = "C:\Users\tomas\android-tools\platform-tools\adb.exe"

function Apply-Reverse {
  $dev = (& $adb devices) -match "\tdevice$"
  if (-not $dev) { Write-Host "Sin celular por USB (¿depuración USB activada y cable conectado?)"; return $false }
  & $adb reverse tcp:3000 tcp:3000 | Out-Null   # API
  & $adb reverse tcp:8081 tcp:8081 | Out-Null   # Metro (Expo)
  return $true
}

if (Apply-Reverse) {
  Write-Host "adb reverse listo (3000 y 8081). Abriendo Expo Go..."
  & $adb shell am start -a android.intent.action.VIEW -d "exp://localhost:8081" host.exp.exponent | Out-Null
}
if ($Watch) {
  $was = $true
  while ($true) {
    Start-Sleep -Seconds 5
    $list = & $adb reverse --list
    if (-not ($list -match "tcp:3000")) {
      if (Apply-Reverse) { Write-Host ("[{0}] Reconectado: reverse re-aplicado" -f (Get-Date -Format HH:mm:ss)) }
    }
  }
}
