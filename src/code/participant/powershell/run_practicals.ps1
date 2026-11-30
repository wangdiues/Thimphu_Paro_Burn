<#
.SYNOPSIS
  Alternative route: run the workshop R scripts from PowerShell, without RStudio.
  Not used in the workshop sessions; RStudio is the workshop environment.

.DESCRIPTION
  Runs the same files as RStudio (r_studio_run/*.R) with Rscript.exe, in order, and keeps a log.
    -Install      install the R packages first (needs internet; once per laptop)
    -Check        run only r_studio_run/00_check_project.R
    -Practical    which practicals to run: 1, 2, 3, 4 (default: all four); each runs its concept walk-through first
    -NoConcepts   skip the concept walk-throughs (r_studio_run/concepts-0N-*.R)
    -Rebuild      also repeat the full analysis (Block 03): about 15-30 min for practical 1
    -Rscript      full path to Rscript.exe if it is not found automatically

.EXAMPLE
  cd D:\forest_fire_thimphu_paro
  powershell -ExecutionPolicy Bypass -File .\powershell\run_practicals.ps1 -Install
  powershell -ExecutionPolicy Bypass -File .\powershell\run_practicals.ps1 -Check
  powershell -ExecutionPolicy Bypass -File .\powershell\run_practicals.ps1
  powershell -ExecutionPolicy Bypass -File .\powershell\run_practicals.ps1 -Practical 2,3
  powershell -ExecutionPolicy Bypass -File .\powershell\run_practicals.ps1 -Practical 1 -Rebuild
#>
param(
  [switch]$Install,
  [switch]$Check,
  [string[]]$Practical = @("1", "2", "3", "4"),
  [switch]$Rebuild,
  [switch]$NoConcepts,
  [string]$Rscript = ""
)
$ErrorActionPreference = "Stop"
# "-Practical 2,3" arrives as one string under "powershell -File": split on commas.
$Practical = @($Practical | ForEach-Object { $_ -split "," } | ForEach-Object { $_.Trim() } | Where-Object { $_ })

# The project folder is the parent of this script's folder, wherever the ZIP was extracted.
$Root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $Root "config\settings.json"))) {
  throw "Project files not found next to the powershell folder. Extract the whole ZIP and run this script from inside it."
}
Set-Location $Root

# Find Rscript.exe: PATH first, then the standard install folders (newest version first).
if (-not $Rscript) {
  $cmd = Get-Command Rscript -ErrorAction SilentlyContinue
  if ($cmd) { $Rscript = $cmd.Source }
  else {
    $found = Get-ChildItem "C:\Program Files\R\R-*\bin\Rscript.exe", "$env:LOCALAPPDATA\Programs\R\R-*\bin\Rscript.exe" -ErrorAction SilentlyContinue |
      Sort-Object FullName -Descending | Select-Object -First 1
    if ($found) { $Rscript = $found.FullName }
    else { throw "Rscript.exe not found. Install R from https://cran.r-project.org or pass -Rscript 'C:\Program Files\R\R-4.4.0\bin\Rscript.exe'." }
  }
}
Write-Host "Project folder : $Root"
Write-Host "Rscript        : $Rscript"
& $Rscript --version

New-Item -ItemType Directory -Force (Join-Path $Root "logs") | Out-Null
$Log = Join-Path $Root ("logs\powershell_run_{0}.txt" -f (Get-Date -Format "yyyyMMdd_HHmm"))
Write-Host "Log file       : $Log`n"

function Invoke-RFile([string]$File) {
  Write-Host "=== $File ===" -ForegroundColor Cyan
  $started = Get-Date
  # R writes messages to stderr; in Windows PowerShell 5.1 that must not count as an error.
  $ErrorActionPreference = "Continue"
  & $Rscript $File 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $Log -Append
  if ($LASTEXITCODE -ne 0) { throw "$File stopped with an error (exit code $LASTEXITCODE). See $Log" }
  Write-Host ("Finished {0} in {1:N1} min`n" -f $File, ((Get-Date) - $started).TotalMinutes) -ForegroundColor Green
}

if ($Install) { Invoke-RFile "r_studio_run\00_install_packages.R" }
Invoke-RFile "r_studio_run\00_check_project.R"
if ($Check) { return }

if ($Rebuild) { $env:FIRE_REBUILD = "1"; Write-Host "Rebuild on: Block 03 repeats the full analysis.`n" }
else { Remove-Item Env:FIRE_REBUILD -ErrorAction SilentlyContinue }

$Files = @{
  "1" = "r_studio_run\practical-01-severity.R"
  "2" = "r_studio_run\practical-02-recovery.R"
  "3" = "r_studio_run\practical-03-cbi-plan.R"
  "4" = "r_studio_run\practical-04-active-fire.R"
}
$Concepts = @{
  "1" = "r_studio_run\concepts-01-one-fire.R"
  "2" = "r_studio_run\concepts-02-trajectory.R"
  "3" = "r_studio_run\concepts-03-field.R"
  "4" = "r_studio_run\concepts-04-active-fire.R"
}
try {
  foreach ($p in $Practical) {
    if (-not $Files.ContainsKey($p)) { throw "Unknown practical '$p'. Use 1, 2, 3 or 4." }
    if (-not $NoConcepts) { Invoke-RFile $Concepts[$p] }
    Invoke-RFile $Files[$p]
  }
} finally {
  Remove-Item Env:FIRE_REBUILD -ErrorAction SilentlyContinue
}
Write-Host "Done. Your tables and figures are in $(Join-Path $Root 'teaching_outputs')" -ForegroundColor Green
