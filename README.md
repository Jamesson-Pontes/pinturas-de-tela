# Alcântara • Pinturas em tela

[Visitar a galeria](https://pinturasdetela.pages.dev/)

Um dos meus primeiros projetos de desenvolvimento web, criado com apoio do Codex. A proposta foi dar ao artista um jeito de atualizar a própria vitrine pelo celular.

O visitante pode buscar uma obra, filtrar por disponibilidade, ampliar as fotos e pedir um orçamento pelo WhatsApp. No painel, o artista pode cadastrar e editar telas, definir preços em reais, indicar trabalhos de portfólio e remover itens.

## Como funciona

- HTML, CSS e JavaScript no navegador. O painel redimensiona as fotos antes do envio.
- Cloudflare Pages Functions valida a chave de administração e processa as alterações.
- Cloudflare D1 guarda os dados e as fotos. Os preços são salvos em centavos e o valor zero indica orçamento sob consulta.

## Rodar localmente

Com Node.js e npm instalados, copie `wrangler.example.toml` para `wrangler.toml` e configure o identificador do seu D1. Crie um arquivo local `.dev.vars` com `ADMIN_KEY` definida para uma chave aleatória de uso local.

```sh
npx wrangler d1 execute pinturasdetela-catalogo --local --file schema.sql
npx wrangler pages dev public
```

Para testar o Studio localmente, encerre o servidor da galeria e execute `npx wrangler pages dev app/site` na raiz do projeto. O Studio usa a API local quando acessado em localhost ou 127.0.0.1. A imagem de bastidores fica em public/atelie.webp e deve ser fornecida pelo ateliê.

## Publicação

O [Studio](https://alcantara-gestao.pages.dev/) é um aplicativo web separado. A pasta app/site é publicada em outro projeto Pages. O aplicativo usa a API da galeria para alterar o catálogo, o telefone, a capa e o texto de apresentação. Configure ADMIN_KEY como segredo no projeto da galeria. Para usar outros domínios, ajuste a origem permitida na API, o endereço da loja no Studio, o redirecionamento de /painel e os cabeçalhos de segurança.

O visitante pode guardar referências no navegador e pedir um orçamento pelo WhatsApp. O carrinho mantém as quantidades no navegador, confere os preços atuais e monta uma mensagem com o subtotal, referências, medidas e itens sob consulta. O envio pelo WhatsApp depende da confirmação do cliente. A seleção não reserva peças.

As pinturas e fotografias da galeria são do [perfil Alcântara](https://www.instagram.com/pinturas_de_tela/). O repositório contém o código e a estrutura do banco.

