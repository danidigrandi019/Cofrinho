# Cofrinho

Painel de economia pessoal com acesso pelo Google e histórico sincronizado entre dispositivos. O saldo é calculado em centavos a partir das entradas e retiradas. A projeção da meta considera o ritmo recente de economia e permite simular depósitos futuros.

## Recursos

- **Início** reúne o saldo, o resumo do mês, a meta selecionada, o gráfico e o histórico. A calculadora permite lançar dinheiro novo ou conferir a diferença entre o saldo registrado e a contagem física.
- **Metas** permite redistribuir reservas sem alterar o histórico. O saldo livre é a diferença entre o saldo total e as reservas. A previsão considera toda a economia líquida futura aplicada à meta em foco.
- **Análises** compara depósitos em períodos equivalentes e apresenta o melhor resultado mensal, o calendário e as conquistas. A sequência permanece ativa até o fim do dia seguinte ao último depósito.
- **Perfil** reúne tema, privacidade, backup e opções da conta.

## Dados e acesso

O cliente em JavaScript usa Neon Auth e a API PostgREST do Neon. Cada conta possui um registro no PostgreSQL com histórico, metas, conquistas, revisão e a cópia anterior à última restauração. A política de segurança por linha compara o proprietário com a identidade do token. O banco incrementa a revisão e o cliente condiciona cada alteração à versão lida.

Somente as preferências de exibição ficam no armazenamento local do aplicativo. Um backup JSON contém dados pessoais e deve ser guardado em local seguro.

## Importação

No cofrinho antigo, abra **Backup → Baixar backup**. Entre na conta desejada no novo aplicativo e escolha **Perfil → Backup e restauração → Restaurar backup**. Confira o saldo e a quantidade de registros. A confirmação substitui as metas, as conquistas e o histórico da conta. Em arquivos antigos, a primeira meta recebe até seu valor-alvo e o restante fica livre.

## Desenvolvimento

Use Node.js 22.12 ou posterior. Execute `npm install` e `npm run dev`. Os testes do cliente rodam com `npm test`. O comando `npm run build` executa os testes antes de gerar a pasta `dist`.

Para uma instalação independente, configure o Neon Auth com Google e a Data API com autenticação Neon sem permissões padrão. Execute `database/001_cofres.sql` uma vez no banco novo. Valide as políticas com `database/check.sql` em uma transação de teste. Use os dois endpoints públicos do seu ambiente em `src/cloud.js` e nas regras de conexão de `vercel.json`. Nunca inclua credenciais de banco no cliente.

## Publicação

O projeto usa o preset Vite na Vercel. Cadastre a origem HTTPS de produção entre os domínios confiáveis do Neon Auth. Mantenha as prévias isoladas da produção.
