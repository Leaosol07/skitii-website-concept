# Generates assets/img/og-skitii.png (1200x630) using System.Drawing.
# Run from the project root: powershell -ExecutionPolicy Bypass -File tools/make-og.ps1
Add-Type -AssemblyName System.Drawing

$W = 1200
$H = 630
$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
$rect = New-Object System.Drawing.Rectangle(0, 0, $W, $H)

# Background
$bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  $rect,
  [System.Drawing.Color]::FromArgb(255, 7, 22, 36),
  [System.Drawing.Color]::FromArgb(255, 20, 44, 70),
  30
)
$g.FillRectangle($bg, $rect)

# Soft teal glow
$glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath.AddEllipse(700, -220, 720, 720)
$glow = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
$glow.CenterColor = [System.Drawing.Color]::FromArgb(80, 23, 169, 160)
$glow.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 23, 169, 160))
$g.FillPath($glow, $glowPath)

# Dot grid
$dot = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(14, 255, 255, 255))
for ($x = 40; $x -lt $W; $x += 28) {
  for ($y = 40; $y -lt $H; $y += 28) {
    $g.FillEllipse($dot, $x, $y, 2, 2)
  }
}

# Signal line: repeating heartbeat pattern that settles toward the right
$pattern = @(0, -6, 4, -2, 8, -34, 46, -14, 6, -4, 2, 0, -8, 6, -2, 10, -40, 52, -16, 8, -6, 0)
$segments = 8
$total = $segments * $pattern.Count
$pts = New-Object 'System.Collections.Generic.List[System.Drawing.PointF]'
for ($s = 0; $s -lt $segments; $s++) {
  $scale = 1 - ($s * 0.075)
  for ($i = 0; $i -lt $pattern.Count; $i++) {
    $x = 72 + (($s * $pattern.Count + $i) * (1056 / $total))
    $y = 488 + ($pattern[$i] * $scale)
    $pts.Add([System.Drawing.PointF]::new([float]$x, [float]$y))
  }
}
$glowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(36, 47, 192, 182), 9)
$g.DrawLines($glowPen, $pts.ToArray())
$linePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 47, 192, 182), 2.5)
$g.DrawLines($linePen, $pts.ToArray())

# Text helpers
$white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$muted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(170, 255, 255, 255))
$faint = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(105, 255, 255, 255))
$teal = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 159, 224, 218))

$fontBrand = New-Object System.Drawing.Font("Segoe UI", 30, [System.Drawing.FontStyle]::Bold)
$fontEyebrow = New-Object System.Drawing.Font("Segoe UI", 13, [System.Drawing.FontStyle]::Regular)
$fontHeadline = New-Object System.Drawing.Font("Segoe UI", 55, [System.Drawing.FontStyle]::Bold)
$fontSub = New-Object System.Drawing.Font("Segoe UI", 21, [System.Drawing.FontStyle]::Regular)
$fontSmall = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Regular)

$g.DrawString("SKITII", $fontBrand, $white, 72, 54)
$g.DrawString("INVESTIGATIONAL MEDICAL DEVICE  ·  ONCOLOGY CARE", $fontEyebrow, $teal, 72, 112)
$g.DrawString("Music that listens", $fontHeadline, $white, 68, 186)
$g.DrawString("to the body.", $fontHeadline, $white, 68, 260)
$g.DrawString("HRV-adaptive music therapy designed to support", $fontSub, $muted, 72, 368)
$g.DrawString("anxiety management in oncology care.", $fontSub, $muted, 72, 400)
$g.DrawString("SENSE  ·  ADAPT  ·  RECORD", $fontEyebrow, $teal, 72, 548)
$g.DrawString("skitii.com", $fontSmall, $faint, 1050, 552)

$out = Join-Path $PSScriptRoot "..\assets\img\og-skitii.png"
$bmp.Save((Resolve-Path -LiteralPath (Split-Path $out)).Path + "\og-skitii.png", [System.Drawing.Imaging.ImageFormat]::Png)

$g.Dispose()
$bmp.Dispose()
Write-Output "Wrote $out"
