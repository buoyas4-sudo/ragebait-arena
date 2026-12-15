# Builds a white-background reference sheet of every fighter (first idle frame), 7 per row.
Add-Type -AssemblyName System.Drawing
$R = 'ramo','abdo','zoubir','rikky','kalimiro','rouge','masteri','bishop','razzor','jokafi','hsina','buoya','mayyoue'
$cw = 310; $ch = 440
$out = New-Object System.Drawing.Bitmap (7*$cw), (2*$ch)
$g = [System.Drawing.Graphics]::FromImage($out); $g.Clear([System.Drawing.Color]::White); $g.InterpolationMode = 'HighQualityBicubic'
$i = 0
foreach ($c in $R) {
  $p = if ($c -eq 'ramo') { "assets/victory/ramo.png" } else { "assets/fighters/$c/sheet_idle.png" }
  $im = [System.Drawing.Bitmap]::FromFile((Resolve-Path $p))
  $sw = if ($c -eq 'ramo') { $im.Width } else { [int]($im.Width / 6) }
  $sc = [Math]::Min(290 / $sw, 420 / $im.Height)
  $w = [int]($sw * $sc); $h = [int]($im.Height * $sc)
  $col = $i % 7; $row = [Math]::Floor($i / 7)
  $dst = New-Object System.Drawing.Rectangle ([int]($col*$cw + ($cw-$w)/2)), ([int]($row*$ch + $ch - 10 - $h)), $w, $h
  $g.DrawImage($im, $dst, 0, 0, $sw, $im.Height, 'Pixel'); $im.Dispose(); $i++
}
$g.Dispose(); $out.Save("assets/cover/roster_ref.png"); $out.Dispose(); "ok"
