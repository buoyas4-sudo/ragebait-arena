param([switch]$Build)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing.Common,System.Drawing.Primitives,System.Console,System.Private.Windows.Core,System.Private.Windows.GdiPlus -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public class ModelCell {
 public int l=9999,r,t=9999,b,n,ax;
 public int W=>r-l+1;
 public int H=>b-t+1;
 public Bitmap sprite;
 public static ModelCell[] Read(string path){
  using var src=new Bitmap(path);
  int w=src.Width,h=src.Height;
  var fmt=PixelFormat.Format32bppArgb;
  var bits=src.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,fmt);
  var px=new int[w*h];
  Marshal.Copy(bits.Scan0,px,0,px.Length);
  src.UnlockBits(bits);
  var seen=new bool[w*h];var q=new int[w*h];var cells=new ModelCell[100];int count=0;
  for(int i=0;i<px.Length;i++){
   if(seen[i] || (uint)px[i]>>24<40)continue;
   var c=new ModelCell();int n=1;q[0]=i;seen[i]=true;
   for(int j=0;j<n;j++){
    int x=q[j]%w,y=q[j]/w;
    c.l=Math.Min(c.l,x);c.r=Math.Max(c.r,x);c.t=Math.Min(c.t,y);c.b=Math.Max(c.b,y);
    for(int a=Math.Max(0,y-1);a<=Math.Min(h-1,y+1);a++)
     for(int b=Math.Max(0,x-1);b<=Math.Min(w-1,x+1);b++){
      int k=a*w+b;if(!seen[k] && (uint)px[k]>>24>=40){seen[k]=true;q[n++]=k;}
     }
   }
   if(n<5000)continue;
   c.n=n;cells[count++]=c;
   var data=new int[c.W*c.H];int sum=0,num=0;
   for(int j=0;j<n;j++){
    int x=q[j]%w-c.l,y=q[j]/w-c.t;
    if(y>c.H*.52 && y<c.H*.85){sum+=x;num++;}
    data[y*c.W+x]=px[q[j]];
   }
   c.ax=sum/num;c.sprite=new Bitmap(c.W,c.H,fmt);
   bits=c.sprite.LockBits(new Rectangle(0,0,c.W,c.H),ImageLockMode.WriteOnly,fmt);
   Marshal.Copy(data,0,bits.Scan0,data.Length);c.sprite.UnlockBits(bits);
  }
  Array.Resize(ref cells,count);return cells;
 }
}
"@
$data=@{mayyoue=@{};hsina=@{}}
foreach($file in Get-ChildItem tools/models/*.png -Exclude '*-view.png'){
 $cells=[ModelCell]::Read($file.FullName) | Sort-Object {($_.t+$_.b)/2}
 $file.BaseName
 for($i=0;$i -lt $cells.Count;$i+=6){
  $row=$cells[$i..($i+5)] | Sort-Object l
  ($row | ForEach-Object {"$($_.l),$($_.t) $($_.W)x$($_.H)"+$(if($_.l -eq 0 -or $_.r -eq 1535 -or $_.t -eq 0 -or $_.b -eq 1023){'!'})}) -join '  '
  if(!$Build){continue}
  if($cells.Count -ne 24){throw "Expected 24 bodies in $file"}
  $ch=if($file.BaseName.StartsWith('hsina')){'hsina'}else{'mayyoue'}
  $last=if($ch -eq 'hsina'){'ragedash'}else{'domain'}
  $sets=@{combat=@('punch','kick','combo','hurt');motion=@('idle','walk','run','jump');special=@('air','wall','special',$last)}
  $name=$sets[$file.BaseName.Substring($ch.Length)][$i/6]
  $width=($row | Measure-Object W -Sum).Sum+48
  $height=($row | Measure-Object H -Maximum).Maximum
  $bmp=[Drawing.Bitmap]::new([int]$width,[int]$height)
  $g=[Drawing.Graphics]::FromImage($bmp)
  $x=0
  $meta=foreach($c in $row){
    $g.DrawImageUnscaled($c.sprite,$x,0)
    $x+=$c.W+8
    ,@($c.l,$c.t,$c.W,$c.H,$c.ax,$c.H,$c.H)
    $c.sprite.Dispose()
  }
  $g.Dispose()
  $bmp.Save("$pwd/assets/fighters/$ch/packed_sheet_$name.png",[Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  $data[$ch][$name]=$meta
 }
}
if($Build){
 $path='assets/frames-meta.js'
 $source=Get-Content $path -Raw
 $split=$source.Split('window.RAGEBAIT_RAW_FRAMES = ')
 $raw=$split[1].Trim().TrimEnd(';') | ConvertFrom-Json -AsHashtable
 foreach($ch in $data.Keys){
  if($data[$ch].Count -ne 12){throw "Incomplete model $ch"}
  $raw[$ch]=$data[$ch]
 }
 ($split[0]+'window.RAGEBAIT_RAW_FRAMES = '+($raw | ConvertTo-Json -Compress -Depth 10)+";`n") | Set-Content $path -NoNewline
}

