# One-click install of the Spark's local coder (Qwen3.8-Flash-Next + OpenCode + the local-coder kit)
# on Windows, with the server reachable: double-click install-windows.cmd from http://your-server/kit/ .
# That downloads the kit bundle, unpacks it into a temporary folder and runs this file from there with
# powershell -File; this file then copies the kit to %USERPROFILE%\local-coder-kit. Run from an
# existing %USERPROFILE%\local-coder-kit, it reinstalls that folder.
#
# Installs (winget asks for permission where an installer needs it): Git for Windows (OpenCode runs
# shell commands in Git Bash), Node.js LTS, uv, OpenCode (the version the Spark serves), the kit (rules,
# skills, plugin, web search, the spark-code launcher), Chromium for the screenshot critic, and the
# opencode VS Code extension with its terminal settings. Rerunning it updates everything; replaced
# files are kept as *.bak-<timestamp>. Plain ASCII and Windows PowerShell 5.1 syntax on purpose.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
# Tools print UTF-8 (Playwright's download bar); the console's legacy code page garbles it.
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$Endpoint = 'http://your-server:8000/v1'
if ($env:ENDPOINT) { $Endpoint = $env:ENDPOINT }
$Searx = 'http://your-server:8080'
if ($env:SEARXNG_URL) { $Searx = $env:SEARXNG_URL }
$OpencodeVersion = '1.18.35'
$Kit = Join-Path $HOME 'local-coder-kit'
$Bin = Join-Path $HOME '.local\bin'
$OcDir = Join-Path $HOME '.config\opencode'
$SkillsDir = Join-Path $HOME '.agents\skills'
$Stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$Utf8 = New-Object System.Text.UTF8Encoding $false

function Step($msg) { Write-Host ''; Write-Host "== $msg" -ForegroundColor Cyan }
function WriteText($path, $text) { [System.IO.File]::WriteAllText($path, $text, $Utf8) }
function Backup($path) {
  if (Test-Path $path) {
    $leaf = Split-Path $path -Leaf
    Rename-Item $path "$leaf.bak-$Stamp"
  }
}
function RefreshPath {
  $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
  $user = [Environment]::GetEnvironmentVariable('Path', 'User')
  $env:Path = "$Bin;$machine;$user"
}
function Have($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Need($cmd, $wingetId, $label) {
  if (Have $cmd) { return }
  if (-not (Have 'winget.exe')) { throw "$label is missing and winget is not available. Install $label, then run this again." }
  Step "installing $label"
  & winget.exe install --id $wingetId -e --silent --accept-package-agreements --accept-source-agreements | Out-Host
  RefreshPath
  if (-not (Have $cmd)) { throw "$label was installed but is not on PATH yet. Open a new PowerShell window and run this again." }
}

Step 'checking the Spark'
try { Invoke-RestMethod "$Endpoint/models" -TimeoutSec 5 | Out-Null }
catch { throw "The Spark's model did not answer at $Endpoint. Check the connection to the server and run this again." }

New-Item -ItemType Directory -Force -Path $Bin | Out-Null
RefreshPath
Need 'git.exe' 'Git.Git' 'Git for Windows'
Need 'node.exe' 'OpenJS.NodeJS.LTS' 'Node.js'
Need 'uv.exe' 'astral-sh.uv' 'uv'

# npm, npx, opencode and code are called through their .cmd shims: the .ps1 shims are blocked under
# PowerShell's default execution policy.
Step "installing OpenCode $OpencodeVersion"
& npm.cmd install -g "opencode-ai@$OpencodeVersion" --no-fund --no-audit --loglevel=error | Out-Host
RefreshPath
$npmBin = Join-Path $env:APPDATA 'npm'
if (-not (Have 'opencode.cmd')) { $env:Path = "$npmBin;$env:Path" }
Write-Host ("OpenCode " + (& opencode.cmd --version))

# VS Code's opencode extension types `opencode` into a PowerShell terminal, which picks npm's
# opencode.ps1 shim, and Windows' default execution policy (Restricted) blocks every script.
# RemoteSigned for this user runs local scripts and still refuses unsigned downloaded ones.
if ((Get-ExecutionPolicy) -eq 'Restricted') {
  try {
    Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
    Write-Host 'PowerShell execution policy for this user: RemoteSigned (so opencode starts in VS Code terminals)'
  } catch {
    Write-Host 'A group policy keeps PowerShell scripts blocked: in VS Code, choose Command Prompt or Git Bash as the default terminal profile.'
  }
}

# The kit is the folder this file was unpacked with. It is copied to %USERPROFILE%\local-coder-kit
# (the previous copy kept as a backup) unless it already is that folder.
if (-not ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot 'kit\opencode.json.template')))) {
  throw 'Run install-windows.cmd from http://your-server/kit/ : this file needs the kit folder next to it.'
}
$here = (Resolve-Path $PSScriptRoot).Path
if ($here.TrimEnd('\') -ne $Kit.TrimEnd('\')) {
  Step 'copying the kit'
  if (Test-Path $Kit) { Rename-Item $Kit "local-coder-kit.bak-$Stamp"; Write-Host "previous kit kept as $Kit.bak-$Stamp" }
  Copy-Item $here $Kit -Recurse
  $here = $Kit
}

Step 'installing the kit'
$model = @{}
Get-Content (Join-Path $here 'kit\model.env') | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } |
  ForEach-Object { $model[$Matches[1]] = $Matches[2].Trim('"') }
