-- Facilitador Ioratte: tabelas, login e permissoes
create table public.pessoas (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text not null default '' check (char_length(nome) <= 80),
  situacao text not null default 'pendente' check (situacao in ('pendente','ativo','bloqueado')),
  admin boolean not null default false,
  criado timestamptz not null default now()
);
create table public.carros (
  id text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
  nome text not null check (char_length(nome) between 1 and 60),
  texto text not null default '',
  oferta text not null default '',
  validade date,
  ordem double precision not null default 0,
  fotos jsonb not null default '[]',
  ficha text not null default ''
);
create table public.avisos (
  id text primary key,
  valor jsonb not null
);
alter table public.pessoas enable row level security;
alter table public.carros enable row level security;
alter table public.avisos enable row level security;

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

create function privado.ativo() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.pessoas p where p.id = (select auth.uid()) and p.situacao = 'ativo') $$;
create function privado.admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.pessoas p where p.id = (select auth.uid()) and p.situacao = 'ativo' and p.admin) $$;
revoke all on function privado.ativo(), privado.admin() from public;
grant execute on function privado.ativo(), privado.admin() to authenticated;

-- Conta nova entra pendente. So a primeira conta de todas vira administradora.
create function privado.nova_pessoa() returns trigger language plpgsql security definer set search_path = '' as $$
declare primeira boolean;
begin
  perform pg_advisory_xact_lock(47821);
  primeira := not exists (select 1 from public.pessoas);
  insert into public.pessoas (id, email, nome, situacao, admin)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'nome', ''), 80),
          case when primeira then 'ativo' else 'pendente' end, primeira);
  return new;
end $$;
revoke all on function privado.nova_pessoa() from public;
create trigger ao_criar_conta after insert on auth.users for each row execute function privado.nova_pessoa();

revoke all on public.pessoas, public.carros, public.avisos from anon, authenticated;
grant select on public.pessoas to authenticated;
grant update (situacao) on public.pessoas to authenticated;
grant select, insert, update, delete on public.carros, public.avisos to authenticated;

create policy ver on public.pessoas for select to authenticated using (id = (select auth.uid()) or (select privado.admin()));
-- O administrador nao consegue bloquear a si mesmo
create policy liberar on public.pessoas for update to authenticated
  using ((select privado.admin()) and id <> (select auth.uid())) with check ((select privado.admin()) and id <> (select auth.uid()));

create policy ver on public.carros for select to authenticated using ((select privado.ativo()));
create policy criar on public.carros for insert to authenticated with check ((select privado.admin()));
create policy mudar on public.carros for update to authenticated using ((select privado.admin())) with check ((select privado.admin()));
create policy apagar on public.carros for delete to authenticated using ((select privado.admin()));
create policy ver on public.avisos for select to authenticated using ((select privado.ativo()));
create policy criar on public.avisos for insert to authenticated with check ((select privado.admin()));
create policy mudar on public.avisos for update to authenticated using ((select privado.admin())) with check ((select privado.admin()));
create policy apagar on public.avisos for delete to authenticated using ((select privado.admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('arquivos', 'arquivos', false, 20971520, array['image/jpeg','image/png','image/webp','application/pdf']);
create policy fac_ver on storage.objects for select to authenticated using (bucket_id = 'arquivos' and (select privado.ativo()));
create policy fac_criar on storage.objects for insert to authenticated with check (bucket_id = 'arquivos' and (select privado.admin()));
create policy fac_apagar on storage.objects for delete to authenticated using (bucket_id = 'arquivos' and (select privado.admin()));
