# BOPEbr | Painel Administrativo

Dashboard estático para acompanhar participação, pontuação, aderência e desempenho dos membros do clã BOPEbr no Clash of Clans.

**Painel publicado:** https://bopebr.vercel.app/

## Funcionalidades

- Visão geral dos indicadores do mês selecionado.
- Filtros por mês e jogador.
- Ranking mensal e relação de jogadores penalizados.
- Análise de aderência e evolução mensal.
- Acompanhamento separado de guerras, raides e Jogos de Clã.
- Elegibilidade para a Liga de Clãs.
- Verificação de integridade dos dados.
- Layout responsivo para desktop, tablet e celular.
- Aviso para girar o celular quando acessado em orientação vertical.
- Animações suaves de entrada dos cards e gráficos durante a rolagem, respeitando a preferência do sistema por movimento reduzido.

## Regras da Liga de Clãs

- A aderência mínima para elegibilidade é de **60%**. Quem atingir exatamente 60% também é elegível.
- A análise considera o mês selecionado.
- Jogadores com penalidade registrada são **inelegíveis**, independentemente do percentual de aderência.
- A aba Liga de Clãs apresenta separadamente os elegíveis, os jogadores abaixo da meta e os inelegíveis por penalidade.

## Estrutura do projeto

- `index.html`: estrutura da aplicação e navegação.
- `src/app.js`: lógica, cálculos, filtros e renderização das abas.
- `src/styles.css`: identidade visual, layout responsivo e animações.
- `src/data.js`: dados incorporados ao dashboard e assets associados.
- `Clash Tunado.xlsx`: planilha de origem dos indicadores.
- `scripts/update_dashboard_data.py`: conversor da planilha para o formato de dados utilizado pela aplicação.
- `.github/workflows/update-dashboard-data.yml`: automação para atualizar os dados.

## Atualização dos dados

Os dados exibidos são incorporados em `src/data.js`; o dashboard não lê a planilha diretamente no navegador.

O fluxo automatizado funciona assim:

1. Atualize e envie `Clash Tunado.xlsx para a branch `main`.
2. O GitHub Actions executa `scripts/update_dashboard_data.py`.
3. O script identifica as abas mensais, extrai atividades, pontuação, aderência e pesos, e atualiza o payload compactado em `src/data.js`.
4. O workflow valida o payload e cria um commit quando encontra alterações.
5. Com a integração GitHub–Vercel ativa, o commit em `main` inicia uma nova publicação do dashboard.

O workflow também pode ser iniciado manualmente em **GitHub → Actions → Atualizar dados do dashboard BOPEbr → Run workflow**. Use essa opção para executar a primeira atualização ou repetir o processamento sem enviar uma nova planilha.

O conversor utiliza os valores armazenados nas fórmulas do Excel. Abra e salve a planilha em um aplicativo compatível que atualize os resultados das fórmulas antes de enviá-la, para evitar dados calculados desatualizados.

## Desenvolvimento e publicação

O projeto é uma aplicação estática, sem banco de dados ou etapa de build. A publicação é feita pela Vercel a partir da branch `main`. O endereço de produção é https://bopebr.vercel.app/.

Para testar localmente, sirva a raiz do repositório com um servidor HTTP estático. Como a aplicação utiliza módulos JavaScript, abrir o arquivo `index.html` diretamente pelo sistema de arquivos pode não funcionar corretamente.

## Segurança e limitações

- A aplicação é destinada à consulta e não possui autenticação administrativa.
- Os dados incorporados em `src/data.js` são enviados ao navegador e podem ser inspecionados pelos visitantes.
- Não inclua senhas, credenciais, telefones ou outros dados pessoais desnecessários na planilha ou no payload publicado.
- A aplicação não possui edição de dados pelo site, banco de dados, trilha de auditoria ou controle de acesso por usuário.

## Custos

A aplicação foi estruturada para funcionar como site estático, sem exigir banco de dados ou serviços pagos adicionais. A hospedagem e as automações estão sujeitas aos limites e termos vigentes dos planos utilizados no GitHub e na Vercel.
