# Facilitador Ioratte

Tela e extensão do Chrome para vendedores: carros, fotos, fichas, ofertas do mês e monitor do LeadMob.

## Instalar

Precisa de um computador com Google Chrome.

**[Baixar a extensão](https://github.com/rafaelioratte-hub/facilitador/raw/main/Facilitador.zip)**

1. Clique com o botão direito no arquivo baixado e escolha **Extrair tudo**. Guarde a pasta num lugar fixo, como Documentos: se ela for apagada, a extensão para.
2. No Chrome, abra **chrome://extensions**
3. Ligue o **Modo do desenvolvedor**, no canto direito.
4. Clique em **Carregar sem compactação** e escolha a pasta **Facilitador**, a que tem o arquivo manifest.json dentro.
5. Clique no quebra-cabeça do Chrome e fixe o **Facilitador Ioratte**.
6. Clique no ícone vermelho do carrinho e depois em **Criar conta**. O administrador precisa liberar seu acesso.
7. Entre no LeadMob neste mesmo Chrome. Para ver a janelinha por cima de tudo, clique em **Flutuar**.

A extensão só conta clientes com mensagem e leads no bolsão, em duas páginas do seu LeadMob. Os números ficam no seu computador.

## Arquivos

- `index.html`, `tela.js`, `tela.css`: a tela. Mudou aqui, muda para todos.
- `extensao/`: a extensão do Chrome. Só lê os números do LeadMob de quem está usando.
- `banco.sql`: tabelas e permissões do banco.

Ofertas, descritivos e contas ficam no banco, não aqui.
