-- Usta Studio — PostgreSQL schema for Neon / Supabase.
-- The local JSON database (data/db.json) stores exactly these entities.

create table if not exists projects (
  id          text primary key,
  name        text not null,
  niche       text not null check (niche in ('news', 'shop', 'landing', 'corporate')),
  template_id text not null,
  theme       jsonb not null,
  updated_at  timestamptz not null default now()
);

create table if not exists pages (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  slug        text not null,
  title       jsonb not null,            -- { "ru": "...", "uz": "..." }
  position    integer not null default 0,
  unique (project_id, slug)
);

create table if not exists blocks (
  id               text primary key,
  page_id          text not null references pages(id) on delete cascade,
  type             text not null,
  position         integer not null default 0,
  hidden           boolean not null default false,
  content          jsonb not null,       -- { "ru": {...}, "uz": {...} }
  media            jsonb not null default '{}',
  props            jsonb not null default '{}',
  style            jsonb not null,       -- desktop StyleSettings
  responsive       jsonb not null default '{}', -- { "tablet": {...}, "mobile": {...} }
  custom_block_id  text,
  adapt_palette    boolean not null default false
);
create index if not exists blocks_page_idx on blocks(page_id, position);

create table if not exists categories (
  id          text primary key,
  project_id  text not null references projects(id) on delete cascade,
  slug        text not null,
  name        jsonb not null,
  unique (project_id, slug)
);

create table if not exists items (
  id           text primary key,
  project_id   text not null references projects(id) on delete cascade,
  category_id  text references categories(id) on delete set null,
  slug         text not null,
  kind         text not null check (kind in ('article', 'product')),
  image        text not null default '',
  price_uzs    bigint,
  title        jsonb not null,
  excerpt      jsonb not null,
  body         jsonb not null,
  badge        jsonb not null default '{}',
  published    boolean not null default true,
  date         date not null default current_date,
  unique (project_id, slug)
);
create index if not exists items_category_idx on items(category_id);

-- Blocks received from the Chrome extension (POST /api/blocks/import)
create table if not exists custom_blocks (
  id                text primary key,
  name              text not null,
  category          text not null check (category in ('hero', 'features', 'pricing', 'testimonials', 'cta', 'footer', 'custom')),
  source_url        text not null default '',
  domain            text not null default '',
  preview_image     text not null default '',
  html              text not null,       -- sanitized HTML + Tailwind classes with data-field="..."
  design_prompt     text not null default '',
  fields            jsonb not null,      -- { "ru": {...}, "uz": {...} }
  translated        boolean not null default false,
  translation_error text,
  created_at        timestamptz not null default now()
);
create index if not exists custom_blocks_created_idx on custom_blocks(created_at desc);

-- Uploaded media (files themselves live in object storage or public/uploads)
create table if not exists media (
  name        text primary key,
  url         text not null,
  size        integer not null,
  width       integer,
  height      integer,
  created_at  timestamptz not null default now()
);
