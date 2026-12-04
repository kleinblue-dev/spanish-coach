# 西语教练 · 一键启动（幂等：已在跑就直接打开浏览器）
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8090
$url = "http://127.0.0.1:$port/"

function Test-Running {
  try { $r = Invoke-WebRequest -Uri "http://127.0.0.1:$port/api/health" -UseBasicParsing -TimeoutSec 2; return $r.StatusCode -eq 200 }
  catch { return $false }
}

if (-not (Test-Running)) {
  Write-Host "启动西语教练服务器 (端口 $port) ..." -ForegroundColor Yellow
  $logOut = Join-Path $root "server.log"
  $logErr = Join-Path $root "server.err.log"
  Start-Process -FilePath "node" -ArgumentList "server.mjs" -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput $logOut -RedirectStandardError $logErr
  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 300
    if (Test-Running) { break }
  }
}

if (Test-Running) {
  Write-Host ""
  Write-Host "  西语教练已就绪：" -ForegroundColor Green
  Write-Host "  电脑打开   $url"
  try {
    $info = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/health" -TimeoutSec 3
    foreach ($u in $info.urls) { Write-Host ("  手机打开   " + $u.url + "   [" + $u.label + "]") }
  } catch {}
  Write-Host ""
  Start-Process $url
} else {
  Write-Host "启动失败。请确认已安装 Node.js，然后在此目录运行：node server.mjs" -ForegroundColor Red
  Write-Host "日志：$root\server.err.log"
  Read-Host "按回车退出"
}
