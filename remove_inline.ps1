$lines = Get-Content 'index.html'
$new = @($lines[0..382]) + @($lines[602..($lines.Count-1)])
$new | Set-Content 'index.html' -Encoding UTF8
Write-Host 'done'
