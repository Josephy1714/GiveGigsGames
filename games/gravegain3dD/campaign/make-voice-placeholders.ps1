# Regenerates tiny compressed voice-audio placeholders for the 3dD campaign.
# Reads campaign/voice-script.json, writes one 8 kHz 8-bit mono WAV per cue into
# campaign/voice-placeholders/. Each tone's pitch comes from the cue's role base
# frequency (matches VOICE_ROLES in voices.js) with a text-hash wobble, so every
# file is distinct, valid, and a few KB. Placeholders only: the game ships the
# parametric synth in voices.js and needs no audio assets.
param(
  [string]$CampaignDir = (Split-Path -Parent $MyInvocation.MyCommand.Path)
)
$ErrorActionPreference = 'Stop'
$script = Get-Content (Join-Path $CampaignDir 'voice-script.json') -Raw | ConvertFrom-Json
$outDir = Join-Path $CampaignDir 'voice-placeholders'
New-Item -ItemType Directory $outDir -Force | Out-Null
$roleBase = @{}
foreach ($p in $script.roles.PSObject.Properties) { $roleBase[$p.Name] = [double]$p.Value }
$sampleRate = 8000
foreach ($cue in $script.cues) {
  $base = $roleBase[$cue.role]
  if (-not $base) { $base = 140 }
  $h = 0
  foreach ($ch in $cue.text.ToCharArray()) { $h = ($h * 31 + [int]$ch) % 1000 }
  $dur = [Math]::Min(1.2, 0.3 + $cue.text.Length * 0.008)
  $n = [int]($sampleRate * $dur)
  $freq = $base + ($h % 60) - 30
  $data = New-Object byte[] $n
  for ($i = 0; $i -lt $n; $i++) {
    $t = $i / $sampleRate
    $env = [Math]::Min(1.0, $i / ($sampleRate * 0.02)) * (1.0 - $i / $n)
    $s = [Math]::Sin(2 * [Math]::PI * $freq * $t) * $env
    $data[$i] = [byte](128 + [int]($s * 100))
  }
  $path = Join-Path $outDir $cue.file
  $fs = [System.IO.File]::Create($path)
  try {
    $bw = New-Object System.IO.BinaryWriter($fs)
    $bw.Write([char[]]'RIFF'); $bw.Write([int](36 + $n)); $bw.Write([char[]]'WAVE')
    $bw.Write([char[]]'fmt '); $bw.Write([int]16); $bw.Write([int16]1); $bw.Write([int16]1)
    $bw.Write([int]$sampleRate); $bw.Write([int]$sampleRate); $bw.Write([int16]1); $bw.Write([int16]8)
    $bw.Write([char[]]'data'); $bw.Write([int]$n); $bw.Write($data)
    $bw.Flush()
  } finally { $fs.Close() }
}
Write-Output ("wrote {0} placeholders to {1}" -f $script.cues.Count, $outDir)
