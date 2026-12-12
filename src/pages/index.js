import PropTypes from 'prop-types'
import { Alert } from '@mui/material'
import ProductSummary from '../components/ProductSummary'
import PreviewPlayer from '../components/preview-player/PreviewPlayer'
import { productData } from '../product'
import { retailService, allowedImage } from '../videomatikAPI'

// Only the fixed demo template is shared. Product details are never cached.
let cachedTemplate
let expiresAt = 0
async function getTemplate() {
  if (!cachedTemplate || Date.now() >= expiresAt) {
    expiresAt = Date.now() + 60000
    cachedTemplate = retailService().preview().catch((error) => {
      cachedTemplate = null
      throw error
    })
  }
  return cachedTemplate
}

export async function getServerSideProps({ query, res }) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (!query.data) return { props: { missing: true } }
  let product
  try {
    if (typeof query.data === 'string' && query.data.length <= 16384) {
      product = productData(JSON.parse(query.data), true)
    }
  } catch {
    product = null
  }
  if (!product) return { props: { invalid: true } }

  if (!process.env.VIDEOMATIK_SERVER_API_KEY) return { props: { product, offline: true } }
  if (!allowedImage(product.image)) return { props: { invalid: true } }
  try {
    const template = await getTemplate()
    return { props: { product, template } }
  } catch {
    return { props: { product } }
  }
}

export default function Home({
  missing, invalid, product, template, offline,
}) {
  if (missing) return <>URL Parameter (Data) is missing</>
  if (invalid) return <Alert severity="error">Confira os dados do produto e a origem da imagem.</Alert>
  if (!template) return <ProductSummary product={product} offline={offline} />
  return <PreviewPlayer template={template} data={product} />
}

Home.propTypes = {
  missing: PropTypes.bool,
  offline: PropTypes.bool,
  invalid: PropTypes.bool,
  product: PropTypes.object,
  template: PropTypes.object,
}
