create table public.exe_blog_articles (
 slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 88),
 title text not null check(length(trim(title)) between 8 and 110),
 summary text not null check(length(trim(summary)) between 40 and 220),
 body text not null check(length(trim(body)) between 200 and 50000),
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.exe_blog_articles enable row level security;
revoke all on public.exe_blog_articles from public, anon, authenticated;
grant select on public.exe_blog_articles to anon, authenticated;
grant insert(slug,title,summary,body,published),update(title,summary,body,published,updated_at) on public.exe_blog_articles to authenticated;
create policy published_articles on public.exe_blog_articles for select to anon,authenticated using(published);
create policy editorial on public.exe_blog_articles for all to authenticated
 using((select luiza_private.exe_owner())) with check((select luiza_private.exe_owner()));
create index exe_blog_public_date on public.exe_blog_articles (updated_at desc) where published;
