<#
.SYNOPSIS
    Safely executes an allow-listed local PowerShell script from a psrun:// URI.

.DESCRIPTION
    Parses the incoming psrun://<script-id> URI, validates the ID against
    scripts.json in the same directory, and executes the mapped .ps1 file.

.PARAMETER Uri
    The psrun:// URI passed by the browser (e.g., psrun://cleanup).
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Uri
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$configPath = Join-Path $scriptDir 'scripts.json'

if (-not (Test-Path -LiteralPath $configPath)) {
    Write-Error "Missing allow-list config: $configPath"
    exit 1
}

# Extract script ID from psrun://script-id/
$cleanId = ($Uri -replace '^psrun://', '').TrimEnd('/')
if ($cleanId -notmatch '^[a-zA-Z0-9_-]+$') {
    Write-Error "Invalid script ID: $cleanId"
    exit 1
}

$registry = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json -AsHashtable
if (-not $registry.ContainsKey($cleanId)) {
    Write-Warning "Script ID '$cleanId' is not in $configPath."
    Read-Host "Press Enter to close"
    exit 1
}

$entry = $registry[$cleanId]
$targetPath = [string]$entry.path

if (-not (Test-Path -LiteralPath $targetPath)) {
    Write-Warning "Target script not found: $targetPath"
    Read-Host "Press Enter to close"
    exit 1
}

Write-Host "Running [$cleanId]: $targetPath" -ForegroundColor Cyan
& $targetPath

if ($entry.pauseAfterRun -eq $true) {
    Read-Host "`nDone. Press Enter to close"
}
