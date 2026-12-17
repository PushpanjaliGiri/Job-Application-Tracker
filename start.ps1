# Run from Windows PowerShell. Credentials are requested by the local launcher.
[CmdletBinding()]
param([switch]$Restart, [switch]$Build)
$ErrorActionPreference = 'Stop'
$url = 'http://localhost:8092/'
$jar = Join-Path $PSScriptRoot 'backend\target\job-application-tracker.jar'
$jdk = Join-Path $env:ProgramFiles 'Java\jdk-25'
if (Test-Path "$jdk\bin\java.exe") { $env:JAVA_HOME = $jdk }

if (!$Restart -and !$Build) {
    $health = $null
    try { $health = Invoke-RestMethod "${url}api/health" -TimeoutSec 3 } catch {}
    if ($health.status -eq 'UP' -and $health.database -eq 'job_tracker_db') {
        Write-Host "Already running at $url"
        return
    }
}

if ($Build -or !(Test-Path -LiteralPath $jar)) {
    $maven = (Get-Command mvn.cmd -ErrorAction SilentlyContinue).Source
    if (!$maven) {
        $maven = Get-ChildItem "$HOME\.m2\wrapper\dists\apache-maven-*\*\bin\mvn.cmd" -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
    }
    if (!$maven) { throw 'Install Maven or add mvn.cmd to PATH to build the tracker.' }
    & $maven -f (Join-Path $PSScriptRoot 'backend\pom.xml') verify
    if ($LASTEXITCODE -ne 0) { throw 'Build failed. Check Maven output above.' }
}

& (Join-Path $PSScriptRoot 'configure-mysql80.ps1') -Restart:$Restart
Write-Host "Open $url"
