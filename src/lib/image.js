/**
 * Downscales a camera photo to at most `maxWidth` px wide and re-encodes it as JPEG.
 * A 12 MP phone photo (~4 MB) typically ends up around 40–80 KB.
 */
export async function compressImage(file, maxWidth = 600, quality = 0.82) {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const scale = Math.min(1, maxWidth / img.naturalWidth)
    const width = Math.round(img.naturalWidth * scale)
    const height = Math.round(img.naturalHeight * scale)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, width, height)

    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode photo'))), 'image/jpeg', quality),
    )
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    // Free the big decoded photo and the canvas now, not whenever the browser gets round to it:
    // iPhones kill the page when image/canvas memory runs out.
    canvas.width = canvas.height = 0
    img.src = ''
    return { blob, dataUrl, width, height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read that photo'))
    img.src = src
  })
}
