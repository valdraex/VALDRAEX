$ErrorActionPreference='Stop'
Set-Location (Resolve-Path (Join-Path $PSScriptRoot '../..'))
$compiler="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$tools='release/preview-tools'
$work="$tools/windows"
$package="$tools/webview2-1.0.4370.26.zip"
$version="1.0.4370.26"
New-Item -ItemType Directory -Path $work -Force | Out-Null
if(!(Test-Path -LiteralPath $package)){
  Invoke-WebRequest -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $package
}
if((Get-FileHash $package).Hash -ne '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4'){throw 'SDK package did not match'}
$sdk="$tools/webview2"
Expand-Archive -LiteralPath $package -DestinationPath $sdk -Force
$lib="$sdk/lib/net462"
$loader="$sdk/runtimes/win-x64/native/WebView2Loader.dll"
$core="$lib/Microsoft.Web.WebView2.Core.dll"
$forms="$lib/Microsoft.Web.WebView2.WinForms.dll"
foreach($file in $loader,$core,$forms){
    $sig=Get-AuthenticodeSignature -LiteralPath $file
    if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notlike 'CN=Microsoft Corporation,*'){throw "Unexpected signature for $file"}
}
node scripts/portable.mjs "$work/offline.html"
if($LASTEXITCODE){throw 'Could not package web app'}
@'
const fs=require('node:fs');
const png=fs.readFileSync('public/os/icon-192.png');
const ico=Buffer.alloc(22);
ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico[6]=192;ico[7]=192;
ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);
ico.writeUInt32LE(png.length,14);ico.writeUInt32LE(22,18);
fs.writeFileSync('release/preview-tools/windows/valdraex.ico',Buffer.concat([ico,png]));
const file='release/preview-tools/windows/offline.html';
const src=fs.readFileSync(file,'utf8');
if(!src.includes('data:video/mp4;base64,')||!src.includes('showCover()'))throw Error('Incomplete app');
fs.writeFileSync(file,src.replaceAll('location.protocol',"'file:'"));
'@ | node
if($LASTEXITCODE){throw 'Asset build failed'}
$notices=Get-Content -LiteralPath "$sdk/LICENSE.txt","$sdk/NOTICE.txt",'public/os/inter-LICENSE.txt','public/os/cinzel-LICENSE.txt','node_modules/lucide-react/LICENSE' -Raw
[IO.File]::WriteAllText((Join-Path $pwd "$work/notices.txt"),($notices -join [Environment]::NewLine))
$argsList=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/out:release/VALDRAEX-Focus.exe',
  "/win32icon:$work/valdraex.ico",'/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll',
  "/reference:$core","/reference:$forms","/resource:$core,Microsoft.Web.WebView2.Core.dll",
  "/resource:$forms,Microsoft.Web.WebView2.WinForms.dll","/resource:$loader,WebView2Loader.dll",
  "/resource:$work/offline.html,offline.html","/resource:$work/notices.txt,notices.txt",'scripts/windows/Valdraex.cs')
$argsList=$argsList | ForEach-Object { if($_.StartsWith('/')) { '/' + $_.Substring(1).Replace('/','\') } else { $_.Replace('/','\') } }; & $compiler @argsList
if($LASTEXITCODE){throw 'Windows compilation failed'}
Get-Item release/VALDRAEX-Focus.exe | Select-Object Name,Length
Get-FileHash release/VALDRAEX-Focus.exe
