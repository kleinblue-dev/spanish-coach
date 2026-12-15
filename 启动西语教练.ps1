# 西语教练 · 一键启动（幂等：本地 Qwen 未运行则拉起；Node 服务未运行则后台启动；然后打开浏览器）
# 说明：实际编排在 scripts/start-app.mjs（Node spawn）。不使用 Start-Process，
#       以规避 Windows 上环境变量存在大小写重复键（如 NO_PROXY / no_proxy）时 Start-Process 报错的问题。
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File .\启动西语教练.ps1 [-NoOpen] [-NoAi]
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root
$nodeArgs = @((Join-Path $root "scripts\start-app.mjs"))
foreach ($a in $args) {
  switch ($a) {
    "-NoOpen" { $nodeArgs += "--no-open" }
    "-NoAi"   { $nodeArgs += "--no-ai" }
    default   { $nodeArgs += $a }
  }
}
& node @nodeArgs
exit $LASTEXITCODE