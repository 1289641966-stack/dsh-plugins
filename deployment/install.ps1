param([ValidateSet('desktop','web')][string]$ProfileName='desktop')
$ErrorActionPreference='Stop'
$cli=if ($env:DSH_CLI) { $env:DSH_CLI } else { 'dsh' }
$base=if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $HOME '.dsh' }
$root=Join-Path $base "profiles/$ProfileName/node_modules/@local"
$expected=@{}
$bundles=foreach ($line in Get-Content -LiteralPath (Join-Path $PSScriptRoot 'SHA256SUMS')) {
  if($line -cnotmatch '^([a-f0-9]{64})  packages/local-(dsh-[a-z-]+)-(\d+\.\d+\.\d+)\.tgz$'){throw 'Malformed checksum manifest'}
  $hash,$id,$version=$Matches[1],$Matches[2],$Matches[3]
  if($expected.ContainsKey($id)){throw "Duplicate $id"}
  $expected[$id]=$version
  $folder=Join-Path $root $id
  if ((Test-Path -LiteralPath $folder) -and ((Get-Item -LiteralPath $folder).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Linked plugin $id. See migration instructions."}
  $file=Join-Path $PSScriptRoot "packages/local-$id-$version.tgz"
  if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash -ne $hash) { throw "Checksum mismatch $id" }
  $file
}
if ($expected.Count -ne 8) { throw 'Expected eight packages' }
& $cli plugin --profile $ProfileName add --offline --ignore-scripts @bundles
if ($LASTEXITCODE -ne 0) {exit $LASTEXITCODE}
foreach($id in $expected.Keys){
  $info=Get-Content -LiteralPath (Join-Path $root "$id/package.json") -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($info.version -ne $expected[$id]){throw "Version mismatch $id"}
}
Write-Output '8 installed versions verified'
