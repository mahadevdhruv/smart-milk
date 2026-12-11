# Generates the Smart Milk brand assets (app icon, adaptive icon, splash logo,
# and Android launcher / splash bitmaps) using only System.Drawing.
# Palette: Monsoon Teal & Mist.  Run: powershell -ExecutionPolicy Bypass -File tools\generate-brand-assets.ps1

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$mobileRoot = Split-Path -Parent $PSScriptRoot
$assetsDir  = Join-Path $mobileRoot 'assets'
$resDir     = Join-Path $mobileRoot 'android\app\src\main\res'
New-Item -ItemType Directory -Force -Path $assetsDir | Out-Null

# ---- Palette -------------------------------------------------------------
function Color([string]$hex, [int]$alpha = 255) {
  $c = [System.Drawing.ColorTranslator]::FromHtml($hex)
  return [System.Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B)
}
$TEAL      = Color '#0F5C6E'
$TEAL_DARK = Color '#083F4C'
$TEAL_MID  = Color '#0B4E5E'
$MIST      = Color '#D7EEF5'
$WHITE     = Color '#FFFFFF'

# ---- Drawing helpers -----------------------------------------------------
function New-Surface([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $bmp.SetResolution(72, 72)
  return $bmp
}
function New-Graphics([System.Drawing.Bitmap]$bmp) {
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode        = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode    = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode      = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality   = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  return $g
}
function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = 2 * $r
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}
# Milk-drop outline, authored in a 1024 x 1024 design space.
function New-DropPath {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.StartFigure()
  $p.AddBezier([float]512, [float]150, [float]560, [float]250, [float]812, [float]410, [float]812, [float]610)
  $p.AddArc([float]212, [float]310, [float]600, [float]600, [float]0, [float]180)
  $p.AddBezier([float]212, [float]610, [float]212, [float]410, [float]464, [float]250, [float]512, [float]150)
  $p.CloseFigure()
  return $p
}
function Add-Glow($g, [int]$size) {
  $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
  $gp.AddEllipse([float](-0.35 * $size), [float](-0.55 * $size), [float](1.25 * $size), [float](1.15 * $size))
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush($gp)
  $pgb.CenterColor = [System.Drawing.Color]::FromArgb(52, $MIST.R, $MIST.G, $MIST.B)
  $pgb.SurroundColors = [System.Drawing.Color[]]@([System.Drawing.Color]::FromArgb(0, $MIST.R, $MIST.G, $MIST.B))
  $g.FillPath($pgb, $gp)
  $pgb.Dispose(); $gp.Dispose()
}
# Draws the drop + tick using design coordinates, scaled/positioned by transform.
function Add-Mark($g, [float]$scale, [float]$centerX, [float]$centerY, [System.Drawing.Color]$dropColor, [System.Drawing.Color]$checkColor) {
  $state = $g.Save()
  $g.Transform = New-Object System.Drawing.Drawing2D.Matrix($scale, 0, 0, $scale, ($centerX - 512 * $scale), ($centerY - 530 * $scale))

  $drop = New-DropPath
  $fill = New-Object System.Drawing.SolidBrush($dropColor)
  $g.FillPath($fill, $drop)
  $fill.Dispose()

  $pen = New-Object System.Drawing.Pen($checkColor, [float]70)
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap   = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.DrawLines($pen, [System.Drawing.PointF[]]@(
    [System.Drawing.PointF]::new([float]400, [float]632),
    [System.Drawing.PointF]::new([float]486, [float]718),
    [System.Drawing.PointF]::new([float]652, [float]520)
  ))
  $pen.Dispose(); $drop.Dispose()
  $g.Restore($state)
}

