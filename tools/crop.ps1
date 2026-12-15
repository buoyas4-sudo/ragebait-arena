param([string]$In,[string]$Out,[int]$X,[int]$Y,[int]$S)
Add-Type -AssemblyName System.Drawing
$src=[System.Drawing.Bitmap]::FromFile($In)
$b=New-Object System.Drawing.Bitmap $S,$S
$g=[System.Drawing.Graphics]::FromImage($b); $g.Clear([System.Drawing.Color]::White)
$g.DrawImage($src,(New-Object System.Drawing.Rectangle 0,0,$S,$S),(New-Object System.Drawing.Rectangle $X,$Y,$S,$S),[System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose(); $b.Save($Out,[System.Drawing.Imaging.ImageFormat]::Png); "ok"
