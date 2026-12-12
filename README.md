# Integração de varejo

A demonstração recebe um produto na URL e usa um único modelo de oferta. A rota `/test` monta o exemplo dentro de um iframe. Instale o Node.js 22 e execute `npm ci`, `npm run dev` e abra [a página de teste](http://localhost:3000/test).

## Dados de entrada

Passe `encodeURIComponent(JSON.stringify(produto))` no parâmetro `data` de `/`. Use dados públicos, pois a URL fica no histórico do navegador. A imagem deve usar HTTPS. O preço aceita vírgula ou ponto decimal, sem separador de milhar.

```js
const produto = {
  name: 'Café especial',
  price: '125,50',
  description: 'Caixa com 10 unidades',
  image: 'https://imagens.example/cafe.png',
}
```

## Configuração

Sem chave, o site exibe o resumo do produto, mantém os endereços de acompanhamento e indica quando é possível tentar de novo. Nesse modo, o servidor não consulta os serviços de vídeo. O exemplo de imagem é ilustrativo.

Antes de ativar a geração, confirme que a API, o player e as imagens pertencem ao operador atual e funcionam. Revogue a chave antiga, use uma conta dedicada à demonstração e limite suas permissões e cota. Configure apenas no servidor de produção ou em `.env.local` no desenvolvimento.

- `VIDEOMATIK_SERVER_API_KEY` recebe uma chave nova e exclusiva. A variável antiga do navegador não ativa o serviço.
- `DEMO_IMAGE_HOSTS` aceita nomes de hosts HTTPS adicionais aprovados, separados por vírgula, sem esquema, caminho ou curingas. A origem padrão do modelo é `storage.videomatik.com.br`. Para testar o exemplo, substitua o domínio ilustrativo e autorize a origem real.

Se só a prévia falhar, o botão de geração continua disponível. Links existentes usam `/render/<id>`. A página mantém a assinatura do arquivo e oferece nova tentativa em caso de indisponibilidade.

## Verificação

Execute `npm run lint:fix`, `npm test` e `npm run build`. Teste sem credencial e com serviço simulado. Evite pedidos reais e valores de produção em testes. A instalação da Vercel usa `npm ci` com o lockfile do projeto.
