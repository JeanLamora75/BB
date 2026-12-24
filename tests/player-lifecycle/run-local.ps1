# Local BB acceptance suite. Stop the game and Data Studio before running.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Push-Location $root
try {
    $psql = Join-Path $root 'pgsql/bin/psql.exe'
    if (!(Test-Path $psql)) { throw 'Local psql.exe missing' }
    $tests = @(Get-ChildItem 'tests/player-lifecycle' -Filter '*.test.mjs' -File | Sort-Object Name | ForEach-Object { $_.FullName })
    if ($tests.Count -eq 0) { throw 'No JavaScript tests found' }
    & node --test @tests
    if ($LASTEXITCODE -ne 0) { throw 'JavaScript tests failed' }
    $sqlTests = @('integrity-audit.sql','permissions-audit.sql','career-integration.sql','payroll-integration.sql','recruitment-career-integration.sql')
    foreach ($test in $sqlTests) {
        Write-Host "[BB] $test"
        & $psql -X -h 127.0.0.1 -p 55433 -U bb_owner -d bb -v ON_ERROR_STOP=1 -f (Join-Path $PSScriptRoot $test)
        if ($LASTEXITCODE -ne 0) { throw "SQL test failed: $test" }
    }
    Write-Host '[BB] All selected local tests passed.'
} finally {
    Pop-Location
}
