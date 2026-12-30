# The builder embeds only approved deltas. Never take write paths from a local backup.
param([Parameter(Mandatory=$true)][ValidateSet('Install','Rollback')][string]$Action)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2.0
$plan = @'
@@PLAN@@
'@ | ConvertFrom-Json
$root = [IO.Directory]::GetParent($PSScriptRoot).FullName
$payload = Join-Path $PSScriptRoot 'Payload'
$backup = Join-Path $PSScriptRoot 'Backup'
$verifier = 'WorldMapper.exe'
if ([IO.Path]::DirectorySeparatorChar -eq '/') { $verifier = 'WorldMapper' }

function Hash-Of($path) {
    if ([IO.Directory]::Exists($path)) { throw "Expected a file, found a directory at $path" }
    if (![IO.File]::Exists($path)) { return $null }
    return (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
}

function Check-File($path, $want) {
    $actual = Hash-Of $path
    if ($null -eq $want -and $null -ne $actual) { throw "Unrecognized file already exists at $path" }
    if ($null -ne $want -and $null -eq $actual) { throw "Missing file at $path" }
    if ($actual -ne $want) { throw "File changed at $path. Expected $want, found $actual." }
}

function Check-Game($expected) {
    Check-File (Join-Path $root 'SHA256SUMS') $expected
    $exe = Join-Path $root $verifier
    $pin = $plan.verifiers.$verifier
    if ($verifier -eq 'WorldMapper' -and $expected -ne $plan.target) {
        # The reviewed rollback table pins the launcher for this exact inventory.
        $version = Find-State $root
        foreach ($entry in $version.changes) {
            if ($entry.path -ceq $verifier) { $pin = $entry.before }
        }
    }
    Check-File $exe $pin
    Write-Host 'Checking game files and art aliases. This may take a minute.'
    & $exe --verify
    if ($LASTEXITCODE -ne 0) { throw 'Game verification failed. Check the file named above.' }
}

function Find-State($directory) {
    $inventory = Join-Path $directory 'SHA256SUMS'
    $hash = Hash-Of $inventory
    if (!$hash) { throw "Missing $inventory. Place the complete extracted folder beside M01.cmd." }
    foreach ($state in $plan.states) {
        if ($state.inventory -eq $hash) { return $state }
    }
    throw "Unsupported or modified inventory at $inventory ($hash). Only corrected M01 and its VC01 releases are supported."
}

function Check-Path($directory, $relative) {
    foreach ($piece in $relative.Split('/')) {
        $directory = Join-Path $directory $piece
        if ((Test-Path -LiteralPath $directory) -and
            ([IO.File]::GetAttributes($directory) -band [IO.FileAttributes]::ReparsePoint)) {
            throw "Refusing a linked path at $directory"
        }
    }
}

function Backup-Manifest($state) {
    $rows = @('VC01 rollback', $state.name, "From $($state.inventory)", "To $($plan.target)")
    foreach ($item in $state.changes) {
        $old = if ($item.before) { $item.before } else { 'NEW' }
        $rows += "$old $($item.after) $($item.path)"
    }
    return ($rows -join [Environment]::NewLine)
}

function Check-Backup($directory, $state) {
    $manifest = Join-Path $directory 'Rollback.txt'
    if ([IO.File]::ReadAllText($manifest) -cne (Backup-Manifest $state)) {
        throw "Rollback record does not match the approved release at $manifest"
    }
    foreach ($item in $state.changes) {
        Check-Path $directory $item.path
        Check-File (Join-Path $directory $item.path) $item.before
    }
}

function Save-Backup($state) {
    $staging = Join-Path $PSScriptRoot ('Preparing-' + [guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($staging)
    foreach ($item in $state.changes) {
        $source = Join-Path $root $item.path
        Check-File $source $item.before
        if ($item.before) {
            $dest = Join-Path $staging $item.path
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
            [IO.File]::Copy($source, $dest)
        }
    }
    [IO.File]::WriteAllText((Join-Path $staging 'Rollback.txt'), (Backup-Manifest $state))
    Check-Backup $staging $state
    [IO.Directory]::Move($staging, $backup)
}

# Publish one verified sibling at a time, with the inventory last.
function Write-Entry($item, $forward) {
    $target = Join-Path $root $item.path
    $from = $item.before
    $to = $item.after
    $source = Join-Path $payload $item.path
    if (!$forward) {
        $from = $item.after
        $to = $item.before
        $source = Join-Path $backup $item.path
    }
    Check-Path $root $item.path
    Check-File $target $from
    if (!$to) {
        # Only a previously absent, still byte-identical addition may be removed.
        [IO.File]::Delete($target)
        return
    }
    # A new bank can introduce a directory absent on every earlier release.
    # Check the approved path again after creating its parent.
    $parent = [IO.Path]::GetDirectoryName($target)
    if (![IO.Directory]::Exists($parent)) {
        [void][IO.Directory]::CreateDirectory($parent)
        Check-Path $root $item.path
    }
    $temp = Join-Path $parent ([IO.Path]::GetRandomFileName())
    [IO.File]::Copy($source, $temp)
    try {
        Check-File $temp $to
        if ($verifier -eq 'WorldMapper' -and $item.path -ceq $verifier) {
            [IO.File]::SetUnixFileMode($temp, [IO.File]::GetUnixFileMode($target))
        }
        Check-File $target $from
        if ($from) {
            [IO.File]::Replace($temp, $target, [System.Management.Automation.Language.NullString]::Value)
        } else {
            [IO.File]::Move($temp, $target)
        }
    } finally {
        if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) }
    }
}

function Run-Update {
    if (![IO.File]::Exists((Join-Path $root 'M01.cmd'))) {
        throw 'M01.cmd was not found. Put the entire extracted folder directly beside it.'
    }
    $state = Find-State $root
    Write-Host "Detected $($state.name)."
    Check-Game $state.inventory
    $install = $Action -eq 'Install'
    if ($state.inventory -eq $plan.target) {
        if ($install) { Write-Host 'Already current, including the Annex. Nothing changed.'; return }
        if (!(Test-Path -LiteralPath $backup)) {
            Write-Host 'No changes to undo in this folder. This copy has no cumulative backup.'
            return
        }
        Check-Path $PSScriptRoot 'Backup'
        $state = Find-State $backup
        if ($state.inventory -eq $plan.target) { throw 'Invalid rollback origin.' }
        Check-Backup $backup $state
    } elseif (!$install) {
        Write-Host 'The cumulative update is not installed. Nothing changed.'
        return
    } elseif (Test-Path -LiteralPath $backup) {
        throw 'An existing Backup must be preserved. Use a fresh extraction before reinstalling.'
    }

    foreach ($file in $plan.payload.PSObject.Properties) {
        Check-Path $payload $file.Name
        Check-File (Join-Path $payload $file.Name) $file.Value
    }
    foreach ($item in $state.changes) {
        Check-Path $root $item.path
        if ($install) { Check-File (Join-Path $root $item.path) $item.before }
    }

    $start = $plan.target
    $finish = $state.inventory
    $question = "Restore $($state.name)"
    if ($install) {
        $start = $state.inventory
        $finish = $plan.target
        $question = "Back up $($state.name) and install VC01-P02B Complete"
    }
    Write-Host 'Close the game and stop the local server before proceeding.'
    if ((Read-Host "$question (Y/N)") -ne 'Y') { Write-Host 'Cancelled. Nothing changed.'; return }
    if ($install) { Save-Backup $state }
    $written = @()
    try {
        foreach ($item in $state.changes) {
            Write-Entry $item $install
            $written += $item
        }
        Check-Game $finish
    } catch {
        $problem = $_.Exception.Message
        $issues = @()
        foreach ($item in $written) {
            try { Write-Entry $item (!$install) } catch { $issues += $_.Exception.Message }
        }
        try { Check-Game $start } catch { $issues += $_.Exception.Message }
        if ($issues.Count) {
            throw "$problem Recovery incomplete. Do not launch. Keep $backup. $($issues -join ' ')"
        }
        throw "$problem Restored and verified the starting files. Keep the backup."
    }
    if (!$install) {
        $archive = Join-Path $PSScriptRoot ('Restored-' + [guid]::NewGuid().ToString('N'))
        try { [IO.Directory]::Move($backup, $archive) } catch { Write-Warning 'Restored. Keep the existing Backup folder.' }
    }
    Write-Host "$Action verified. Start M01.cmd and press Ctrl+F5 if needed."
}

try {
    Run-Update
    exit 0
} catch {
    Write-Host ("Stopped. " + $_.Exception.Message) -ForegroundColor Red
    exit 1
}
