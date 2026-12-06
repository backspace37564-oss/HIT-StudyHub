param([string]$Iscc = "")

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $ProjectRoot
try {
    $Build = Get-Content -LiteralPath 'data/web-release.json' -Raw | ConvertFrom-Json
    $Version = $Build.version
    if (-not $Iscc) {
        $Candidates = @(
            (Join-Path $env:LOCALAPPDATA "Programs\Inno Setup 6\ISCC.exe"),
            (Join-Path ${env:ProgramFiles(x86)} "Inno Setup 6\ISCC.exe"),
            (Join-Path $env:ProgramFiles "Inno Setup 6\ISCC.exe")
        )
        $Iscc = $Candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    }
    if (-not $Iscc -or -not (Test-Path -LiteralPath $Iscc)) {
        throw "未找到 Inno Setup 6 的 ISCC.exe。"
    }

    $AppName = "Babylon_v${Version}_Windows"
    $PyInstallerArgs = @("--noconfirm", "--onefile", "--windowed", "--name", $AppName,
                         "--icon", "assets/app.ico")
    foreach ($File in $Build.files) {
        if (-not (Test-Path -LiteralPath $File -PathType Leaf)) { throw "缺少 Web 资源 $File" }
        $Parent = Split-Path -Parent $File
        if (-not $Parent) { $Parent = "." }
        $PyInstallerArgs += @("--add-data", "$File;$Parent")
    }
    & python -m PyInstaller @PyInstallerArgs desktop_launcher.py
    if ($LASTEXITCODE -ne 0) { throw "PyInstaller 打包失败。" }

    $Portable = Join-Path (Join-Path $ProjectRoot "dist") "$AppName.exe"
    & $Iscc "/DAppVersion=$Version" "/DPortableExe=$Portable" (Join-Path $PSScriptRoot "Babylon.iss")
    if ($LASTEXITCODE -ne 0) { throw "Inno Setup 安装包编译失败。" }
}
finally {
    Pop-Location
}
