# Stamps a fresh cache-busting version (?v=YYYYMMDDHHmm) onto every local
# CSS/JS link in the site's HTML pages. Run this after changing any file in
# css/ or js/, before uploading:
#
#   powershell -ExecutionPolicy Bypass -File bump-assets.ps1
#
$stamp = Get-Date -Format "yyyyMMddHHmm"
$pages = @("index.html", "schedule\index.html", "shows\index.html", "about\index.html", "underwriting\index.html")
$utf8  = New-Object System.Text.UTF8Encoding($false)

foreach ($p in $pages) {
    $path = Join-Path $PSScriptRoot $p
    $t = [IO.File]::ReadAllText($path)
    # match href="/css/..." or src="/js/..." with or without an existing ?v=
    $t = [regex]::Replace($t, '((?:href|src)="/(?:css|js)/[^"?]+)(?:\?v=\d+)?"', ('$1?v=' + $stamp + '"'))
    [IO.File]::WriteAllText($path, $t, $utf8)
    Write-Host "stamped $p"
}
Write-Host "All asset links now ?v=$stamp"
