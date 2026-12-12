import { useState } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'

export default function TestPage() {
  const [productName, setProductName] = useState('')
  const [productPrice, setProductPrice] = useState('')
  const [productDescription, setProductDescription] = useState('')
  const productJson = JSON.stringify({
    name: productName,
    price: productPrice,
    description: productDescription,
    image: 'https://storage.videomatik.com.br/videomatik/templates/oferta-varejo-nujyuua/assets/espykfb8--compressed-png.png',
  })
  return (
    <Box padding={2}>
      <Box display="flex" flexWrap="wrap" gap={1} pb={2}>
        <TextField
          id="product-name"
          fullWidth
          sx={{ flex: '1 1 180px' }}
          label="Produto"
          variant="outlined"
          value={productName}
          onChange={(event) => setProductName(event.target.value)}
        />

        <TextField
          id="product-price"
          fullWidth
          sx={{ flex: '1 1 180px' }}
          label="Preço"
          variant="outlined"
          value={productPrice}
          onChange={(event) => setProductPrice(event.target.value)}
        />
        <TextField
          id="product-description"
          fullWidth
          sx={{ flex: '1 1 180px' }}
          label="Descrição"
          variant="outlined"
          value={productDescription}
          onChange={(event) => setProductDescription(event.target.value)}
        />
      </Box>
      <div>
        <iframe
          title="test-page"
          style={{ height: '800px', width: '100%', maxWidth: '800px' }}
          src={`/?data=${encodeURIComponent(productJson)}`}
        />

      </div>
    </Box>
  )
}
