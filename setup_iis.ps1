Import-Module WebAdministration

$frontendPath = "C:\FinMan\frontend\dist"
$backendPath = "C:\FinMan\backend"

Write-Host "Please ensure you run this script as Administrator."

# 1. Setup Backend on port 8000
$backendSiteName = "FinManBackend"
Write-Host "Configuring Backend Site '$backendSiteName' on port 8000..."
if (Test-Path "IIS:\Sites\$backendSiteName") {
    Remove-WebSite -Name $backendSiteName
}
New-WebSite -Name $backendSiteName -Port 8000 -PhysicalPath $backendPath -Force

# 2. Setup Frontend on port 8080
$frontendSiteName = "FinManFrontend"
Write-Host "Configuring Frontend Site '$frontendSiteName' on port 8080..."
if (Test-Path "IIS:\Sites\$frontendSiteName") {
    Remove-WebSite -Name $frontendSiteName
}
New-WebSite -Name $frontendSiteName -Port 8080 -PhysicalPath $frontendPath -Force

Write-Host "========================================================"
Write-Host "IIS Setup complete."
Write-Host "Frontend is available at: http://localhost:8080"
Write-Host "Backend is available at: http://localhost:8001"
Write-Host "========================================================"
