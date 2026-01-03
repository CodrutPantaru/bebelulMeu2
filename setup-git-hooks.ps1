# Setup Git Hooks Script
# Run this script once to enable automatic version bumping on push

$hookPath = ".git/hooks/pre-push"

$hookContent = @'
#!/bin/sh
# Auto-increment version before push

echo "Incrementing version..."
npm run version:patch

# Add the updated package.json to the commit if there are changes
if git diff --name-only | grep -q "package.json"; then
  git add package.json
  git commit --amend --no-edit --no-verify
  echo "Version updated in package.json"
fi

exit 0
'@

# Create .git/hooks directory if it doesn't exist
New-Item -ItemType Directory -Force -Path ".git/hooks" | Out-Null

# Write the hook
Set-Content -Path $hookPath -Value $hookContent -Encoding UTF8

# Make it executable (on Windows this doesn't apply the same way, but we set it for Git Bash compatibility)
if ($IsLinux -or $IsMacOS) {
    chmod +x $hookPath
}

Write-Host "Git pre-push hook installed successfully!" -ForegroundColor Green
Write-Host "Version will auto-increment on each push." -ForegroundColor Cyan
