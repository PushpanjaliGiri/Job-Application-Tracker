# Run from Windows PowerShell after building the backend.
[CmdletBinding()]
param([switch]$Restart, [switch]$Phase7)
$ErrorActionPreference = 'Stop'
$target = Join-Path $PSScriptRoot 'backend\target'
$standard = Join-Path $target 'job-application-tracker.jar'
$phaseJar = Join-Path $target 'job-application-tracker-phase7.jar'
$jar = if ($Phase7) { $phaseJar } else { $standard }
if (!(Test-Path -LiteralPath $jar)) { throw 'Build the backend with Maven verify first.' }
$previous = $null
if (([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()).Port -contains 8092) {
    if (!$Restart) { throw 'Port 8092 is busy. Use -Restart to replace this project previous server.' }
    $listener = netstat.exe -ano | Select-String '^\s*TCP\s+127\.0\.0\.1:8092\s+\S+\s+LISTENING\s+(\d+)\s*$'
    if (!$listener) { throw 'Cannot identify the process using port 8092.' }
    $previous = Get-Process -Id ([int]$listener.Matches[0].Groups[1].Value)
    $command = (Get-CimInstance Win32_Process -Filter "ProcessId=$($previous.Id)").CommandLine
    $known = @((Join-Path $target 'job-application-tracker-0.0.1-SNAPSHOT.jar'), $standard, $phaseJar)
    $owned = $known | Where-Object { $command.Contains("-jar `"$_`"") }
    if ($previous.ProcessName -eq 'java' -and $command -match ' -jar target/job-application-tracker\.jar( |$)') {
        $jcmd = Join-Path (Split-Path $previous.Path) 'jcmd.exe'
        if (!(Test-Path $jcmd)) { $jcmd = Join-Path $env:JAVA_HOME 'bin\jcmd.exe' }
        $dir = (& $jcmd $previous.Id VM.system_properties | Select-String '^user.dir=').Line
        $owned = $dir -eq ('user.dir=' + (Join-Path $PSScriptRoot 'backend').Replace('\','\\').Replace(':','\:'))
    }
    if ($previous.ProcessName -ne 'java' -or !$owned) {
        throw 'Port 8092 belongs to another process. No process was stopped.'
    }
}

$start = New-Object System.Diagnostics.ProcessStartInfo
$start.FileName = (Get-Command java.exe).Source
$start.WorkingDirectory = $PSScriptRoot
$start.UseShellExecute = $false
$start.CreateNoWindow = $true
$log = Join-Path $target 'mysql-startup.log'
$start.Arguments = "-jar `"$jar`" --spring.profiles.active=mysql --logging.file.name=`"$log`""

# Supply secrets only to the Java process. Do not write a password file.
if (!$env:JOB_TRACKER_DB_USER -or !$env:JOB_TRACKER_DB_PASSWORD) {
    $credential = Get-Credential -Message 'Job Application Tracker - MySQL80 on 127.0.0.1:3306 / job_tracker_db'
    if (!$credential -or !$credential.Password.Length) { throw 'MySQL sign-in cancelled.' }
    $start.EnvironmentVariables['JOB_TRACKER_DB_USER'] = $credential.UserName
    $start.EnvironmentVariables['JOB_TRACKER_DB_PASSWORD'] = $credential.GetNetworkCredential().Password
}
try {
    if ($previous -and !$previous.HasExited) {
        Stop-Process -InputObject $previous
        if (!$previous.WaitForExit(10000)) { throw 'Previous server is still stopping.' }
    }
    $backend = [System.Diagnostics.Process]::Start($start)
} finally {
    $start.EnvironmentVariables.Remove('JOB_TRACKER_DB_PASSWORD')
    $credential = $null
}
Write-Host "Started Java process $($backend.Id). Checking MySQL and Hibernate..."
for ($attempt = 0; $attempt -lt 90; $attempt++) {
    Start-Sleep -Seconds 1
    if ($backend.HasExited) { throw "Backend startup failed. Check $log locally." }
    # Oracle javapath may start a child JVM. Match the verified listener's PID.
    $active = netstat.exe -ano | Select-String '^\s*TCP\s+127\.0\.0\.1:8092\s+\S+\s+LISTENING\s+(\d+)\s*$'
    if (!$active) { continue }
    $serverId = [int]$active.Matches[0].Groups[1].Value
    if ($serverId -ne $backend.Id -and
        (Get-CimInstance Win32_Process -Filter "ProcessId=$serverId").ParentProcessId -ne $backend.Id) { continue }
    if ((Test-Path -LiteralPath $log) -and
        (Select-String -LiteralPath $log -Quiet -Pattern "INFO\s+$serverId\s+.*Verified job_tracker_db")) {
        $health = Invoke-RestMethod 'http://127.0.0.1:8092/api/health' -TimeoutSec 10
        if ($health.database -eq 'job_tracker_db' -and $health.status -eq 'UP') {
            Write-Host 'Verified 4 tables, 4 primary keys and 4 foreign keys.'
            Write-Host 'http://127.0.0.1:8092/api/health'
            return
        }
    }
}
throw "Startup verification timed out. Check $log locally."
