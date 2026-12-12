# Integração de varejo

- Mantenha o contrato do Pages Router, a incorporação em iframe e os links antigos de acompanhamento. Use Node.js 22 e npm.
- Somente o código de servidor em `getServerSideProps` e nas duas rotas legadas de `pages/api` pode usar o adaptador de vídeo. Mantenha a chave em variável privada do servidor, fora de URLs, propriedades de página e configuração pública do Next.
- O cache de um minuto guarda só o modelo. A personalização clona os dados para cada produto. Use o player leve sem expressões e caminhos definidos no modelo local.
- A criação exige JSON da mesma origem, o modelo fixo e uma imagem de domínio aprovado. O acompanhamento valida a composição e o pedido e retorna apenas estado e link final.
- Preserve o resumo sem credencial, o envio quando apenas a prévia falha e a nova tentativa em links existentes. Teste com dados fictícios e chamadas simuladas antes de publicar.
