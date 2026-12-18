[CmdletBinding()]
param(
    [switch]$SkipBrowserTests,
    [switch]$SkipNativeTests,
    [switch]$SkipInstallerBuild
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$logPath = Join-Path $repoRoot 'windows-smoke-test.log'
Start-Transcript -Path $logPath -Force | Out-Null

function Invoke-CheckedCommand {
    param(
        [Parameter(Mandatory = $true)][string]$FilePath,
        [Parameter(Mandatory = $true)][string[]]$ArgumentList
    )

    Write-Host "`n> $FilePath $($ArgumentList -join ' ')" -ForegroundColor Cyan
    & $FilePath @ArgumentList
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed with exit code ${LASTEXITCODE}: $FilePath $($ArgumentList -join ' ')"
    }
}

try {
    if (-not $IsWindows -and $env:OS -ne 'Windows_NT') {
        throw 'This test runner must be executed in Windows PowerShell or PowerShell 7 on Windows.'
    }

    Push-Location $repoRoot
    $os = Get-CimInstance Win32_OperatingSystem
    Write-Host "OS: $($os.Caption) (build $($os.BuildNumber)); architecture: $env:PROCESSOR_ARCHITECTURE"
    if ([Environment]::Is64BitOperatingSystem -ne $true) {
        throw 'Orbit Windows packaging currently targets 64-bit Windows only.'
    }

    Invoke-CheckedCommand -FilePath 'node' -ArgumentList @('--version')
    Invoke-CheckedCommand -FilePath 'npm' -ArgumentList @('--version')
    Invoke-CheckedCommand -FilePath 'rustc' -ArgumentList @('--version')
    Invoke-CheckedCommand -FilePath 'cargo' -ArgumentList @('--version')

    $nodeMajor = (& node -p "process.versions.node.split('.')[0]").Trim()
    if ([int]$nodeMajor -lt 26) {
        throw "Node.js 26 or newer is required to match the current CI runtime; found major $nodeMajor."
    }

    $installedTargets = (& rustup target list --installed) -join "`n"
    if ($installedTargets -notmatch 'x86_64-pc-windows-msvc') {
        Invoke-CheckedCommand -FilePath 'rustup' -ArgumentList @('target', 'add', 'x86_64-pc-windows-msvc')
    }

    Invoke-CheckedCommand -FilePath 'npm' -ArgumentList @('ci')
    if (-not $SkipBrowserTests) {
        Invoke-CheckedCommand -FilePath 'npx' -ArgumentList @('playwright', 'install', 'chromium')
        Invoke-CheckedCommand -FilePath 'npm' -ArgumentList @('run', 'test:ci')
    }
    Invoke-CheckedCommand -FilePath 'npm' -ArgumentList @('run', 'build')

    if (-not $SkipNativeTests) {
        Invoke-CheckedCommand -FilePath 'cargo' -ArgumentList @(
            'test', '--manifest-path', 'src-tauri/Cargo.toml',
            '--target', 'x86_64-pc-windows-msvc', '--lib'
        )
    }
    if (-not $SkipInstallerBuild) {
        Invoke-CheckedCommand -FilePath 'npm' -ArgumentList @('run', 'desktop:build')
    }

    $installerRoot = Join-Path $repoRoot 'src-tauri\target\release\bundle'
    $installers = @()
    if (Test-Path $installerRoot) {
        $installers = @(Get-ChildItem -Path $installerRoot -Recurse -File -Include '*.exe', '*.msi')
    }
    if ($installers.Count -gt 0) {
        Write-Host "`nInstaller hashes:" -ForegroundColor Green
        $installers | ForEach-Object {
            $hash = Get-FileHash -Path $_.FullName -Algorithm SHA256
            [PSCustomObject]@{ File = $_.FullName; SHA256 = $hash.Hash } | Format-List
        }
    } elseif (-not $SkipInstallerBuild) {
        throw "Installer build finished but no .exe or .msi was found under $installerRoot."
    }

    Write-Host "`nAutomated Windows smoke-test steps completed. This script does not validate overlay placement, screen-capture consent, recording exclusion, or installer UX; complete WINDOWS_TEST_PLAN.md manually." -ForegroundColor Green
} catch {
    Write-Error $_
    exit 1
} finally {
    Pop-Location -ErrorAction SilentlyContinue
    Stop-Transcript | Out-Null
}
