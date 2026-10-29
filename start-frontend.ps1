Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " ALPS-SENTINEL: EUROPEAN ALPS GLACIAL LAKE SENTINEL (FRONTEND)" -ForegroundColor White
Write-Host " React + Vite + TypeScript + 3D Sentinel Explorer" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Set-Location -Path "$PSScriptRoot\frontend"
npm run dev
