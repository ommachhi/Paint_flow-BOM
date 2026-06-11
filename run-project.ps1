<#
Run all PaintFlow AI services for local development on Windows.

Usage:
  - Open PowerShell in the repository root (where this script is located).
  - Run: `powershell -ExecutionPolicy Bypass -File .\run-project.ps1`

What this does:
  - Opens three separate PowerShell windows and runs:
    1) Backend (Node/Express) in `backend` via `npm run dev`.
    2) AI service (FastAPI) in `ai-service` using the project's venv if present.
    3) Frontend (Vite) in `frontend` via `npm run dev`.

Notes:
  - Ensure you have installed dependencies in each folder beforehand:
      cd backend; npm install
      cd frontend; npm install
      cd ai-service; py -3.11 -m venv .venv; .\.venv\Scripts\python.exe -m pip install -r requirements.txt
  - Set necessary environment variables (MONGODB_URI, AI_SERVICE_URL, etc.) in `.env` files or system env before running.
#>

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition

$backendDir = Join-Path $root 'backend'
$aiDir = Join-Path $root 'ai-service'
$frontendDir = Join-Path $root 'frontend'

Write-Host "Starting backend in new window: $backendDir"
Start-Process powershell -ArgumentList "-NoExit","-Command","Set-Location -LiteralPath '$backendDir'; if (Test-Path '.env') { Write-Host 'Using .env file'; } else { Write-Host '.env not found — ensure MONGODB_URI is set'; }; npm run dev"

Write-Host "Starting AI service in new window: $aiDir"
Start-Process powershell -ArgumentList "-NoExit","-Command","`$env:PYTHONIOENCODING='utf-8'; Set-Location -LiteralPath '$aiDir'; if (Test-Path '.venv\Scripts\Activate.ps1') { . .\.venv\Scripts\Activate.ps1; Write-Host 'Activated venv'; } else { Write-Host 'No venv activation script found, ensure python and requirements are installed'; }; uvicorn main:app --reload --port 8000"

Write-Host "Starting frontend in new window: $frontendDir"
Start-Process powershell -ArgumentList "-NoExit","-Command","Set-Location -LiteralPath '$frontendDir'; npm run dev"

Write-Host 'Launched backend, ai-service, and frontend. Check the new windows for logs.'
