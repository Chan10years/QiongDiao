$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot '../public/fonts'
New-Item -ItemType Directory -Force -Path "$root/douyin", "$root/noto-sans-sc" | Out-Null
Invoke-WebRequest 'https://raw.githubusercontent.com/bytedance/fonts/main/DouyinSans/DouyinSansBold.ttf' -OutFile "$root/douyin/DouyinSansBold.ttf"
Invoke-WebRequest 'https://raw.githubusercontent.com/bytedance/fonts/main/DouyinSans/OFL.txt' -OutFile "$root/douyin/OFL.txt"
Invoke-WebRequest 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/OFL.txt' -OutFile "$root/noto-sans-sc/OFL.txt"
$agent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
$css = (Invoke-WebRequest 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400..700&display=swap' -UserAgent $agent).Content
# Preserve the official unicode ranges so the browser fetches only required glyph subsets.
$urls = [regex]::Matches($css, 'https://fonts\.gstatic\.com/[^)]+') | ForEach-Object Value | Sort-Object -Unique
if ($urls.Count -lt 2 -or $css -notmatch 'woff2') { throw 'Expected Unicode-subset WOFF2 response.' }
foreach ($url in $urls) {
  $name = ([uri]$url).Segments[-1]
  Invoke-WebRequest $url -OutFile "$root/noto-sans-sc/$name"
  $css = $css.Replace($url, "/fonts/noto-sans-sc/$name")
}
[System.IO.File]::WriteAllText((Join-Path $root 'noto-sans-sc/font.css'), $css)
Write-Output "Downloaded Douyin Sans and $($urls.Count) Noto Sans SC subsets."
