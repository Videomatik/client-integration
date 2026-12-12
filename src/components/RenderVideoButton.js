import { useState } from 'react'
import { useRouter } from 'next/router'
import PropTypes from 'prop-types'
import { Alert, Box, Button } from '@mui/material'
import { templateId } from '../template'

export default function RenderVideoButton({ productData, disabled = false }) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(false)
  const router = useRouter()
  const renderVideo = async () => {
    if (isLoading || disabled) return
    setError(false)
    setIsLoading(true)
    try {
      const response = await fetch('/api/render-video', {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...productData, templateId }),
      })
      if (!response.ok) throw new Error()
      const { id } = await response.json()
      await router.push(`/render/${encodeURIComponent(id)}`)
    } catch {
      setError(true)
    } finally {
      setIsLoading(false)
    }
  }
  return (
    <Box textAlign="center">
      {error && <Alert severity="error">Não foi possível solicitar o vídeo. Tente novamente em instantes.</Alert>}
      <Button
        disabled={disabled || isLoading || !productData.name.trim()}
        onClick={renderVideo}
        variant="contained"
        color="secondary"
      >
        {isLoading ? 'Enviando…' : 'Render Video'}
      </Button>
    </Box>
  )
}

RenderVideoButton.propTypes = {
  productData: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
}
