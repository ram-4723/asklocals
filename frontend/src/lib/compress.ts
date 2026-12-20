const MB = 1024 * 1024

async function photo(file: File) {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    let transparent = false
    if (file.type === 'image/png') {
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] !== 255) { transparent = true; break }
      }
    }
    const type = transparent ? 'image/png' : 'image/jpeg'
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, 0.84))
    if (!blob || blob.size >= file.size || blob.type !== type) return file
    return new File([blob], file.name.replace(/\.[^.]*$/, '') + (transparent ? '.png' : '.jpg'), { type })
  } finally { bitmap.close() }
}

async function video(file: File, progress: (percent:number)=>void, signal: AbortSignal) {
  if (!('VideoEncoder' in window)) return file
  const { Input, BlobSource, MP4, WEBM, Output, BufferTarget, Mp4OutputFormat, WebMOutputFormat, Conversion } = await import('mediabunny')
  const mp4 = file.type === 'video/mp4'
  const input = new Input({ formats: [mp4 ? MP4 : WEBM], source: new BlobSource(file) })
  try {
    const track = await input.getPrimaryVideoTrack()
    if (!track) return file
    const width = await track.getDisplayWidth()
    const height = await track.getDisplayHeight()
    const scale = Math.min(1, 1280 / Math.max(width, height))
    const duration = await input.computeDuration()
    const bitrate = Math.round(Math.min(2400000, Math.max(500000, width * height * scale * scale * 2.5)))
    if (!Number.isFinite(duration) || duration <= 0 || duration * bitrate / 8 >= file.size) return file
    const target = new BufferTarget()
    const output = new Output({ format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target })
    const conversion = await Conversion.init({
      input, output, tracks: 'all', showWarnings: false, tags: {},
      video: {
        width: Math.max(2, Math.round(width * scale / 2) * 2),
        height: Math.max(2, Math.round(height * scale / 2) * 2),
        fit: 'contain', codec: mp4 ? 'avc' : 'vp8', bitrate, forceTranscode: true,
      },
    })
    if (!conversion.isValid || conversion.discardedTracks.length || signal.aborted) return file
    conversion.onProgress = n => progress(Math.round(n * 100))
    const cancel = () => { void conversion.cancel().catch(()=>{}) }
    signal.addEventListener('abort',cancel)
    try { await conversion.execute() }
    finally { signal.removeEventListener('abort',cancel) }
    if (!target.buffer?.byteLength || target.buffer.byteLength >= file.size) return file
    return new File([target.buffer], file.name, { type: file.type })
  } finally { input.dispose() }
}

export async function compress(file: File, progress: (percent:number)=>void, signal: AbortSignal) {
  try {
    if (file.type.startsWith('image/')) return file.size < MB/4 ? file : await photo(file)
    return file.size < MB ? file : await video(file,progress,signal)
  } catch {
    // Keep the original when this browser cannot decode or encode the attachment.
    return file
  }
}
