# Bom dia com JESUS

Portal de estudos (PWA) para ler a Bíblia inteira em 365 dias, em ordem cronológica.

- Leitura do dia com resumo do trecho e links para cada capítulo (NVI, bible.com)
- Marcar como lido, progresso, sequência de dias e "sol que nasce" conforme a leitura avança
- Momento com Deus (orar, ler, refletir) e diário de reflexões
- Jornada completa por períodos da história bíblica, com busca
- Funciona offline e pode ser instalado no celular (Android e iPhone)

O progresso fica salvo no próprio aparelho (localStorage). Use "Cópia de segurança" em Ajustes para levar para outro aparelho.

Autor: Prof. Eber Santana · @prof.ebersantana

## Salvar o progresso numa planilha do Google

O app pode sincronizar o progresso e o diário com uma planilha (aba **Progresso**: Usuário, Dia, Leitura, Lido em, Versículo, Reflexão, Atualizado em).

1. Abra a planilha e vá em **Extensões → Apps Script**.
2. Apague o que estiver lá e cole o conteúdo de [`apps-script/Code.gs`](apps-script/Code.gs). Salve.
3. Clique em **Implantar → Nova implantação → App da Web**.
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
4. Autorize o acesso e copie o **URL do app da Web** (termina em `/exec`).
5. No app, em **Ajustes → Salvar na planilha do Google**, cole o link, digite seu nome e toque em **Conectar e sincronizar**.

Use o mesmo nome em todos os aparelhos para continuar de onde parou. Se mudar o código do script, crie uma nova versão em **Implantar → Gerenciar implantações** para manter o mesmo link.
