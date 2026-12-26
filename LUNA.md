# Luna no Cloudflare Pages

O código da loja fica na raiz. A pasta tf-preview é uma demonstração com dados locais e não deve ser publicada. O painel autenticado da raiz usa Supabase. Antes de usar os vínculos de fotos, aplique a migração de product_media em supabase/migrations.

## Ativação no ambiente de prévia

1. Verifique no painel Cloudflare se a conta está no Workers Free. Em planos pagos pode haver cobrança além da franquia. O código não detecta o plano.
2. Em Workers & Pages, abra o projeto da loja. Em Settings, escolha Preview. Adicione o binding Workers AI com o nome AI e a variável de servidor LUNA_FREE_ENABLED com valor 1. Não use prefixo VITE_ nem chaves no navegador.
3. Quando a publicação de teste for autorizada, faça o build a partir da raiz com npm run build, saída dist, incluindo a pasta functions na implantação do Pages. Um envio apenas dos arquivos estáticos não instala a função. Restrinja a rota /api/luna por taxa no Cloudflare antes de abrir ao público. A limitação em memória é apenas por instância.
4. Verifique se GET /api/luna retorna configured igual a true. Isso confirma a configuração, não o saldo nem a disponibilidade. Teste uma sugestão e confirme no navegador o POST /api/luna com status 200, texto e índices do catálogo. Teste também uma peça sem composição conhecida.
5. Para desligar a IA, remova LUNA_FREE_ENABLED ou use 0 e reimplante. Sem a função ou em caso de erros, a loja continua no modo catálogo.

A função recebe apenas dados públicos das opções filtradas e contexto curto da conversa. Não adicione cadastro, telefone ou dados do pedido ao contexto. O endpoint não registra conversas em banco. O limite da conta é compartilhado. Consulte o consumo no painel Workers AI.

Documentação https://developers.cloudflare.com/pages/functions/bindings/ e https://developers.cloudflare.com/workers-ai/platform/pricing/
