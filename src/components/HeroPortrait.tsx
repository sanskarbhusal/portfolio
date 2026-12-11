import { useEffect, useRef, useState } from 'react'
import portraitPreview from '../assets/portrait-preview.webp'

const baseUrl = import.meta.env.BASE_URL
const detailSteps = [
  { detail: 0, hold: 400 },
  { detail: 0.06, hold: 200 },
  { detail: 0.15, hold: 170 },
  { detail: 0.28, hold: 150 },
  { detail: 0.46, hold: 130 },
  { detail: 0.68, hold: 115 },
  { detail: 0.86, hold: 100 },
]

export default function HeroPortrait({ motionEnabled, opening }: { motionEnabled: boolean; opening: boolean }) {
  const [decoded, setDecoded] = useState(false)
  const [stage, setStage] = useState<'preview' | 'pixels' | 'photo'>('preview')
  const photoRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const finished = useRef(false)

  useEffect(() => {
    if (opening || !decoded || finished.current) return

    const finish = () => {
      finished.current = true
      setStage('photo')
    }
    const photo = photoRef.current
    const canvas = canvasRef.current
    if (!motionEnabled || !photo || !canvas) {
      finish()
      return
    }

    const output = canvas.getContext('2d')
    const sampleCanvas = document.createElement('canvas')
    const sample = sampleCanvas.getContext('2d')
    if (!output || !sample) {
      finish()
      return
    }

    let timer: number | undefined
    const drawStep = (index: number) => {
      const step = detailSteps[index]
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (!step || !width || !height || !photo.naturalWidth || !photo.naturalHeight) {
        finish()
        return
      }

      const initialColumns = Math.min(width, 32)
      sampleCanvas.width = Math.round(initialColumns + (width - initialColumns) * step.detail)
      sampleCanvas.height = Math.max(1, Math.round(sampleCanvas.width * height / width))

      // Cover the sample with the whole photo so responsive image density cannot change the crop.
      const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight)
      const fittedWidth = photo.naturalWidth * scale * sampleCanvas.width / width
      const fittedHeight = photo.naturalHeight * scale * sampleCanvas.height / height
      sample.imageSmoothingQuality = 'high'
      sample.drawImage(photo, (sampleCanvas.width - fittedWidth) / 2, 0, fittedWidth, fittedHeight)

      canvas.width = width
      canvas.height = height
      output.imageSmoothingEnabled = false
      output.drawImage(sampleCanvas, 0, 0, width, height)

      timer = window.setTimeout(() => drawStep(index + 1), step.hold)
    }

    drawStep(0)
    if (!finished.current) setStage('pixels')
    return () => window.clearTimeout(timer)
  }, [decoded, motionEnabled, opening])

  return (
    <figure className="portfolio-portrait w-full max-w-[8rem] justify-self-start sm:max-w-[11rem] md:max-w-[19rem] md:justify-self-end lg:max-w-[22rem]">
      <div className="portfolio-portrait-image overflow-hidden" data-portrait-stage={stage}>
        <picture className="block size-full">
          <source
            media="(max-width: 767px)"
            srcSet={[
              `${baseUrl}hero-portrait-420.webp 420w`,
              `${baseUrl}hero-portrait-720.webp 720w`,
              `${baseUrl}hero-portrait.webp 1085w`,
            ].join(', ')}
            sizes="(min-width: 640px) 11rem, 8rem"
          />
          <img
            ref={photoRef}
            src={`${baseUrl}hero-portrait.webp`}
            alt="Portrait of Sanskar Bhusal"
            width="1085"
            height="1450"
            fetchPriority="high"
            className="size-full object-cover object-top"
            onLoad={(event) => {
              const photo = event.currentTarget
              void photo.decode().then(() => {
                if (photoRef.current === photo) setDecoded(true)
              }, () => {})
            }}
          />
        </picture>
        <div className="portrait-preview" aria-hidden="true">
          <img
            data-hero-preview
            className="size-full object-cover object-top"
            src={portraitPreview}
            alt=""
            width="32"
            height="43"
          />
        </div>
        <canvas ref={canvasRef} className="portrait-pixels size-full" aria-hidden="true" />
      </div>
    </figure>
  )
}
