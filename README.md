# Painel Administrativo Clã BOPEbr

## Estado desta versão

Esta entrega contém o painel público de consulta do Clash of Clans, adaptado para ser servido como página inicial estática pela Vercel.

- Arquivo principal: `index.html`
- Não requer instalação de dependências ou banco de dados para exibir os dados já incorporados.
- Não contém telefones dos membros.
- Os dados exibidos são uma fotografia da planilha usada na geração desta versão. Alterações futuras na planilha não aparecem automaticamente.

## Publicação na Vercel

O projeto está preparado para hospedagem estática: mantenha `index.html` na raiz do repositório e use as configurações automáticas da Vercel, sem comando de build e sem diretório de saída adicional.

## Limitação importante

A área administrativa com autenticação real, importação persistente de Excel, histórico de versões e restauração ainda não está implementada nesta versão. Não coloque senha no HTML ou JavaScript: isso não protegeria o acesso. Para habilitar essa função será necessário um serviço de autenticação e armazenamento no servidor, ou um fluxo de atualização via GitHub Actions com permissões restritas.

## Custos

Esta estrutura estática não exige serviços pagos. O uso da Vercel Hobby está sujeito aos limites e termos do plano gratuito. Não habilite recursos pagos nem adicione método de pagamento para este projeto.
