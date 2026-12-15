# Cuts a white-background sheet into its N largest blobs (left to right), each saved as a transparent PNG.
# usage: powershell -File tools/split_sheet.ps1 <in.png> <outPrefix> [count=6] [tolerance=40]
param([string]$In, [string]$Prefix, [int]$Count = 6, [int]$Tol = 40)
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile((Resolve-Path $In))
$w = $src.Width; $h = $src.Height
$bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp); $g.DrawImage($src, 0, 0, $w, $h); $g.Dispose(); $src.Dispose()
$rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
$data = $bmp.LockBits($rect, 'ReadWrite', [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$px = New-Object byte[] ($w * $h * 4)
[System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $px, 0, $px.Length)
$code = @"
using System; using System.Collections.Generic;
public static class Split {
  public static int[] Run(byte[] p, int w, int h, int tol, int count) {
    int n = w * h; bool[] seen = new bool[n]; int[] st = new int[n * 2]; int sp = 0;
    Func<int,bool> white = i => p[i*4] > 255-tol && p[i*4+1] > 255-tol && p[i*4+2] > 255-tol;
    for (int x = 0; x < w; x++) { st[sp++] = x; st[sp++] = (h-1)*w + x; }
    for (int y = 0; y < h; y++) { st[sp++] = y*w; st[sp++] = y*w + w-1; }
    while (sp > 0) { int i = st[--sp]; if (seen[i] || !white(i)) continue; seen[i] = true; p[i*4+3] = 0;
      int x = i % w, y = i / w;
      if (x > 0) st[sp++] = i-1; if (x < w-1) st[sp++] = i+1; if (y > 0) st[sp++] = i-w; if (y < h-1) st[sp++] = i+w; }
    int[] lab = new int[n]; var boxes = new List<int[]>(); int L = 0;
    for (int s = 0; s < n; s++) { if (p[s*4+3] == 0 || lab[s] != 0) continue; L++;
      int x0 = w, y0 = h, x1 = 0, y1 = 0, cnt = 0; sp = 0; st[sp++] = s; lab[s] = L;
      while (sp > 0) { int i = st[--sp]; cnt++; int x = i % w, y = i / w;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) { int xx = x+dx, yy = y+dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          int j = yy*w+xx; if (lab[j] == 0 && p[j*4+3] != 0) { lab[j] = L; st[sp++] = j; } } }
      boxes.Add(new int[] { cnt, x0, y0, x1, y1, L }); }
    boxes.Sort((a, b) => b[0].CompareTo(a[0]));
    var keep = boxes.GetRange(0, Math.Min(count, boxes.Count)); keep.Sort((a, b) => a[1].CompareTo(b[1]));
    // erase stray specks that are not part of a kept blob
    var ok = new HashSet<int>(); foreach (var b in keep) ok.Add(b[5]);
    for (int i = 0; i < n; i++) if (p[i*4+3] != 0 && !ok.Contains(lab[i])) p[i*4+3] = 0;
    int[] r = new int[keep.Count * 4]; for (int k = 0; k < keep.Count; k++) { r[k*4] = keep[k][1]; r[k*4+1] = keep[k][2]; r[k*4+2] = keep[k][3]; r[k*4+3] = keep[k][4]; }
    return r;
  }
}
"@
if (-not ([System.Management.Automation.PSTypeName]'Split').Type) { Add-Type -TypeDefinition $code }
$r = [Split]::Run($px, $w, $h, $Tol, $Count)
[System.Runtime.InteropServices.Marshal]::Copy($px, 0, $data.Scan0, $px.Length)
$bmp.UnlockBits($data)
for ($k = 0; $k -lt $r.Length / 4; $k++) {
  $x0 = $r[$k*4]; $y0 = $r[$k*4+1]; $cw = $r[$k*4+2] - $x0 + 1; $ch = $r[$k*4+3] - $y0 + 1
  $crop = $bmp.Clone((New-Object System.Drawing.Rectangle $x0, $y0, $cw, $ch), [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $crop.Save("$Prefix$k.png", [System.Drawing.Imaging.ImageFormat]::Png); $crop.Dispose()
  "$Prefix$k.png  ${cw}x${ch}  bottom=$($r[$k*4+3])"
}
$bmp.Dispose()
