# Atualização 2.2 — execução somente depois da aprovação
A prévia Cloudflare usa catálogo público e dados locais, sem escrever no Supabase oficial.
1. Faça backup e teste os scripts em projeto Supabase separado. Os scripts ainda não foram executados no banco de produção.
2. Aplique `tf22_operations.sql` e depois `tf22_descriptions.sql` em uma migração controlada. Os nomes das políticas existentes precisam ser reconferidos; consulte os avisos de segurança e desempenho, e teste autenticação do painel, leitura anônima, permissões e baixa de estoque.
3. Verifique a proteção contra senhas vazadas na configuração de Auth; habilite se disponível no plano, com autorização prévia caso exija custo. A migração não muda configuração de conta nem plano.
4. Publique o código somente após validar o banco. A venda é registrada manualmente como confirmada pela equipe, sem registrar nome/telefone/endereço no banco. A sacola continua enviando a intenção pelo WhatsApp, sem prometer ou reservar estoque.
5. Em caso de falha antes de COMMIT a transação é revertida. Não aplique repetidamente em produção sem revisar o estado do banco e os registros.
