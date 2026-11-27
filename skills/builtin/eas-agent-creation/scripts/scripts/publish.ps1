# @eas-skills/eas-agent-creation 发布脚本（Windows PowerShell）
# 由根 pnpm publish:npm:win 通过 --filter ./packages/** 自动调用
$ErrorActionPreference = "Stop"

$pkgName = "@eas-skills/eas-agent-creation"
Write-Host "Publishing $pkgName" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Checking npm login..." -ForegroundColor Yellow
# --loglevel error 屏蔽 npm 的 info/warn 噪音，避免触发 PowerShell 的 NativeCommandError
# 先保存 native exit code，再统一转字符串（多行输出时数组没有 Trim()）
$prevEAP = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$npmOutput = & npm.cmd whoami --loglevel error 2>&1
$npmExitCode = $LASTEXITCODE
$ErrorActionPreference = $prevEAP
$npmUser = ($npmOutput | Out-String).Trim()
if ($npmExitCode -ne 0 -or [string]::IsNullOrWhiteSpace($npmUser)) {
    Write-Host "❌ Not logged in to npm, run: npm login" -ForegroundColor Red
    exit 1
}
Write-Host "Logged in as: $npmUser" -ForegroundColor Green
Write-Host ""

Write-Host "Building to dist..." -ForegroundColor Cyan
& pnpm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed (exit $LASTEXITCODE)" -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host "Publishing to npm..." -ForegroundColor Cyan
& npm publish --access public --ignore-scripts --registry https://registry.npmjs.org
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Publish failed (exit $LASTEXITCODE)" -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host ""
Write-Host "✅ Publish successful!" -ForegroundColor Green
Write-Host "Package: https://www.npmjs.com/package/$pkgName" -ForegroundColor Cyan