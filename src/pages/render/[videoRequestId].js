// Example URL:
// http://localhost:3000/render/< video request id>
/* eslint-disable jsx-a11y/media-has-caption */

import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import { useRouter } from 'next/router'
import {
  Button,
  Box,
  Alert,
  AlertTitle,
  CircularProgress,
} from '@mui/material'

const FINISHED_RENDER_STATES = new Set(['finished', 'error'])
const isFinishedVideoRequest = (videoRequest) => FINISHED_RENDER_STATES.has(videoRequest.state)

const useVideoRequest = (videoRequestId) => {
  const [videoRequest, setVideoRequest] = useState({ state: 'queued', downloadURL: null })
  const [attempt, retry] = useState(0)

  useEffect(() => {
    if (!videoRequestId) return undefined
    const controller = new AbortController()
    let timer
    let failures = 0
    setVideoRequest({ state: 'queued', downloadURL: null })

    async function update() {
      try {
        const params = new URLSearchParams({ videoRequestId })
        const response = await fetch(`/api/render-status?${params}`, {
          signal: controller.signal, redirect: 'error', cache: 'no-store',
        })
        if (controller.signal.aborted) return
        if (response.status === 503) {
          setVideoRequest({ state: 'error', message: 'Serviço temporariamente indisponível. Guarde o link e tente novamente mais tarde.', canRetry: true })
          return
        }
        if (response.status === 404) {
          setVideoRequest({ state: 'error', message: 'Vídeo não encontrado. Confira o link.' })
          return
        }
        if (!response.ok) throw new Error()
        const result = await response.json()
        if (controller.signal.aborted) return
        setVideoRequest(result)
        if (isFinishedVideoRequest(result)) return
        failures = 0
      } catch {
        if (controller.signal.aborted) return
        failures += 1
        if (failures >= 3) {
          setVideoRequest({ state: 'error', message: 'Não foi possível consultar o vídeo.', canRetry: true })
          return
        }
      }
      timer = setTimeout(update, 3000)
    }
    update()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [videoRequestId, attempt])

  return { videoRequest, reload: () => retry((value) => value + 1) }
}

function CenterBox({ children }) {
  return (
    <Box display="flex" alignItems="center" justifyContent="center" height="100%" flexDirection="column">
      {children}
    </Box>
  )
}

CenterBox.propTypes = {
  children: PropTypes.node,
}

export default function RenderPage() {
  const router = useRouter()
  const { videoRequestId } = router.query
  const { videoRequest, reload } = useVideoRequest(videoRequestId)
  const videoIsReady = isFinishedVideoRequest(videoRequest)
  const videoIsErrored = videoRequest.state === 'error'

  if (!videoIsReady) {
    return (
      <CenterBox>
        <CircularProgress />
        <br />
        Vídeo está renderizando...
      </CenterBox>
    )
  }

  if (videoIsErrored) {
    return (
      <CenterBox>
        <Alert severity="error">
          <AlertTitle>Não foi possível exibir o vídeo</AlertTitle>
          {videoRequest.message || 'Ocorreu um erro no processamento do vídeo.'}
          {videoRequest.canRetry && <Button onClick={reload}>Tentar novamente</Button>}
        </Alert>
      </CenterBox>
    )
  }

  return (
    <CenterBox>
      <video
        className="video"
        src={videoRequest.downloadURL}
        controls
      />
      <style jsx>
        {`
        .video {
          height: 100%;
          max-width: 100%;
        }
        `}
      </style>
    </CenterBox>
  )
}
