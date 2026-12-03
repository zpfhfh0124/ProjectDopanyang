param(
    [Parameter(Mandatory)]
    [ValidateSet('Claude', 'Codex', 'Status')]
    [string] $Mode
)

$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $project

function Test-ProjectPath([string] $Candidate) {
    if ($Candidate -notmatch '^(?:[A-Za-z]:[\\/]|\\\\)') { return $false }
    try {
        return [IO.Path]::GetFullPath($Candidate).TrimEnd('\', '/') -eq $project.TrimEnd('\', '/')
    } catch { return $false }
}

function Get-ClaudeDesktopCandidates {
    if (-not $env:LOCALAPPDATA) { return }

    $desktopRoot = Join-Path $env:LOCALAPPDATA 'Claude-Data'
    $indexes = foreach ($profile in Get-ChildItem -LiteralPath $desktopRoot -Directory -ErrorAction SilentlyContinue) {
        $sessionRoot = Join-Path $profile.FullName 'local-agent-mode-sessions'
        Get-ChildItem -LiteralPath $sessionRoot -File -Recurse -Filter 'remote-session-spaces.json' -ErrorAction SilentlyContinue
    }

    $seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    foreach ($index in $indexes | Sort-Object LastWriteTimeUtc -Descending) {
        try {
            $mapping = Get-Content -LiteralPath $index.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
        } catch {
            continue
        }

        foreach ($entry in $mapping.entries) {
            $id = $entry.sessionId
            if ($id -isnot [string] -or $id -cnotmatch '^session_[A-Za-z0-9]{1,128}\z') { continue }

            $linkedFolders = @($entry.folders | Where-Object { $_ -is [string] -and (Test-ProjectPath $_) })
            if ($linkedFolders.Count -gt 0 -and $seen.Add($id)) {
                [pscustomobject]@{
                    SessionId = $id
                    IndexPath = $index.FullName
                }
            }
        }
    }
}

function Get-SessionEvidence($File, [string] $Agent) {
    $stream = $null
    $reader = $null
    try {
        $stream = [IO.File]::Open($File.FullName, 'Open', 'Read', 'ReadWrite, Delete')
        $reader = [IO.StreamReader]::new($stream)
        $lineNumber = 0
        $confirmed = $false
        $recent = [Collections.Generic.Queue[string]]::new()

        while ($null -ne ($line = $reader.ReadLine())) {
            $lineNumber++
            try { $record = ConvertFrom-Json -InputObject $line -ErrorAction Stop }
            catch { continue }

            $role = $null
            if ($Agent -eq 'Claude') {
                if ($record.cwd) {
                    if (-not (Test-ProjectPath $record.cwd)) { return }
                    $confirmed = $true
                }
                if ($record.type -in @('user', 'assistant') -and -not $record.isSidechain -and -not $record.isMeta) {
                    $hasText = $record.message.content -is [string] -or @($record.message.content | Where-Object type -eq 'text').Count -gt 0
                    if ($hasText) { $role = $record.type }
                }
            } else {
                if ($record.type -in @('session_meta', 'turn_context') -and $record.payload.cwd) {
                    if (-not (Test-ProjectPath $record.payload.cwd)) { return }
                    if ($record.type -eq 'session_meta') { $confirmed = $true }
                }
                if ($record.type -eq 'response_item' -and $record.payload.type -eq 'message' -and $record.payload.role -in @('user', 'assistant')) {
                    $role = $record.payload.role
                }
            }

            if ($role) {
                $recent.Enqueue(('{0} {1}' -f $lineNumber, $role))
                if ($recent.Count -gt 8) { [void] $recent.Dequeue() }
            }
        }

        if ($confirmed) {
            [pscustomobject]@{
                Path = $File.FullName
                Modified = $File.LastWriteTime.ToString('yyyy-MM-dd HH:mm:ss zzz')
                Messages = $recent -join ', '
            }
        }
    } catch [System.IO.IOException] {
        Write-Warning "$Agent session log could not be read."
    } catch [System.UnauthorizedAccessException] {
        Write-Warning "$Agent session log is not accessible."
    } finally {
        if ($reader) { $reader.Dispose() }
        elseif ($stream) { $stream.Dispose() }
    }
}

function Show-Sessions([string] $Agent) {
    if ($Agent -eq 'Claude') {
        $base = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $env:USERPROFILE '.claude' }
        $folder = Join-Path $base 'projects'
        $files = foreach ($bucket in Get-ChildItem -LiteralPath $folder -Directory -ErrorAction SilentlyContinue) {
            Get-ChildItem -LiteralPath $bucket.FullName -File -Filter '*.jsonl' -ErrorAction SilentlyContinue
        }
    } else {
        $base = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
        $folder = Join-Path $base 'sessions'
        $files = Get-ChildItem -LiteralPath $folder -File -Recurse -Filter 'rollout-*.jsonl' -ErrorAction SilentlyContinue
    }

    Write-Host ''
    Write-Host "$Agent project sessions ($folder)"
    $shown = 0
    foreach ($file in $files | Sort-Object LastWriteTimeUtc -Descending) {
        $session = Get-SessionEvidence $file $Agent
        if ($session) {
            Write-Host "  $($session.Modified)  $($session.Path)"
            Write-Host "    Recent message lines: $($session.Messages)"
            $shown++
            if ($shown -eq 3) { break }
        }
    }
    if ($shown -eq 0) { Write-Host '  No matching JSONL session found.' }
}

