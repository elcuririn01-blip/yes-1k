# yes-1k
## Clima no Preço Certo

Quiz para instaladores de ar-condicionado e aplicativo de orçamentos em português.

Com Node.js 20 ou superior, execute `node servidor.cjs` e abra o endereço exibido no terminal. No Windows, `Abrir-Quiz.cmd` abre as duas páginas.

- A raiz `/` contém o quiz e a oferta.
- A rota `/app/` contém o aplicativo. Os dados ficam no navegador. Exporte uma cópia antes de trocar de dispositivo.
- Configure o preço e a URL HTTPS do checkout em `oferta.js`. O botão de compra permanece desativado sem essa URL.
- A rota do app não exige autenticação. Para restringir o acesso a compradores, configure o controle de acesso na hospedagem.

Execute `node test.cjs` para verificar os cálculos, a geração de PDF e as telas do quiz. O teste de voz simula a transcrição. Execute `node servidor.cjs --check` para verificar as rotas HTTP.
