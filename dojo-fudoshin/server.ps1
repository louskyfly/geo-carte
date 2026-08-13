$port = 8080
$url = "http://localhost:$port/"
$root = "C:\Users\sanch\Documents\New OpenCode Project\dojo-fudoshin"

Write-Host "========================================="
Write-Host "  Serveur Dojo Fudoshin"
Write-Host "  Site public : $url"
Write-Host "  Admin panel : ${url}admin/"
Write-Host "========================================="
Write-Host ""
Write-Host "Appuyez sur Ctrl+C pour arrêter le serveur."
Write-Host ""

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)
$listener.Start()

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $path = $context.Request.Url.LocalPath

    if ($path -eq "/") { $path = "/index.html" }

    $filePath = Join-Path $root ($path -replace '/', '\')

    if (Test-Path $filePath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
        $mimeTypes = @{
            ".html" = "text/html"
            ".css"  = "text/css"
            ".js"   = "application/javascript"
            ".json" = "application/json"
            ".svg"  = "image/svg+xml"
            ".jpg"  = "image/jpeg"
            ".png"  = "image/png"
            ".gif"  = "image/gif"
            ".pdf"  = "application/pdf"
        }
        $contentType = if ($mimeTypes[$ext]) { $mimeTypes[$ext] } else { "application/octet-stream" }

        $bytes = [System.IO.File]::ReadAllBytes($filePath)
        $context.Response.ContentType = $contentType
        $context.Response.ContentLength64 = $bytes.Length
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        Write-Host "200 OK  $path"
    } else {
        $msg = [System.Text.Encoding]::UTF8.GetBytes("404 - Fichier non trouvé: $path")
        $context.Response.StatusCode = 404
        $context.Response.ContentType = "text/plain"
        $context.Response.ContentLength64 = $msg.Length
        $context.Response.OutputStream.Write($msg, 0, $msg.Length)
        Write-Host "404     $path"
    }
    $context.Response.Close()
}
