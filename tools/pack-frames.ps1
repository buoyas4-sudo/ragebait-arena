# Rebuild packed atlases from saved source rectangles. Run from the game root.
param([string]$Only = '*')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing.Common,System.Drawing.Primitives,System.Console,System.Private.Windows.Core,System.Private.Windows.GdiPlus -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class PoseAtlas {
  public static void Pack(string input, string output, int[] boxes) {
    using (var src = new Bitmap(input)) {
      int w=src.Width,h=src.Height;
      var fmt=PixelFormat.Format32bppArgb;
      var bits=src.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,fmt);
      var pixels=new int[w*h];
      Marshal.Copy(bits.Scan0,pixels,0,pixels.Length);
      src.UnlockBits(bits);
      int width=0,height=0;
      int[] start=new int[6],area=new int[6],queue=new int[w*h];
      for(int i=0;i<6;i++){
        start[i]=width; width+=boxes[i*4+2]+8; height=Math.Max(height,boxes[i*4+3]);
      }
      var dest=new int[width*height];
      var seen=new bool[w*h];
      // Assign each connected silhouette to exactly one cell, even if crops intersect.
      for(int p=0;p<pixels.Length;p++){
        if(seen[p] || (uint)pixels[p]>>24 < 24) continue;
        int end=1;queue[0]=p;seen[p]=true;
        int[] votes=new int[6];
        for(int j=0;j<end;j++){
          int q=queue[j],x=q%w,y=q/w;
          for(int b=0;b<24;b+=4)
            if(x>=boxes[b] && x<boxes[b]+boxes[b+2] && y>=boxes[b+1] && y<boxes[b+1]+boxes[b+3])votes[b/4]++;
          for(int ny=Math.Max(y-1,0);ny<=Math.Min(y+1,h-1);ny++)
            for(int nx=Math.Max(x-1,0);nx<=Math.Min(x+1,w-1);nx++){
              int t=ny*w+nx;
              if(!seen[t] && (uint)pixels[t]>>24 >= 24){seen[t]=true;queue[end++]=t;}
            }
        }
        if(end<16) continue;
        int owner=0;
        for(int i=1;i<6;i++) if(votes[i]>votes[owner]) owner=i;
        if(end>1000 && votes[owner]<end*0.97) Console.WriteLine(input+" partial "+owner+" "+votes[owner]+"/"+end);
        if(votes[owner]<end*0.8) continue;
        // Thrown weights are separate entities. Keep the open hand but
        // discard the detached weight that would otherwise hang beside it.
        if(input.EndsWith("razzor/sheet_special.png") && (owner==1 || owner==5) && end<20000) continue;
        if(input.EndsWith("hsina/sheet_special.png") && owner==2 && end<10000) continue;
        int k=owner*4;
        area[owner]=Math.Max(area[owner],end);
        for(int j=0;j<end;j++){
          int q=queue[j],x=q%w-boxes[k],y=q/w-boxes[k+1];
          if(x>=0 && y>=0 && x<boxes[k+2] && y<boxes[k+3]) dest[y*width+start[owner]+x]=pixels[q];
        }
      }
      for(int i=0;i<6;i++) if(area[i]<10000) throw new Exception(input+" missing body "+i);
      using(var atlas=new Bitmap(width,height,fmt)){
        bits=atlas.LockBits(new Rectangle(0,0,width,height),ImageLockMode.WriteOnly,fmt);
        Marshal.Copy(dest,0,bits.Scan0,dest.Length);
        atlas.UnlockBits(bits);
        atlas.Save(output,ImageFormat.Png);
      }
    }
  }
}
"@
$rows = node -e "global.window=global;require('./assets/frames-meta');for(let [c,s] of Object.entries(RAGEBAIT_RAW_FRAMES))for(let [n,a] of Object.entries(s))console.log(c,n,...a.flatMap(f=>f.slice(0,4)))"
foreach($row in $rows) {
  $ch,$name,$rects = $row.Split(' ')
  if ("$ch.$name" -notlike $Only) { continue }
  if($ch -in @("hsina","mayyoue")){continue}
  $folder = Join-Path (Get-Location) ('assets/fighters/'+$ch.Split('_')[0])
  $prefix = if($ch.EndsWith('_ssj')){'ssj_'}else{'sheet_'}
  [PoseAtlas]::Pack("$folder/$prefix$name.png","$folder/packed_$prefix$name.png",[int[]]$rects)
}
if(@($rows | Where-Object { $_ -match "^(hsina|mayyoue) " -and (($_.Split(" ")[0..1] -join ".") -like $Only) }).Count){ & "$PSScriptRoot/import-models.ps1" -Build }
Write-Output "Packed sheets matching $Only"