New-Item -ItemType Directory -Force -Path (Join-Path $OcDir 'plugins'), $SkillsDir | Out-Null
$json = [System.IO.File]::ReadAllText((Join-Path $here 'kit\opencode.json.template'))
$json = $json.Replace('{{ENDPOINT}}', $Endpoint).Replace('{{SEARXNG_URL}}', $Searx)
$json = $json.Replace('{{CONTEXT}}', $model.CONTEXT).Replace('{{TEMPERATURE}}', $model.TEMPERATURE).Replace('{{TOP_P}}', $model.TOP_P)
Backup (Join-Path $OcDir 'opencode.json'); WriteText (Join-Path $OcDir 'opencode.json') $json
Backup (Join-Path $OcDir 'AGENTS.md'); Copy-Item (Join-Path $here 'kit\AGENTS.md') (Join-Path $OcDir 'AGENTS.md')
$plugin = Join-Path $OcDir 'plugins\visual-supervisor.js'
Backup $plugin; Copy-Item (Join-Path $here 'kit\plugins\visual-supervisor.js') $plugin

# Replaced skills go to a sibling folder: a backup left inside skills\ would load as a second skill.
$skillsBackup = Join-Path (Split-Path $SkillsDir -Parent) "skills-backup-$Stamp"
Get-ChildItem (Join-Path $here 'kit\skills') -Directory | ForEach-Object {
  $target = Join-Path $SkillsDir $_.Name
  if (Test-Path $target) {
    New-Item -ItemType Directory -Force -Path $skillsBackup | Out-Null
    Move-Item $target (Join-Path $skillsBackup $_.Name)
  }
  Copy-Item $_.FullName $target -Recurse
}
# Skill scripts run through uv's Python: python3 does not exist on Windows and python may be the
# Microsoft Store placeholder.
$skillsFwd = $SkillsDir.Replace('\', '/')
Get-ChildItem $SkillsDir -Recurse -Filter SKILL.md | ForEach-Object {
  $t = [System.IO.File]::ReadAllText($_.FullName)
  $n = $t.Replace('{{SKILLS_DIR}}', $skillsFwd).Replace('python3 ', 'uv run python ')
  if ($n -ne $t) { WriteText $_.FullName $n }
}

# look and pick (the screenshot critic the plugin calls) and spark-code: OpenCode with the
# environment the Spark's agent server runs with, so the kit behaves as it was benchmarked.
$tools = Join-Path $here 'tools'
foreach ($tool in 'look', 'pick') {
  WriteText (Join-Path $Bin "$tool.cmd") "@uv run --quiet --script `"$tools\$tool`" %*`r`n"
}
$launcher = "@echo off`r`n" +
  "set OPENCODE_DISABLE_CLAUDE_CODE=1`r`n" +
  "set VISUAL_SUPERVISOR_TARGET=9`r`n" +
  "set VISUAL_SUPERVISOR_PLAN_EFFORT=xhigh`r`n" +
  "if not defined LOOK_ENDPOINT set LOOK_ENDPOINT=$Endpoint`r`n" +
  "call opencode.cmd %*`r`n"
WriteText (Join-Path $Bin 'spark-code.cmd') $launcher
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (-not $userPath) { $userPath = '' }
if (($userPath -split ';') -notcontains $Bin) {
  [Environment]::SetEnvironmentVariable('Path', (($userPath.TrimEnd(';') + ";$Bin").TrimStart(';')), 'User')
}
Write-Host "installed: $OcDir, $((Get-ChildItem (Join-Path $here 'kit\skills') -Directory).Count) skills in $SkillsDir, spark-code in $Bin"

Step 'fetching the web-search server'
$env:SEARXNG_URL = $Searx
$empty = Join-Path $env:TEMP "empty-$Stamp.txt"
WriteText $empty ''
$p = Start-Process -FilePath 'npx.cmd' -ArgumentList '-y', 'mcp-searxng@2.5.1' -RedirectStandardInput $empty `
  -NoNewWindow -PassThru
if ($p.WaitForExit(180000)) { Write-Host "web search ready (SearXNG at $Searx)" }
else { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue; Write-Host 'web search will finish installing on first use' }
Remove-Item $empty -ErrorAction SilentlyContinue

Step 'installing Chromium for the screenshot critic'
& uv.exe run --quiet --with playwright==1.62.0 playwright install chromium | Out-Host
if ($LASTEXITCODE -eq 0) { Write-Host 'Chromium ready' } else { Write-Host 'Chromium could not be installed; the screenshot critic stays off until it is.' }

Step 'VS Code'
$code = $null
foreach ($c in @((Get-Command code.cmd -ErrorAction SilentlyContinue).Source,
                 (Join-Path $env:LOCALAPPDATA 'Programs\Microsoft VS Code\bin\code.cmd'),
                 (Join-Path $env:ProgramFiles 'Microsoft VS Code\bin\code.cmd'))) {
  if ($c -and (Test-Path $c)) { $code = $c; break }
}
if (-not $code) {
  Write-Host 'VS Code not found; install it and run this again to connect it.'
} else {
  & $code --install-extension sst-dev.opencode --force | Out-Null
  Write-Host 'opencode extension installed'
  $env_ = [ordered]@{
    OPENCODE_DISABLE_CLAUDE_CODE = '1'; VISUAL_SUPERVISOR_TARGET = '9'; VISUAL_SUPERVISOR_PLAN_EFFORT = 'xhigh'
    LOOK_ENDPOINT = $Endpoint; PATH = '${env:USERPROFILE}\.local\bin;${env:APPDATA}\npm;${env:PATH}'
  }
  $settings = Join-Path $env:APPDATA 'Code\User\settings.json'
  New-Item -ItemType Directory -Force -Path (Split-Path $settings -Parent) | Out-Null
  $obj = $null
  $raw = ''
  if (Test-Path $settings) { $raw = [System.IO.File]::ReadAllText($settings) }
  if ($raw.Trim()) {
    try { $obj = $raw | ConvertFrom-Json } catch { $obj = $null }
  } else {
    $obj = New-Object PSObject
  }
  $key = 'terminal.integrated.env.windows'
  if ($null -eq $obj) {
    Write-Host "$settings has comments, so it was left alone. Add this to it:"
    Write-Host ("  `"$key`": " + (New-Object PSObject -Property $env_ | ConvertTo-Json -Compress))
  } else {
    if ($raw.Trim()) { Copy-Item $settings "$settings.bak-$Stamp" }
    $cur = $obj.$key
    $merged = [ordered]@{}
    if ($cur) { $cur.PSObject.Properties | ForEach-Object { $merged[$_.Name] = $_.Value } }
    foreach ($k in $env_.Keys) { $merged[$k] = $env_[$k] }
    $obj | Add-Member -NotePropertyName $key -NotePropertyValue (New-Object PSObject -Property $merged) -Force
    WriteText $settings ($obj | ConvertTo-Json -Depth 20)
    Write-Host "terminal settings written to $settings"
  }
}

Step 'checking the agent'
$check = Join-Path $env:TEMP "spark-code-check-$Stamp"
New-Item -ItemType Directory -Force -Path $check | Out-Null
Push-Location $check
# OpenCode writes its progress to stderr, and Windows PowerShell turns every redirected stderr line
# into an error, which 'Stop' makes fatal: keep only stdout lines here.
$ErrorActionPreference = 'Continue'
$answer = & (Join-Path $Bin 'spark-code.cmd') run 'Reply with the single word: ready' 2>&1 |
  Where-Object { $_ -isnot [System.Management.Automation.ErrorRecord] -and "$_".Trim() } | Select-Object -Last 1
$ErrorActionPreference = 'Stop'
Pop-Location
Remove-Item $check -Recurse -Force -ErrorAction SilentlyContinue
if ($answer) { Write-Host "agent says: $answer" } else { Write-Host 'no answer yet: open a new terminal and run spark-code' }

Write-Host ''
Write-Host 'Done. Open a NEW terminal, go to a project folder and run:  spark-code' -ForegroundColor Green
Write-Host 'In VS Code: open the folder, press Ctrl+Esc; Ctrl+Alt+K adds the current file.' -ForegroundColor Green
