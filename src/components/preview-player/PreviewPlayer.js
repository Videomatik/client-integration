import {
  useCallback, useEffect, useRef, useState,
} from 'react'
import PropTypes from 'prop-types'
import { IoPause, IoPlay } from 'react-icons/io5'
import {
  Box, CircularProgress, IconButton, Slider,
} from '@mui/material'
import ProductSummary from '../ProductSummary'
import RenderVideoButton from '../RenderVideoButton'
import { personalize } from '../../product'

export default function PreviewPlayer({ template, data }) {
  const container = useRef(null)
  const current = useRef(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    let stopped = false
    let instance
    const timer = setTimeout(() => { if (!stopped) setFailed(true) }, 15000)
    setFailed(false)
    setPlaying(false)
    setReady(false)
    setPercent(0)

    const load = async () => {
      const { default: lottie } = await import('lottie-web/build/player/lottie_light')
      if (stopped) return
      instance = lottie.loadAnimation({
        container: container.current,
        renderer: 'svg',
        autoplay: false,
        loop: true,
        animationData: personalize(template, data),
      })
      current.current = instance
      instance.addEventListener('DOMLoaded', () => {
        clearTimeout(timer)
        if (!stopped) setReady(true)
      })
      instance.addEventListener('data_failed', () => {
        if (!stopped) setFailed(true)
      })
      instance.addEventListener('enterFrame', ({ currentTime, totalTime }) => {
        if (totalTime && !stopped) setPercent((currentTime * 100) / totalTime)
      })
    }
    load().catch(() => {
      if (!stopped) setFailed(true)
    })

    return () => {
      clearTimeout(timer)
      stopped = true
      current.current = null
      instance?.destroy()
    }
  }, [template, data])

  const toggle = useCallback(() => {
    if (!current.current || !ready) return
    if (playing) current.current.pause()
    else current.current.play()
    setPlaying(!playing)
  }, [playing, ready])

  const move = useCallback((_, value) => {
    const item = current.current
    if (!item || !ready) return
    const frame = Math.min(item.totalFrames - 1, (item.totalFrames * value) / 100)
    item.goToAndStop(frame, true)
    setPercent(value)
    if (playing) item.play()
  }, [playing, ready])

  if (failed) return <ProductSummary product={data} />

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={2}
      width="100%"
      height="100%"
      alignItems="center"
    >
      <Box
        ref={container}
        role="img"
        aria-label="Prévia do produto"
        sx={{
          minHeight: 0,
          flex: '1 1 auto',
          aspectRatio: '9 / 16',
          maxWidth: '100%',
          '& svg': { display: 'block' },
        }}
      />
      <Box display="flex" gap={2} width="min(100%, max(180px, (100vh - 120px) * 0.5625))" pr={2}>
        <IconButton
          aria-label={playing ? 'Pausar' : 'Reproduzir'}
          color="primary"
          disabled={!ready}
          onClick={toggle}
        >
          {ready && playing && <IoPause />}
          {ready && !playing && <IoPlay />}
          {!ready && <CircularProgress size={24} />}
        </IconButton>
        <Box display="flex" alignItems="center" width="100%">
          <Slider
            aria-label="Posição do vídeo"
            value={percent}
            disabled={!ready}
            size="small"
            onChange={move}
            sx={{ '& .MuiSlider-track, & .MuiSlider-thumb': { transition: 'none' } }}
          />
        </Box>
      </Box>
      <Box display="flex" justifyContent="center" p={1}>
        <RenderVideoButton productData={data} />
      </Box>
    </Box>
  )
}

PreviewPlayer.propTypes = {
  template: PropTypes.object.isRequired,
  data: PropTypes.object.isRequired,
}
