param([switch]$Benchmark, [switch]$BudgetSweep, [switch]$Asymmetric)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$out = Join-Path (Get-Location) 'validation-v2'
New-Item -ItemType Directory -Force -Path $out | Out-Null
function Invoke-Stage($name, [scriptblock]$command) {
    Write-Host "[V2] $name"
    & $command
    if ($LASTEXITCODE -ne 0) { throw "Echec $name (code $LASTEXITCODE)" }
}
Invoke-Stage 'Compilation' { pnpm run build *> (Join-Path $out 'build.txt') }
Invoke-Stage 'Tests V2' { node --test --test-reporter=spec tests/ai-v2-*.test.mjs *> (Join-Path $out 'tests-v2.txt') }
if ($BudgetSweep) {
    foreach ($budget in @(250, 500, 1000, 2000, 4000)) {
        Invoke-Stage "Budget $budget - reference 20 matchs" { node scripts/bb-ai-v2-benchmark.mjs 10 "--budget=$budget" > (Join-Path $out "budget-$budget-baseline.json") }
        Invoke-Stage "Budget $budget - tactiques 6 matchs" { node scripts/bb-ai-v2-benchmark.mjs 3 "--budget=$budget" '--tactics=off_axial,def_wall,off_spread,def_deep' > (Join-Path $out "budget-$budget-tactics.json") }
    }
}
if ($Asymmetric) {
    foreach ($pair in @('250,250','1000,250','250,1000','1000,1000')) {
        $tag = $pair.Replace(',', '-')
        Invoke-Stage "Asymetrique $pair - 20 matchs" { node scripts/bb-ai-v2-benchmark.mjs 10 "--budgets=$pair" > (Join-Path $out "asymmetric-$tag.json") }
    }
}
if ($Benchmark) {
    Invoke-Stage 'Reference sans tactique - 20 matchs' { node scripts/bb-ai-v2-benchmark.mjs 10 > (Join-Path $out 'baseline.json') }
    Invoke-Stage 'Comparaison V1/V2 - 24 matchs' { node scripts/bb-ai-v2-benchmark.mjs 3 --compare > (Join-Path $out 'comparison.json') }
    Invoke-Stage 'Tactiques - 6 matchs' { node scripts/bb-ai-v2-benchmark.mjs 3 '--tactics=off_axial,def_wall,off_spread,def_deep' > (Join-Path $out 'tactics.json') }
}
Write-Host "[V2] Terminé. Rapports : $out"
