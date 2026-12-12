# One-off: extract the embedded founder portraits from the public Skitii SVGs
# and write square, web-sized JPEGs.
Add-Type -AssemblyName System.Drawing

function Extract-Portrait {
  param([string]$SvgPath, [string]$OutPath)
  $svg = [System.IO.File]::ReadAllText($SvgPath)
  $m = [regex]::Match($svg, 'data:image/(?:jpeg|jpg|png);base64,(?<data>[A-Za-z0-9+/=]+)')
  if (-not $m.Success) { Write-Output "No embedded image in $SvgPath"; return }
  $bytes = [Convert]::FromBase64String($m.Groups['data'].Value)
  $ms = New-Object System.IO.MemoryStream(, $bytes)
  $img = [System.Drawing.Image]::FromStream($ms)
  $side = [Math]::Min($img.Width, $img.Height)
  $sx = [int](($img.Width - $side) / 2)
  $sy = [int](($img.Height - $side) / 2)

  $bmp = New-Object System.Drawing.Bitmap(320, 320)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $dest = New-Object System.Drawing.Rectangle(0, 0, 320, 320)
  $src = New-Object System.Drawing.Rectangle($sx, $sy, $side, $side)
  $g.DrawImage($img, $dest, $src, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()

  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 82)
  $bmp.Save($OutPath, $codec, $params)
  $bmp.Dispose()
  Write-Output "Wrote $OutPath from $($img.Width)x$($img.Height)"
}

Extract-Portrait -SvgPath "D:\Skiti\assets\img\founder-chirag.svg" -OutPath "D:\Skiti\assets\img\founder-chirag.jpg"
Extract-Portrait -SvgPath "D:\Skiti\assets\img\founder-darshana.svg" -OutPath "D:\Skiti\assets\img\founder-darshana.jpg"
