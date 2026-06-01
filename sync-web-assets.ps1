$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$assetDir = Join-Path $root "android\app\src\main\assets\www"

New-Item -ItemType Directory -Force -Path $assetDir | Out-Null
Copy-Item -Force `
    (Join-Path $root "index.html"), `
    (Join-Path $root "styles.css"), `
    (Join-Path $root "app.js") `
    $assetDir

Write-Host "Web assets synced to $assetDir"
