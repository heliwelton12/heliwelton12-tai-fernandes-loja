# Luna no Cloudflare Pages

O código da loja fica na raiz. A pasta tf-preview é uma demonstração com dados locais e não deve ser publicada. O painel autenticado da raiz usa Supabase. Antes de usar os vínculos de fotos, aplique a migração de product_media em supabase/migrations.

## Estado da produção — 26/12/2026

Luna ativa no domínio oficial, com binding `AI` (Workers AI), `LUNA_FREE_ENABLED=1` e `LUNA_AI_GATEWAY_ID=luna-tai-fernandes` em Production e Preview. A migração de vínculos de fotos está aplicada. O diagnóstico e a inferência real foram verificados em produção. Para novas alterações, valide primeiro no Preview. A ativação não garante ausência de cobrança; confira a franquia e as configurações do gateway no painel Cloudflare.

## Ativação no ambiente de prévia

1. Verifique no painel Cloudflare se a conta está no Workers Free. Em planos pagos pode haver cobrança além da franquia. O código não detecta o plano.
2. Em Workers & Pages, abra o projeto da loja. Em Settings, escolha Preview. Adicione o binding Workers AI com o nome AI e a variável de servidor LUNA_FREE_ENABLED com valor 1. Não use prefixo VITE_ nem chaves no navegador.
3. Quando a publicação de teste for autorizada, faça o build a partir da raiz com npm run build, saída dist, incluindo a pasta functions na implantação do Pages. Um envio apenas dos arquivos estáticos não instala a função. Restrinja a rota /api/luna por taxa no Cloudflare antes de abrir ao público. A limitação em memória é apenas por instância.
4. Verifique se GET /api/luna retorna configured igual a true. Isso confirma a configuração, não o saldo nem a disponibilidade. Teste uma sugestão e confirme no navegador o POST /api/luna com status 200, texto e índices do catálogo. Teste também uma peça sem composição conhecida.
5. Para desligar a IA, remova LUNA_FREE_ENABLED ou use 0 e reimplante. Sem a função ou em caso de erros, a loja continua no modo catálogo.

A função recebe apenas dados públicos das opções filtradas e contexto curto da conversa. Não adicione cadastro, telefone ou dados do pedido ao contexto. O endpoint não registra conversas em banco. O limite da conta é compartilhado. Consulte o consumo no painel Workers AI.

Documentação https://developers.cloudflare.com/pages/functions/bindings/ e https://developers.cloudflare.com/workers-ai/platform/pricing/

## Proteção adicional de pré-publicação (26/12/2026)

- O servidor limita o corpo a 12.000 bytes de UTF-8, valida tipos e quantidade de campos, evita enviar e-mail/telefone detectados na pergunta e recusa chamadas de origem cruzada.
- Limites em memória por instância: 5 inferências por minuto e 30 por hora por IP, 1 simultânea por IP, 20 por minuto e 4 simultâneas no total. São proteções aproximadas e não se somam globalmente entre instâncias. Endereços não são gravados em banco nem enviados ao modelo.
- Se o provedor devolver um limite temporário, a instância entra em pausa; para o código de cota diária 3036, a pausa dura até a meia-noite UTC. O cliente respeita Retry-After e segue respondendo pelo catálogo. Nunca há uma segunda chamada ao modelo para contornar uma recusa.
- Para limitar tráfego em todas as instâncias, crie um AI Gateway dedicado gratuito, com **Standard billing**, autenticação ligada, cache e logs desativados e limite deslizante inicial sugerido de 30 chamadas a cada 10 minutos (ajuste conforme a demanda e a franquia). Não compre créditos nem mude o plano Workers Free. Defina LUNA_AI_GATEWAY_ID com o ID do gateway em Preview e Production e reimplante. O GET /api/luna informa gateway: true quando há um ID válido configurado, não confirma a criação ou as configurações do gateway; confirme com uma inferência real e no painel do gateway. Sem a variável, a proteção local permanece ativa e a inferência direta segue disponível.
- A conta Workers Free continua impondo a cota diária. Limites de requisições não garantem um orçamento exato de Neurons, pois cada resposta tem consumo variável.
