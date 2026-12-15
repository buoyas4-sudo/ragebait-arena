# Center-crops an image to 630:500 and saves it at the given width.
param([string]$In, [string]$Out, [int]$W)
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile((Resolve-Path $In))
$H = [int]($W * 500 / 630)
$cw = $src.Width; $ch = [int]($cw * 500 / 630)
if ($ch -gt $src.Height) { $ch = $src.Height; $cw = [int]($ch * 630 / 500) }
$sx = [int](($src.Width - $cw) / 2); $sy = 0
$bmp = New-Object System.Drawing.Bitmap $W, $H
$g = [System.Drawing.Graphics]::FromImage($bmp); $g.InterpolationMode = 'HighQualityBicubic'
$g.DrawImage($src, (New-Object System.Drawing.Rectangle 0, 0, $W, $H), $sx, $sy, $cw, $ch, 'Pixel')
$g.Dispose(); $src.Dispose(); $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose(); "saved $Out"
