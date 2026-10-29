Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " LAUNCHING ALPS-SENTINEL PLATFORM (FULL STACK)" -ForegroundColor White
Write-Host " European Alps: Plaine Morte & Lake Faverges Sentinel" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Launch backend in separate window
Start-Process powershell -ArgumentList "-NoExit", "-File", "$PSScriptRoot\start-backend.ps1"

# Launch frontend in separate window
Start-Process powershell -ArgumentList "-NoExit", "-File", "$PSScriptRoot\start-frontend.ps1"

Write-Host "Services dispatched:" -ForegroundColor Green
Write-Host " - Backend:  http://localhost:8000 (Docs: http://localhost:8000/docs)" -ForegroundColor Yellow
Write-Host " - Frontend: http://localhost:5173" -ForegroundColor Yellow
