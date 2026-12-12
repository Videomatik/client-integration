import { useState } from 'react'
import PropTypes from 'prop-types'
import {
  Alert, Box, Button, Typography,
} from '@mui/material'
import { getCustomJSON } from '../template'
import RenderVideoButton from './RenderVideoButton'

export default function ProductSummary({ product, offline = false }) {
  const [imageFailed, setImageFailed] = useState(false)
  const { texts } = getCustomJSON(product)
  return (
    <Box p={2} maxWidth={460} mx="auto" textAlign="center">
      <Box
        borderRadius={3}
        bgcolor="#fff"
        sx={{ overflow: 'hidden', overflowWrap: 'anywhere', border: '1px solid #e4e6e8' }}
      >
        <Box p={3}>
          {!offline && !imageFailed && (
            <Box
              component="img"
              src={product.image}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              sx={{ maxWidth: '100%', maxHeight: '22vh', objectFit: 'contain' }}
            />
          )}
          <Typography variant="h5" component="h1" fontWeight={700}>
            {product.name || 'Seu produto'}
          </Typography>
          {product.description && (
            <Typography variant="body2" mt={1} color="text.secondary">
              {product.description}
            </Typography>
          )}
        </Box>
        <Box bgcolor="#aa1e0d" color="white" p={2}>
          <Typography variant="h4" component="p" fontWeight={700}>{texts[1].value}</Typography>
          <Typography>{texts[0].value}</Typography>
        </Box>
      </Box>
      <Alert severity="warning" sx={{ mt: 2, textAlign: 'left' }}>
        {offline
          ? 'A prévia animada e a geração de vídeos estão indisponíveis no momento. Nenhum pedido foi enviado.'
          : 'A prévia está indisponível no momento. Você ainda pode solicitar o vídeo.'}
      </Alert>
      <Box display="flex" alignItems="center" justifyContent="center" gap={1} flexWrap="wrap" mt={2}>
        <Button onClick={() => window.location.reload()}>Tentar novamente</Button>
        <RenderVideoButton productData={product} disabled={offline} />
      </Box>
    </Box>
  )
}

ProductSummary.propTypes = {
  product: PropTypes.object.isRequired,
  offline: PropTypes.bool,
}
