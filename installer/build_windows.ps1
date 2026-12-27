param(
    [string]$Iscc = "",
    [string]$Python = "python",
    [string]$OutputDir = "dist",
    [string]$WorkDir = "build/pyinstaller"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $ProjectRoot
try {
    & $Python -c "from tools.build_web import verify_inventory; verify_inventory()"
    if ($LASTEXITCODE -ne 0) { throw "Web 资源库存校验失败，请先运行 tools/build_web.py。" }
    $OutputDir = (New-Item -ItemType Directory -Path $OutputDir -Force).FullName
    $WorkDir = (New-Item -ItemType Directory -Path $WorkDir -Force).FullName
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
                         "--workpath", $WorkDir, "--specpath", $WorkDir, "--distpath", $OutputDir,
                         "--icon", (Join-Path $ProjectRoot "assets/app.ico"))
    foreach ($File in $Build.files) {
        if (-not (Test-Path -LiteralPath $File -PathType Leaf)) { throw "缺少 Web 资源 $File" }
        $Parent = Split-Path -Parent $File
        if (-not $Parent) { $Parent = "." }
        $Source = Join-Path $ProjectRoot $File
        $PyInstallerArgs += @("--add-data", "$Source;$Parent")
    }
    & $Python -m PyInstaller @PyInstallerArgs (Join-Path $ProjectRoot "desktop_launcher.py")
    if ($LASTEXITCODE -ne 0) { throw "PyInstaller 打包失败。" }

    $Portable = Join-Path $OutputDir "$AppName.exe"
    & $Iscc "/O$OutputDir" "/DAppVersion=$Version" "/DPortableExe=$Portable" (Join-Path $PSScriptRoot "Babylon.iss")
    if ($LASTEXITCODE -ne 0) { throw "Inno Setup 安装包编译失败。" }
}
finally {
    Pop-Location
}
