-- Anonymous learner profile: no name or e-mail is collected.
create table learner (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  ui_lang text not null check (ui_lang in ('fr','en','pt','de')),
  level text not null check (level in ('A0','A1','A2','B1')),
  exam_date date,
  minutes_per_day int not null check (minutes_per_day between 5 and 180),
  created_at timestamptz not null default now()
);
create table consent (
  learner_id uuid not null references learner on delete cascade,
  kind text not null check (kind in ('record','luxasr')),
  granted boolean not null,
  updated_at timestamptz not null default now(),
  primary key (learner_id, kind)
);
create table audio (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('native','synthetic')),
  voice text not null check (voice = 'lb'),       -- Luxembourgish voices only
  source text not null,
  source_url text
);
-- One recording can exist in several formats (Ogg for most browsers, AAC for older Safari).
create table audio_file (
  audio_id uuid not null references audio on delete cascade,
  mime text not null check (mime in ('audio/ogg','audio/mp4','audio/aac','audio/mpeg','audio/webm','audio/wav')),
  bytes bytea not null,
  primary key (audio_id, mime)
);
create table lb_text (
  id text primary key,
  kind text not null check (kind in ('word','sentence')),
  lb text not null,
  ipa text,
  translations jsonb not null default '{}',
  -- 'lod': from the dictionary; 'app': written for this app, shown as not reviewed; 'reviewed': checked by a teacher.
  translation_origin text not null default 'app' check (translation_origin in ('lod','app','reviewed')),
  status text not null default 'needs_review' check (status in ('from_source','needs_review','approved')),
  source text,
  source_url text,
  reviewed_by text,
  reviewed_at timestamptz,
  audio_id uuid references audio on delete set null,
  -- "from source" needs a source link; "approved" needs a named reviewer.
  check (status <> 'from_source' or source_url is not null),
  check (status <> 'approved' or (reviewed_by is not null and reviewed_at is not null))
);
-- The learner-facing app reads only this view.
create view published_text as select * from lb_text where status in ('from_source','approved');

create table lesson (
  id text primary key,
  level text not null check (level in ('A1','A2','B1')),
  position int not null,
  title jsonb not null,
  body jsonb not null,
  unique (level, position)
);
create table lesson_text (
  lesson_id text not null references lesson on delete cascade,
  text_id text not null references lb_text on delete cascade,
  position int not null,
  primary key (lesson_id, text_id)
);
create table lesson_progress (
  learner_id uuid not null references learner on delete cascade,
  lesson_id text not null references lesson on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (learner_id, lesson_id)
);
create table card (
  learner_id uuid not null references learner on delete cascade,
  text_id text not null references lb_text on delete cascade,
  reps int not null, interval_days int not null, ease real not null, lapses int not null,
  due_at timestamptz not null,
  primary key (learner_id, text_id)
);
create table activity (
  id bigint generated always as identity primary key,
  learner_id uuid not null references learner on delete cascade,
  skill text not null check (skill in ('vocabulary','listening','speaking','grammar')),
  score real check (score between 0 and 1),
  local_day date not null,
  created_at timestamptz not null default now()
);
create index on activity (learner_id, local_day);

create table exercise (
  id text primary key,
  kind text not null check (kind in ('speaking','listening')),
  position int not null,
  text_id text not null references lb_text on delete cascade,
  body jsonb not null
);