# ---- App icon (legacy square / round) -----------------------------------
function Draw-AppIcon([int]$size, [bool]$round, [string]$path) {
  $bmp = New-Surface $size $size
  $g = New-Graphics $bmp
  $g.Clear([System.Drawing.Color]::Transparent)

  if ($round) {
    $clip = New-Object System.Drawing.Drawing2D.GraphicsPath
    $clip.AddEllipse([float]0, [float]0, [float]$size, [float]$size)
  } else {
    $clip = New-RoundedPath 0 0 ([float]$size) ([float]$size) ([float](0.22 * $size))
  }
  $g.SetClip($clip)

  $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $TEAL, $TEAL_DARK, [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()
  Add-Glow $g $size

  $scale = (0.56 * $size) / 600
  Add-Mark $g $scale ([float]($size / 2)) ([float]($size / 2)) $WHITE $TEAL

  $g.ResetClip(); $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# ---- Adaptive foreground (transparent, safe-zone sized) -----------------
function Draw-AdaptiveForeground([int]$size, [string]$path) {
  $bmp = New-Surface $size $size
  $g = New-Graphics $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  $scale = (0.44 * $size) / 600
  Add-Mark $g $scale ([float]($size / 2)) ([float]($size / 2)) $WHITE $TEAL
  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# ---- Splash logo (transparent) ------------------------------------------
function Draw-SplashLogo([int]$size, [string]$path, [System.Drawing.Color]$dropColor, [System.Drawing.Color]$checkColor) {
  $bmp = New-Surface $size $size
  $g = New-Graphics $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  # Keep generous padding: the mark is ~58% of the canvas width.
  $scale = (0.58 * $size) / 600
  Add-Mark $g $scale ([float]($size / 2)) ([float]($size / 2)) $dropColor $checkColor
  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# ---- Expo assets ---------------------------------------------------------
Write-Host 'Generating Expo assets...'
Draw-AppIcon 1024 $false (Join-Path $assetsDir 'icon.png')
Draw-AdaptiveForeground 1024 (Join-Path $assetsDir 'adaptive-icon.png')
Draw-SplashLogo 1024 (Join-Path $assetsDir 'splash-icon.png') $WHITE $TEAL
Draw-SplashLogo 1024 (Join-Path $assetsDir 'logo-mark.png') $TEAL $WHITE

# ---- Android launcher bitmaps -------------------------------------------
$mipmaps = @{ 'mdpi' = 48; 'hdpi' = 72; 'xhdpi' = 96; 'xxhdpi' = 144; 'xxxhdpi' = 192 }
Write-Host 'Generating Android launcher icons...'
foreach ($bucket in $mipmaps.Keys) {
  $px = $mipmaps[$bucket]
  $dir = Join-Path $resDir "mipmap-$bucket"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Get-ChildItem $dir -Filter 'ic_launcher*.webp' -ErrorAction SilentlyContinue | Remove-Item -Force
  Get-ChildItem $dir -Filter 'ic_launcher*.png'  -ErrorAction SilentlyContinue | Remove-Item -Force
  Draw-AppIcon $px $false (Join-Path $dir 'ic_launcher.png')
  Draw-AppIcon $px $true  (Join-Path $dir 'ic_launcher_round.png')
}

# ---- Android splash bitmaps ---------------------------------------------
$splashes = @{ 'mdpi' = 288; 'hdpi' = 432; 'xhdpi' = 576; 'xxhdpi' = 864; 'xxxhdpi' = 1152 }
Write-Host 'Generating Android splash logos...'
foreach ($bucket in $splashes.Keys) {
  $px = $splashes[$bucket]
  $dir = Join-Path $resDir "drawable-$bucket"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Draw-SplashLogo $px (Join-Path $dir 'splashscreen_logo.png') $WHITE $TEAL
}

# ---- Vector sources ------------------------------------------------------
Write-Host 'Writing SVG + VectorDrawable sources...'
$svg = @'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="Smart Milk logo">
  <defs>
    <linearGradient id="teal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0F5C6E"/>
      <stop offset="1" stop-color="#083F4C"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" rx="225" fill="url(#teal)"/>
  <path fill="#FFFFFF" d="M512 150 C560 250 812 410 812 610 A300 300 0 0 1 212 610 C212 410 464 250 512 150 Z"/>
  <path fill="none" stroke="#0F5C6E" stroke-width="70" stroke-linecap="round" stroke-linejoin="round" d="M400 632 L486 718 L652 520"/>
</svg>
'@
Set-Content -Path (Join-Path $assetsDir 'logo.svg') -Value $svg -Encoding UTF8

$vd = @'
<?xml version="1.0" encoding="utf-8"?>
<!-- Smart Milk adaptive-icon foreground: white milk drop + teal tick. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
  <path
      android:fillColor="#FFFFFF"
      android:pathData="M54,23.6 C57.8,31.6 78,44.4 78,60.4 A24,24 0 0 1 30,60.4 C30,44.4 50.2,31.6 54,23.6 Z"/>
  <path
      android:fillColor="#00000000"
      android:strokeColor="#0F5C6E"
      android:strokeWidth="5.6"
      android:strokeLineCap="round"
      android:strokeLineJoin="round"
      android:pathData="M45,62 L51.8,68.8 L65,53.2"/>
</vector>
'@
Set-Content -Path (Join-Path $resDir 'drawable\ic_launcher_foreground.xml') -Value $vd -Encoding UTF8

$anydpi = Join-Path $resDir 'mipmap-anydpi-v26'
New-Item -ItemType Directory -Force -Path $anydpi | Out-Null
$adaptive = @'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/app_icon_background"/>
  <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
'@
Set-Content -Path (Join-Path $anydpi 'ic_launcher.xml') -Value $adaptive -Encoding UTF8
Set-Content -Path (Join-Path $anydpi 'ic_launcher_round.xml') -Value $adaptive -Encoding UTF8

Write-Host 'Brand assets generated.'
