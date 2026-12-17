import jsQR from 'jsqr'

self.onmessage = ({ data }: MessageEvent<{ pixels: ImageData }>) => {
  const { pixels } = data
  const result = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'dontInvert' })
  self.postMessage(result?.data ?? null)
}
