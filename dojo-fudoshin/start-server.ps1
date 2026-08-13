$root = "C:\Users\sanch\Documents\New OpenCode Project\dojo-fudoshin"
$port = 8080
$prefix = "http://localhost:$port/"
$validFiles = @('club','enseignants','horaires','palmares','photos','actualite','contact','inscription','dojo','info')

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "========================================="
Write-Host "  Serveur actif sur http://localhost:8080/"
Write-Host "  Site : http://localhost:8080/"
Write-Host "  Admin : http://localhost:8080/admin/"
Write-Host "  API : /api/save (POST) + /api/upload (POST)"
Write-Host "========================================="

$handlerScript = @'
param($ctx, $root, $validFiles)

$logFile = "C:\Users\sanch\AppData\Local\Temp\opencode\srv-handler.log"
try {
    $path0 = $ctx.Request.Url.LocalPath
    $m0 = $ctx.Request.HttpMethod
    [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') HANDLER START $m0 $path0`n")
} catch {}

function Send-Json($c, $obj, $status) {
    $json = $obj | ConvertTo-Json -Depth 10 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $c.Response.StatusCode = $status
    $c.Response.ContentType = "application/json; charset=utf-8"
    $c.Response.ContentLength64 = $bytes.Length
    $c.Response.Headers.Add("Access-Control-Allow-Origin", "*")
    $c.Response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    $c.Response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
    $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $c.Response.Close()
}

function Read-Body($c) {
    $length = [int]$c.Request.ContentLength64
    if ($length -le 0) { return "" }
    $buffer = New-Object byte[] $length
    $stream = $c.Request.InputStream
    $total = 0
    while ($total -lt $length) {
        $read = $stream.Read($buffer, $total, $length - $total)
        if ($read -le 0) { break }
        $total += $read
    }
    return [System.Text.Encoding]::UTF8.GetString($buffer)
}

function Write-DataFile($target, $content) {
    $tmp = Join-Path $env:TEMP ("srv_" + [guid]::NewGuid().ToString("N") + ".tmp")
    [System.IO.File]::WriteAllText($tmp, $content, [System.Text.UTF8Encoding]::new($false))
    cmd /c copy /y "`"$tmp`"" "`"$target`"" | Out-Null
    Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    return (Test-Path $target)
}

$path = $ctx.Request.Url.LocalPath

if ($ctx.Request.HttpMethod -eq 'OPTIONS') { Send-Json $ctx @{} 204; return }

if ($path -eq "/api/save" -and $ctx.Request.HttpMethod -eq 'POST') {
    try {
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: CL=$($ctx.Request.ContentLength64)`n")
        $body = Read-Body $ctx
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: body lu len=$($body.Length)`n")
        if ([string]::IsNullOrEmpty($body)) {
            Send-Json $ctx @{ ok = $false; message = "Corps de requête vide." } 400
            return
        }
        $body = $body.TrimStart([char]0xFEFF)
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: E1`n")
        $parsed = $body | ConvertFrom-Json
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: E2 file=$($parsed.file)`n")
        $fileName = $parsed.file
        $baseName = $fileName -replace '\.json$', ''
        if ($validFiles -notcontains $baseName) {
            Send-Json $ctx @{ ok = $false; message = "Nom de fichier non autorisé." } 400
            return
        }
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: E3 valide`n")
        $target = Join-Path $root "data\$fileName"
        $json = $parsed.data | ConvertTo-Json -Depth 20
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: E4 json ok`n")
        $ok = Write-DataFile $target $json
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: E5 écrit=$ok`n")
        if (-not $ok) { throw "Impossible d'écrire le fichier (accès refusé)." }
        Send-Json $ctx @{ ok = $true; message = "Fichier $fileName enregistré." } 200
        return
    } catch {
        [System.IO.File]::AppendAllText($logFile, "$(Get-Date -Format 'HH:mm:ss') SAVE: CATCH $($_.Exception.Message)`n")
        Send-Json $ctx @{ ok = $false; message = "Erreur : $($_.Exception.Message)" } 500
        return
    }
}

if ($path -eq "/api/upload" -and $ctx.Request.HttpMethod -eq 'POST') {
    try {
        $name = $ctx.Request.QueryString["name"]
        if ([string]::IsNullOrWhiteSpace($name)) {
            Send-Json $ctx @{ ok = $false; message = "Nom de fichier manquant (?name=...)." } 400
            return
        }
        $name = [System.IO.Path]::GetFileName($name)
        $uploadDir = Join-Path $root "assets\uploads"
        if (-not (Test-Path $uploadDir)) {
            New-Item -ItemType Directory -Path $uploadDir -Force | Out-Null
        }
        $target = Join-Path $uploadDir $name
        $ms = New-Object System.IO.MemoryStream
        $ctx.Request.InputStream.CopyTo($ms)
        $bytes = $ms.ToArray()
        $ms.Dispose()
        $tmp = Join-Path $env:TEMP ("srv_upload_" + [guid]::NewGuid().ToString("N") + ".tmp")
        [System.IO.File]::WriteAllBytes($tmp, $bytes)
        cmd /c copy /y "`"$tmp`"" "`"$target`"" | Out-Null
        Remove-Item $tmp -Force -ErrorAction SilentlyContinue
        if (-not (Test-Path $target)) { throw "Impossible d'écrire le fichier (accès refusé)." }
        Send-Json $ctx @{ ok = $true; path = "assets/uploads/$name" } 200
        return
    } catch {
        Send-Json $ctx @{ ok = $false; message = "Erreur : $($_.Exception.Message)" } 500
        return
    }
}

if ($path -eq "/") { $path = "/index.html" }

$filePath = Join-Path $root ($path.TrimStart('/') -replace '/', '\')
$filePath = $filePath.Replace('/', '\')

if ((Test-Path $filePath -PathType Container)) {
    $filePath = Join-Path $filePath "index.html"
}

if (Test-Path $filePath -PathType Leaf) {
    $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
    $mime = switch ($ext) {
        ".html" { "text/html; charset=utf-8" }
        ".css"  { "text/css; charset=utf-8" }
        ".js"   { "application/javascript; charset=utf-8" }
        ".json" { "application/json; charset=utf-8" }
        ".svg"  { "image/svg+xml" }
        ".jpg"  { "image/jpeg" }
        ".jpeg" { "image/jpeg" }
        ".jfif" { "image/jpeg" }
        ".png"  { "image/png" }
        ".gif"  { "image/gif" }
        ".webp" { "image/webp" }
        ".ico"  { "image/x-icon" }
        ".mp4"  { "video/mp4" }
        ".pdf"  { "application/pdf" }
        default { "application/octet-stream" }
    }
    $bytes = [System.IO.File]::ReadAllBytes($filePath)
    $ctx.Response.ContentType = $mime
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.Headers.Add("Cache-Control", "no-cache, no-store, must-revalidate")
    $ctx.Response.Headers.Add("Pragma", "no-cache")
    $ctx.Response.Headers.Add("Expires", "0")
    $ctx.Response.Headers.Add("Last-Modified", [DateTime]::UtcNow.ToString("R"))
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
} else {
    $ctx.Response.StatusCode = 404
}
$ctx.Response.Close()
'@

$runningJobs = [System.Collections.ArrayList]::new()
while ($listener.IsListening) {
    $context = $listener.GetContext()
    $ps = [PowerShell]::Create()
    $null = $ps.AddScript($handlerScript)
    $null = $ps.AddParameter("ctx", $context)
    $null = $ps.AddParameter("root", $root)
    $null = $ps.AddParameter("validFiles", $validFiles)
    $async = $ps.BeginInvoke()
    [void]$runningJobs.Add([pscustomobject]@{ Handle = $async; PS = $ps; Started = [DateTime]::UtcNow })
    for ($i = $runningJobs.Count - 1; $i -ge 0; $i--) {
        $job = $runningJobs[$i]
        if ($job.Handle.IsCompleted) {
            try {
                $null = $job.PS.EndInvoke($job.Handle)
            } catch {
                try {
                    $err = $_.Exception.ToString()
                    $errFile = "C:\Users\sanch\AppData\Local\Temp\opencode\srv-errors.log"
                    [System.IO.File]::AppendAllText($errFile, "$(Get-Date -Format 'HH:mm:ss') PIPELINE-ERROR: $err`n")
                } catch {}
            }
            $job.PS.Dispose()
            $runningJobs.RemoveAt($i)
        } elseif (([DateTime]::UtcNow - $job.Started).TotalSeconds -gt 20) {
            try { $job.PS.Dispose() } catch {}
            $runningJobs.RemoveAt($i)
        }
    }
    while ($runningJobs.Count -gt 200) {
        $old = $runningJobs[0]
        try { $old.PS.Dispose() } catch {}
        $runningJobs.RemoveAt(0)
    }
}
