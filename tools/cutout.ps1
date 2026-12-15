# Removes a flat white background (flood fill from the edges) and writes a square transparent PNG.
# usage: powershell -File tools/cutout.ps1 <in.png> <out.png> [size=1254] [tolerance=40]
param([string]$In, [string]$Out, [int]$Size = 1254, [int]$Tol = 40)
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile((Resolve-Path $In))
$bmp = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = 'HighQualityBicubic'
$g.Clear([System.Drawing.Color]::White)
$g.DrawImage($src, 0, 0, $Size, $Size)
$g.Dispose(); $src.Dispose()
$rect = New-Object System.Drawing.Rectangle 0, 0, $Size, $Size
$data = $bmp.LockBits($rect, 'ReadWrite', [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$n = $Size * $Size
$px = New-Object byte[] ($n * 4)
[System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $px, 0, $px.Length)
$code = @"
public static class Cut {
  public static void Run(byte[] p, int w, int h, int tol) {
    int n = w * h; bool[] seen = new bool[n]; int[] st = new int[n]; int sp = 0;
    System.Func<int,bool> white = i => p[i*4] > 255-tol && p[i*4+1] > 255-tol && p[i*4+2] > 255-tol;
    for (int x = 0; x < w; x++) { st[sp++] = x; st[sp++] = (h-1)*w + x; }
    for (int y = 0; y < h; y++) { st[sp++] = y*w; st[sp++] = y*w + w-1; }
    while (sp > 0) { int i = st[--sp]; if (seen[i] || !white(i)) continue; seen[i] = true; p[i*4+3] = 0;
      int x = i % w, y = i / w;
      if (x > 0) st[sp++] = i-1; if (x < w-1) st[sp++] = i+1; if (y > 0) st[sp++] = i-w; if (y < h-1) st[sp++] = i+w;
      if (sp > n - 4) sp = n - 4; }
  }
}
"@
if (-not ([System.Management.Automation.PSTypeName]'Cut').Type) { Add-Type -TypeDefinition $code }
[Cut]::Run($px, $Size, $Size, $Tol)
[System.Runtime.InteropServices.Marshal]::Copy($px, 0, $data.Scan0, $px.Length)
$bmp.UnlockBits($data)
$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
"saved $Out"
