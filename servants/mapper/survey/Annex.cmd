@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0.." || exit /b 1
if not exist "VC01-P02B\Backup\SHA256SUMS" goto wrong
if not exist "WorldMapper.exe" goto wrong
echo Close M01 and its server before changing the Annex.
echo Run once after Install.cmd. Run again to undo before Rollback.cmd.
powershell.exe -NoProfile -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$root=(Get-Location).Path;" ^
  "$code=Join-Path $root 'servants\engine\modules.js'; $list=Join-Path $root 'SHA256SUMS';" ^
  "$backup=Join-Path $root 'VC01-P02B\Backup\Annex';" ^
  "$old='d13b07b54b6615be3cb13191288b1cfa8831f372fe7a6725fa198dadc84b38d2';" ^
  "$new='0059f7cad10346c8aa1a0280f2cdea38d691b1435145bc1909038f32f591e15f';" ^
  "$base='674c4e2565a477a7481aa6bc5196ebfc42df14e34c41026b9984b3ac344a858d';" ^
  "$patched='8d06cbae84d95c26e994e325d7c95cf2eb5968beae6f868274f2481b32275b29';" ^
  "function Digest($path){(Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash};" ^
  "function CheckFiles { & .\WorldMapper.exe --verify; if($LASTEXITCODE -ne 0){throw 'Installation failed verification'} };" ^
  "$undo=(Digest $list) -eq $patched;" ^
  "if($undo){$action='Restore the previous Annex'; $target=$old; $inventory=$base; if((Digest $code) -ne $new){throw 'Modified engine'}}" ^
  "else{$action='Enable Annex scenery'; $target=$new; $inventory=$patched; if((Digest $list) -ne $base -or (Digest $code) -ne $old){throw 'Expected an intact VC01-P02B installation'}};" ^
  "CheckFiles; if((Read-Host ($action+'? Type Y to proceed')) -ne 'Y'){exit 1};" ^
  "$savedCode=Join-Path $backup 'modules.js'; $savedList=Join-Path $backup 'SHA256SUMS';" ^
  "if(!(Test-Path -LiteralPath $backup)){if($undo){throw 'Missing backup'}; [void][IO.Directory]::CreateDirectory($backup); [IO.File]::Copy($code,$savedCode); [IO.File]::Copy($list,$savedList)};" ^
  "if((Digest $savedCode) -ne $old -or (Digest $savedList) -ne $base){throw 'Invalid backup'};" ^
  "$body=[IO.File]::ReadAllText($savedCode); $rows=[IO.File]::ReadAllText($savedList);" ^
  "if(!$undo){" ^
  "$from=' annexList.sort((a,b)=>a.y-b.y).forEach(v=>v.draw());';" ^
  "$to=@(' // The Mapper plate is just the floor. The old painted Annex'," ^
  "' // already contains scenery and continues to use actor-only sorting.'," ^
  "' const annex=window.SERVANTS_ZONES?.processingAnnex?.mapper;'," ^
  "' if(annex){'," ^
  "'   annex.enqueue(annexList,ctx,player,dt);'," ^
  "'   annex.sort(annexList);'," ^
  "' }else annexList.sort((a,b)=>a.y-b.y);'," ^
  "' annexList.forEach(v=>v.draw());') -join [char]10;" ^
  "$body=$body.Replace($from,$to); $rows=$rows.Replace($old,$new)};" ^
  "$encoding=New-Object System.Text.UTF8Encoding($false);" ^
  "function CheckText($s,$expected){$h=[Security.Cryptography.SHA256]::Create(); try{if(([BitConverter]::ToString($h.ComputeHash($encoding.GetBytes($s)))).Replace('-','') -ne $expected){throw 'Patch text mismatch'}}finally{$h.Dispose()}};" ^
  "CheckText $body $target; CheckText $rows $inventory;" ^
  "$previous=[IO.File]::ReadAllBytes($code); $prior=[IO.File]::ReadAllBytes($list);" ^
  "try{[IO.File]::WriteAllText($code,$body,$encoding); [IO.File]::WriteAllText($list,$rows,$encoding); CheckFiles}" ^
  "catch{[IO.File]::WriteAllBytes($code,$previous); [IO.File]::WriteAllBytes($list,$prior); throw};" ^
  "Write-Host ($action+' - verified. Restart M01.cmd and press Ctrl+F5.')"
if errorlevel 1 goto wrong
popd
pause
exit /b 0
:wrong
echo Stopped. Put Annex.cmd beside Install.cmd after installing VC01-P02B.
popd
pause
exit /b 1
