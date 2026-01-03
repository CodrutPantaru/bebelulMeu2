# Bump Version and Push Script
# This script increments the patch version and pushes to git

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('patch', 'minor', 'major')]
    [string]$VersionType = 'patch',
    
    [Parameter(Mandatory=$false)]
    [string]$CommitMessage = "chore: bump version"
)

Write-Host "Current version:" -ForegroundColor Cyan
npm version --no-git-tag-version | Out-Null
$currentVersion = (Get-Content package.json | ConvertFrom-Json).version
Write-Host $currentVersion -ForegroundColor Yellow

Write-Host "`nIncrementing $VersionType version..." -ForegroundColor Cyan
npm version $VersionType --no-git-tag-version

$newVersion = (Get-Content package.json | ConvertFrom-Json).version
Write-Host "New version: $newVersion" -ForegroundColor Green

Write-Host "`nUpdating version.ts..." -ForegroundColor Cyan
$versionFileContent = @"
// Auto-generated version file
// Update this manually or via build script when package.json version changes
export const APP_VERSION = '$newVersion';
"@
Set-Content -Path "src/app/version.ts" -Value $versionFileContent -Encoding UTF8
Write-Host "version.ts updated" -ForegroundColor Green

Write-Host "`nCommitting version change..." -ForegroundColor Cyan
git add package.json src/app/version.ts
git commit -m "$CommitMessage to v$newVersion"

Write-Host "`nPushing to remote..." -ForegroundColor Cyan
git push

Write-Host "`nDone! Version updated to $newVersion and pushed." -ForegroundColor Green
