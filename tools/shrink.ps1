# Shrinks a transparent PNG in place so its longest side is at most -Max pixels.
param([string]$Path, [int]$Max = 512)
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile((Resolve-Path $Path))
if ([Math]::Max($src.Width, $src.Height) -le $Max) { $src.Dispose(); "skip $Path"; return }
$k = $Max / [Math]::Max($src.Width, $src.Height); $w = [int]($src.Width * $k); $h = [int]($src.Height * $k)
$bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp); $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
$g.DrawImage($src, 0, 0, $w, $h); $g.Dispose(); $src.Dispose()
$tmp = $Path + '.tmp.png'; $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
Move-Item -Force $tmp $Path; "shrunk $Path"
