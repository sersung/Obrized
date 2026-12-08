# BuildrAI — Deploy em produção (Vercel + Supabase)

Stack: Next.js 16 · NextAuth (email/senha) · Supabase Postgres · Gemini (IA) · Stripe (assinaturas) · SMTP (emails).

## 1. Banco (Supabase)
1. Crie um projeto em supabase.com.
2. SQL Editor → cole e rode `supabase/migrations/20260208_init_postgres.sql` (cria as 12 tabelas, índices e RLS).
3. Settings → API: copie `Project URL` e a chave `service_role`.
   A `service_role` fica **somente no servidor** (nunca em `NEXT_PUBLIC_*`).

## 2. Variáveis na Vercel
| Variável | Descrição |
|---|---|
| `NEXTAUTH_URL` | URL pública (https://seudominio.com) |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` |
| `NEXT_PUBLIC_APP_URL` | mesma URL pública |
| `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` | passo 1 |
| `GEMINI_API_KEY` | IA: orçamento, contratos, segurança, cronograma |
| `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | cobrança |
| `STRIPE_PRICE_STARTER_MONTHLY/ANNUAL`, `STRIPE_PRICE_PRO_MONTHLY/ANNUAL` | rode `node setup-stripe.js` para criar |
| `EMAIL_HOST/PORT/USER/PASS/FROM` | SMTP (envio de orçamentos/faturas) |

Sem `SUPABASE_URL`+`SUPABASE_SERVICE_KEY` o app usa SQLite local (`.data/obrized.db`) — só para desenvolvimento/VPS.
Em produção o usuário demo **não** é criado.

## 3. Stripe
Webhook: `https://seudominio.com/api/stripe/webhook` com eventos `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.

## 4. Publicar
Importe o repositório na Vercel (framework Next.js) e faça o deploy. Alternativa: `docker compose up` (usa SQLite em volume).

## Checklist pré-lançamento
- [ ] Migração rodada e variáveis configuradas
- [ ] Cadastro → login → criar cliente/projeto/recibo em produção
- [ ] Checkout Stripe de teste + webhook recebido
- [ ] Domínio + HTTPS, páginas /terms e /privacy revisadas

## Planos e limites (fonte: `lib/plans.ts`)
| Plano | Assistente IA e rotas de IA | Mensagens IA/mês | Projetos |
|---|---|---|---|
| Free | bloqueado (402) | 0 | 3 |
| Starter | liberado | 150 | 25 |
| Pro | liberado | 1500 | ilimitado |

Free mantém: levantamento de materiais manual (`/materials`), recibos, projetos, clientes, jobs, orçamentos.
O plano é lido do banco (`profiles`) no servidor. Em produção o checkout "mock" é desativado: sem `STRIPE_SECRET_KEY` ninguém consegue assinar.
Rode também `supabase/migrations/20260209_assistant_materials.sql`.

## E-mail (recuperação de senha e confirmação)
- Rode também `supabase/migrations/20260210_auth_tokens.sql` (usuários já existentes ficam como verificados).
- Configure `EMAIL_HOST/PORT/USER/PASS/FROM` e `NEXT_PUBLIC_APP_URL` (os links usam essa URL).
- Com SMTP configurado, o assistente de IA exige e-mail confirmado. Sem SMTP o app não bloqueia (útil em dev, onde o link aparece no console).
- Tokens: 256 bits, guardados com hash SHA-256, uso único (reset 1h, confirmação 24h).

## Limite de tentativas
Rode `supabase/migrations/20260211_rate_limits.sql`. Limites (janela fixa, guardados no banco): login 8/15 min por e-mail e 40/15 min por IP; cadastro e recuperação de senha 5/h por IP; assistente 20 mensagens/min por usuário.

## Testes
`npm test` (vitest; usa SQLite temporário): isolamento entre contas, limites do plano Free, cotas de IA, tokens de e-mail/senha, rate limit e ferramentas do assistente.

## Stripe (passo a passo)
1. `node setup-stripe.js sk_test_...` cria os produtos/preços e imprime os `STRIPE_PRICE_*` para a Vercel.
2. Cadastre o webhook (`/api/stripe/webhook`) e copie o `STRIPE_WEBHOOK_SECRET`.
3. Teste com cartão `4242 4242 4242 4242`: o plano deve mudar em `/settings` sem recarregar a página manualmente.
Observação: assinatura com status diferente de `active` (ex.: `past_due`) é tratada como plano Free.

## Conteúdo do site
Todas as afirmações do site foram reduzidas ao que o produto faz hoje. Antes de divulgar, defina `NEXT_PUBLIC_CONTACT_EMAIL` (usado na política de privacidade) e revise `/terms` e `/privacy` com um profissional.
