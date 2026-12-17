<#
.SYNOPSIS
    Sample local PowerShell script launched via FocusHub's psrun:// protocol.
#>
[CmdletBinding()]
param()

Write-Host "Hello from your local PC via FocusHub!" -ForegroundColor Green
Write-Host "Current time: $(Get-Date)"
Write-Host "Replace this path in local-launcher/scripts.json with your real .ps1 scripts."
