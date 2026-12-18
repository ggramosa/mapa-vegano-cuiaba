-- O app acessa o banco só pelo servidor, com a conexão Postgres.
-- Ligar o RLS sem políticas fecha as tabelas para a API REST pública do Supabase (chave anon/publishable).
ALTER TABLE "places" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "suggestions" ENABLE ROW LEVEL SECURITY;
