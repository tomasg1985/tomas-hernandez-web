create table if not exists public.project_ratings (
    project_type text not null check (project_type in ('web', 'design')),
    project_section text not null,
    project_id text not null,
    visitor_id uuid not null,
    rating smallint not null check (rating between 1 and 5),
    updated_at timestamptz not null default now(),
    primary key (project_type, project_section, project_id, visitor_id)
);

create table if not exists public.project_likes (
    project_type text not null check (project_type in ('web', 'design')),
    project_section text not null,
    project_id text not null,
    visitor_id uuid not null,
    liked boolean not null default true,
    updated_at timestamptz not null default now(),
    primary key (project_type, project_section, project_id, visitor_id)
);
