Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " ALPS-SENTINEL: EUROPEAN ALPS GLACIAL LAKE SENTINEL (BACKEND)" -ForegroundColor White
Write-Host " FastAPI Service • SAR Radar Forensics • D8 Manning Flow" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Set-Location -Path "$PSScriptRoot\backend"
$env:PYTHONPATH = "$PSScriptRoot\backend"

if (Test-Path ".\venv\Scripts\Activate.ps1") {
    & ".\venv\Scripts\Activate.ps1"
    python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
} else {
    python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
}
