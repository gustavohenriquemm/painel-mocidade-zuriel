# Painel Administrativo — Mocidade Zuriel

Painel responsivo para gestão dos membros da Mocidade Zuriel, com identidade visual em preto e dourado.

## Funcionalidades

- Dashboard com indicadores e gráficos calculados pelos cadastros
- Cadastro, edição, visualização e exclusão de membros
- Filtros por nome, idade, bairro, função e status de batismo
- Acompanhamento da jornada de batismo
- Próximos aniversariantes
- Relatórios e exportação compatível com Excel
- Banco de dados D1 e acesso administrativo privado
- Layout adaptado para computador, tablet e celular

## Desenvolvimento local

```bash
npm ci
npm run build
npm run dev
```

No ambiente local do Sites, abra `/signin-with-chatgpt?return_to=/` para autenticar o administrador de teste.

## Acesso acadêmico da UniFECAF

A rota `/avaliacao` usa o código armazenado no segredo `ZURIEL_UNIFECAF_REVIEW_CODE`. O acesso tem validade até 31 de dezembro de 2027 no horário de São Paulo. A sessão dura até oito horas e respeita o limite de validade.

A rota exibe o painel de demonstração com dados fictícios. O HTML incorporado funciona em memória e não consulta as APIs de membros, liderança, financeiro ou projetos. Os acessos administrativos da igreja continuam sendo gerenciados no painel normal.
