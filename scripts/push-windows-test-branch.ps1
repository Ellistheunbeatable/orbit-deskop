[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repoUrl = 'https://github.com/Ellistheunbeatable/orbit-deskop.git'
$sourceRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$branch = 'windows-test/notch-fix-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
$checkoutRoot = Join-Path $env:TEMP ('orbit-deskop-windows-test-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))

function Invoke-Git {
    param([Parameter(Mandatory = $true)][string[]]$Arguments)
    & git -C $checkoutRoot @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Git failed ($LASTEXITCODE): git $($Arguments -join ' ')"
    }
}

function Copy-SourceTree {
    param(
        [Parameter(Mandatory = $true)][string]$From,
        [Parameter(Mandatory = $true)][string]$To
    )
    New-Item -ItemType Directory -Path $To -Force | Out-Null
    $excludedNames = @('.git', 'node_modules', 'dist', 'target', 'playwright-report', 'test-results', 'coverage', '.cache', '.next')
    foreach ($item in Get-ChildItem -LiteralPath $From -Force) {
        if ($item.PSIsContainer -and $excludedNames -contains $item.Name) { continue }
        if (-not $item.PSIsContainer -and ($item.Name -eq '.env' -or $item.Name -like '.env.*' -or $item.Name -like '*.log')) { continue }
        $destination = Join-Path $To $item.Name
        if ($item.PSIsContainer) {
            Copy-SourceTree -From $item.FullName -To $destination
        } else {
            Copy-Item -LiteralPath $item.FullName -Destination $destination -Force
        }
    }
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw 'Git for Windows is required. Install Git, then reopen PowerShell.'
}

Write-Host "Source snapshot: $sourceRoot"
Write-Host "Repository: $repoUrl"
Write-Host "Temporary branch: $branch"
Write-Host 'This copies the prepared source over a fresh clone of main. It does not publish a release or touch the main branch.'
$approval = Read-Host 'Type PREPARE to clone and review the branch changes'
if ($approval -cne 'PREPARE') {
    Write-Host 'Cancelled. Nothing was cloned or pushed.'
    exit 0
}

Write-Host "Cloning main to $checkoutRoot ..."
& git clone --branch main --single-branch $repoUrl $checkoutRoot
if ($LASTEXITCODE -ne 0) { throw "Clone failed ($LASTEXITCODE). Check network access and GitHub visibility." }
Invoke-Git -Arguments @('switch', '-c', $branch)
Copy-SourceTree -From $sourceRoot -To $checkoutRoot

Write-Host "`nChanged files in the temporary clone:"
Invoke-Git -Arguments @('status', '--short')
Invoke-Git -Arguments @('add', '-A')
$staged = & git -C $checkoutRoot diff --cached --name-only
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the staged diff.' }
if (-not $staged) { throw 'The snapshot produced no changes against GitHub main; stopping without a push.' }
Invoke-Git -Arguments @('diff', '--cached', '--check')
Write-Host "`nStaged change summary:"
Invoke-Git -Arguments @('diff', '--cached', '--stat')

$userName = (& git -C $checkoutRoot config user.name 2>$null | Out-String).Trim()
$userEmail = (& git -C $checkoutRoot config user.email 2>$null | Out-String).Trim()
if (-not $userName) { $userName = Read-Host 'Git commit author name (your name)' }
if (-not $userEmail) { $userEmail = Read-Host 'Git commit author email (your GitHub noreply email is fine)' }
if (-not $userName -or -not $userEmail) { throw 'A Git commit name and email are required. No push was made.' }
& git -C $checkoutRoot config user.name $userName
if ($LASTEXITCODE -ne 0) { throw 'Could not set local Git author name.' }
& git -C $checkoutRoot config user.email $userEmail
if ($LASTEXITCODE -ne 0) { throw 'Could not set local Git author email.' }

$approval = Read-Host "Type PUSH to create one commit and push '$branch' (the main branch and releases are not modified)"
if ($approval -cne 'PUSH') {
    Write-Host "Cancelled before push. Prepared clone remains at $checkoutRoot; no branch was pushed."
    exit 0
}
Invoke-Git -Arguments @('commit', '-m', 'Prepare Windows test build')
Invoke-Git -Arguments @('push', '-u', 'origin', $branch)

Write-Host "`nPushed branch: $branch" -ForegroundColor Green
Write-Host 'The Windows workflow should start for this windows-test/* branch. It builds/tests and uploads an Actions artifact only; it does not publish a release.'
Write-Host 'Open: https://github.com/Ellistheunbeatable/orbit-deskop/actions'
Write-Host "After a successful run, download the orbit-windows-installers artifact. Keep the temporary test branch until the run finishes."
Write-Host "Temporary clone: $checkoutRoot"
