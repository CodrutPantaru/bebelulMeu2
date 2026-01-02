# Remove black background from PNG icons
Add-Type -AssemblyName System.Drawing

function Remove-BlackBackground {
    param([string]$inputPath, [string]$outputPath)
    
    $bitmap = [System.Drawing.Bitmap]::FromFile($inputPath)
    $transparent = [System.Drawing.Color]::Transparent
    
    # Convert to RGBA if needed
    if ($bitmap.PixelFormat -ne [System.Drawing.Imaging.PixelFormat]::Format32bppArgb) {
        $newBitmap = New-Object System.Drawing.Bitmap($bitmap.Width, $bitmap.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $g = [System.Drawing.Graphics]::FromImage($newBitmap)
        $g.DrawImage($bitmap, 0, 0)
        $g.Dispose()
        $bitmap.Dispose()
        $bitmap = $newBitmap
    }
    
    # Iterate and remove black pixels
    for ($x = 0; $x -lt $bitmap.Width; $x++) {
        for ($y = 0; $y -lt $bitmap.Height; $y++) {
            $pixel = $bitmap.GetPixel($x, $y)
            if ($pixel.R -lt 50 -and $pixel.G -lt 50 -and $pixel.B -lt 50) {
                $bitmap.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
            }
        }
    }
    
    # Save to temp file first
    $tempPath = "$outputPath.tmp"
    $bitmap.Save($tempPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
    
    # Move temp to actual location
    Move-Item -Path $tempPath -Destination $outputPath -Force
    Write-Host "Processed: $inputPath"
}

$iconDir = "D:\bebelulMeu\bebelulMeu2\src\assets\icons"

Remove-BlackBackground "$iconDir\appIcon.png" "$iconDir\appIcon.png"
Remove-BlackBackground "$iconDir\appIcon-16.png" "$iconDir\appIcon-16.png"
Remove-BlackBackground "$iconDir\appIcon-32.png" "$iconDir\appIcon-32.png"
Remove-BlackBackground "$iconDir\appIcon-192.png" "$iconDir\appIcon-192.png"
Remove-BlackBackground "$iconDir\appIcon-512.png" "$iconDir\appIcon-512.png"

Write-Host "Done!"