if ($Mode -eq 'Status') {
    [Console]::OutputEncoding = [Text.Encoding]::UTF8
    Write-Host "Project: $project"
    Write-Host 'Git status and diff summary'
    $git = Get-Command git -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($git) {
        & $git.Source --no-optional-locks status --short --branch
        if ($LASTEXITCODE -eq 0) {
            & $git.Source --no-pager diff --stat
            & $git.Source --no-pager diff --cached --stat
        } else {
            Write-Warning 'Git status failed. Review the Git error before continuing work.'
        }
    } else {
        Write-Warning 'Git was not found on PATH.'
    }

    Write-Host 'Handoff documents'
    foreach ($name in 'CONTEXT.md', 'CURRENT_TASK.md', 'PROGRESS.md', 'DECISIONS.md', 'HISTORY.md') {
        $item = Get-Item -LiteralPath (Join-Path $PSScriptRoot $name) -ErrorAction SilentlyContinue
        if ($item) { Write-Host ('  {0,-18} {1:yyyy-MM-dd HH:mm:ss}' -f $name, $item.LastWriteTime) }
        else { Write-Warning "Missing $name" }
    }
    $progress = Join-Path $PSScriptRoot 'PROGRESS.md'
    if (Test-Path -LiteralPath $progress -PathType Leaf) {
        Write-Host 'Latest recorded progress'
        Get-Content -LiteralPath $progress -Encoding UTF8
    }
    Show-Sessions 'Claude'
    Write-Host ''
    Write-Host 'Claude Desktop project thread candidates'
    $desktopCandidates = @(Get-ClaudeDesktopCandidates)
    if ($desktopCandidates.Count) {
        foreach ($candidate in $desktopCandidates) {
            Write-Host "  $($candidate.SessionId)  $($candidate.IndexPath)"
        }
        Write-Host '  Verify the project and latest activity in Claude Desktop. The index stores folder links.'
    } else {
        Write-Host '  No matching Desktop folder link found. Check the Claude Desktop project if recovery is needed.'
    }
    Show-Sessions 'Codex'
    exit 0
}

$cli = Get-Command $Mode.ToLowerInvariant() -CommandType Application, ExternalScript -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty Source
if (-not $cli -and $env:LOCALAPPDATA) {
    $installRoot = if ($Mode -eq 'Claude') { 'Claude-Data' } else { 'OpenAI\Codex\bin' }
    $exeName = "$($Mode.ToLowerInvariant()).exe"
    $cli = Get-ChildItem -LiteralPath (Join-Path $env:LOCALAPPDATA $installRoot) -Filter $exeName -File -Recurse -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $cli) {
    [Console]::Error.WriteLine("$Mode CLI was not found on PATH or in the local desktop installation.")
    exit 1
}

$prompt = 'Resume the existing project task using AGENTS.md or CLAUDE.md and the five .ai handoff documents. Check git status and staged and unstaged diffs before editing. If records are stale or work stopped unexpectedly, run handoff-status.bat, inspect only relevant matching session records using the line numbers it reports, and reconcile them with the files and tests. Never copy secrets or raw logs into shared notes. Preserve uncommitted work. Record recovered progress before editing. If the task is complete and no new request exists, report status and wait for instructions.'
if ($Mode -eq 'Codex') {
    $desktopCandidates = @(Get-ClaudeDesktopCandidates)
    $prompt += ' When Claude work is missing from JSONL or the task files, follow the Claude Desktop recovery steps in .ai/CONTEXT.md. Use the available Desktop UI to verify the project thread and its latest request, completed work, and interruption before editing. Folder links are leads and can be stale. If the thread is inaccessible and evidence is insufficient, ask only for the missing last request or thread excerpt.'
    if ($desktopCandidates.Count) {
        $ids = ($desktopCandidates | Select-Object -First 10 -ExpandProperty SessionId) -join ', '
        $prompt += " Claude Desktop folder-linked candidates: $ids."
    }
}
& $cli $prompt
exit $LASTEXITCODE
