-- ============================================================
-- 015_quran_canonical.sql
-- YHMS: Canonical Digital Qur'an Reference Database & Engine
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- 1. MUSHAF EDITIONS TABLE
create table if not exists public.quran_mushaf_editions (
    id                  uuid primary key default gen_random_uuid(),
    code                text not null unique,
    name_en             text not null,
    name_ar             text not null,
    page_count          int not null default 604 check (page_count > 0),
    script              text not null default 'uthmani',
    publisher           text,
    source_attribution  text,
    is_default          boolean not null default false,
    created_at          timestamptz not null default now()
);

-- 2. CANONICAL SURAHS TABLE
create table if not exists public.quran_surahs (
    number              int primary key check (number between 1 and 114),
    name_ar             text not null check (length(trim(name_ar)) > 0),
    name_en             text not null check (length(trim(name_en)) > 0),
    name_en_alt         text,
    ayah_count          int not null check (ayah_count >= 1),
    revelation_type     text not null check (revelation_type in ('meccan', 'medinan')),
    revelation_order    int check (revelation_order between 1 and 114),
    created_at          timestamptz not null default now()
);

-- 3. CANONICAL AYAHS TABLE
create table if not exists public.quran_ayahs (
    id                  uuid primary key default gen_random_uuid(),
    surah_number        int not null references public.quran_surahs(number) on delete cascade,
    ayah_number         int not null check (ayah_number >= 1),
    ayah_key            text not null unique,
    global_index        int not null unique check (global_index between 1 and 6236),
    text_uthmani        text not null check (length(trim(text_uthmani)) > 0),
    text_uthmani_simple text,
    juz_number          int not null check (juz_number between 1 and 30),
    hizb_number         int not null check (hizb_number between 1 and 60),
    rub_number          int not null check (rub_number between 1 and 240),
    sajdah              boolean not null default false,
    sajdah_number       int check (sajdah_number between 1 and 15),
    created_at          timestamptz not null default now(),
    unique (surah_number, ayah_number)
);

-- 4. AYAH PAGE MAPPINGS TABLE (EDITION SPECIFIC)
create table if not exists public.quran_ayah_pages (
    id                  uuid primary key default gen_random_uuid(),
    mushaf_edition_id   uuid not null references public.quran_mushaf_editions(id) on delete cascade,
    surah_number        int not null,
    ayah_number         int not null,
    page_number         int not null check (page_number between 1 and 604),
    created_at          timestamptz not null default now(),
    foreign key (surah_number, ayah_number) references public.quran_ayahs(surah_number, ayah_number) on delete cascade,
    unique (mushaf_edition_id, surah_number, ayah_number)
);

-- INDEXES
create index if not exists idx_quran_ayahs_surah_ayah on public.quran_ayahs (surah_number, ayah_number);
create index if not exists idx_quran_ayahs_global on public.quran_ayahs (global_index);
create index if not exists idx_quran_ayahs_juz on public.quran_ayahs (juz_number);
create index if not exists idx_quran_ayahs_hizb on public.quran_ayahs (hizb_number);
create index if not exists idx_quran_ayahs_rub on public.quran_ayahs (rub_number);
create index if not exists idx_quran_ayah_pages_edition_page on public.quran_ayah_pages (mushaf_edition_id, page_number);
create index if not exists idx_quran_ayah_pages_surah_ayah on public.quran_ayah_pages (mushaf_edition_id, surah_number, ayah_number);

-- HELPER FUNCTION: RANGE RESOLUTION ENGINE
create or replace function public.yhms_quran_resolve_range(
    p_surah_start int,
    p_ayah_start int,
    p_surah_end int,
    p_ayah_end int,
    p_mushaf_code text default 'madinah_qpc_604'
)
returns table (
    surah_start int,
    ayah_start int,
    surah_end int,
    ayah_end int,
    page_start int,
    page_end int,
    juz_start int,
    juz_end int,
    hizb_start int,
    hizb_end int,
    rub_start int,
    rub_end int,
    total_ayahs int,
    is_valid boolean,
    error_message text
)
language plpgsql
security definer
set search_path = public
as $$
declare
    v_edition_id uuid;
    v_start_global int;
    v_end_global int;
begin
    -- 1. Get mushaf edition
    select id into v_edition_id
    from public.quran_mushaf_editions
    where code = p_mushaf_code;

    if v_edition_id is null then
        return query select
            p_surah_start, p_ayah_start, p_surah_end, p_ayah_end,
            null::int, null::int, null::int, null::int, null::int, null::int, null::int, null::int,
            0, false, 'Invalid mushaf edition code: ' || coalesce(p_mushaf_code, 'null');
        return;
    end if;

    -- 2. Validate surah numbers
    if p_surah_start not between 1 and 114 or p_surah_end not between 1 and 114 then
        return query select
            p_surah_start, p_ayah_start, p_surah_end, p_ayah_end,
            null::int, null::int, null::int, null::int, null::int, null::int, null::int, null::int,
            0, false, 'Surah numbers must be between 1 and 114';
        return;
    end if;

    -- 3. Get start global index
    select global_index into v_start_global
    from public.quran_ayahs
    where surah_number = p_surah_start and ayah_number = p_ayah_start;

    if v_start_global is null then
        return query select
            p_surah_start, p_ayah_start, p_surah_end, p_ayah_end,
            null::int, null::int, null::int, null::int, null::int, null::int, null::int, null::int,
            0, false, 'Invalid start ayah ' || p_ayah_start || ' for surah ' || p_surah_start;
        return;
    end if;

    -- 4. Get end global index
    select global_index into v_end_global
    from public.quran_ayahs
    where surah_number = p_surah_end and ayah_number = p_ayah_end;

    if v_end_global is null then
        return query select
            p_surah_start, p_ayah_start, p_surah_end, p_ayah_end,
            null::int, null::int, null::int, null::int, null::int, null::int, null::int, null::int,
            0, false, 'Invalid end ayah ' || p_ayah_end || ' for surah ' || p_surah_end;
        return;
    end if;

    -- 5. Range sequence check
    if v_start_global > v_end_global then
        return query select
            p_surah_start, p_ayah_start, p_surah_end, p_ayah_end,
            null::int, null::int, null::int, null::int, null::int, null::int, null::int, null::int,
            0, false, 'Start position cannot be after end position';
        return;
    end if;

    -- 6. Resolve boundaries
    return query
    with range_ayahs as (
        select
            a.global_index,
            a.juz_number,
            a.hizb_number,
            a.rub_number,
            p.page_number
        from public.quran_ayahs a
        left join public.quran_ayah_pages p on p.mushaf_edition_id = v_edition_id
            and p.surah_number = a.surah_number
            and p.ayah_number = a.ayah_number
        where a.global_index between v_start_global and v_end_global
    )
    select
        p_surah_start,
        p_ayah_start,
        p_surah_end,
        p_ayah_end,
        min(page_number)::int as page_start,
        max(page_number)::int as page_end,
        min(juz_number)::int as juz_start,
        max(juz_number)::int as juz_end,
        min(hizb_number)::int as hizb_start,
        max(hizb_number)::int as hizb_end,
        min(rub_number)::int as rub_start,
        max(rub_number)::int as rub_end,
        count(*)::int as total_ayahs,
        true as is_valid,
        null::text as error_message
    from range_ayahs;
end;
$$;

-- ROW LEVEL SECURITY POLICIES
alter table public.quran_mushaf_editions enable row level security;
alter table public.quran_surahs enable row level security;
alter table public.quran_ayahs enable row level security;
alter table public.quran_ayah_pages enable row level security;

-- Public/Authenticated Read Access
drop policy if exists "quran_mushaf_editions_read" on public.quran_mushaf_editions;
create policy "quran_mushaf_editions_read" on public.quran_mushaf_editions for select to authenticated, anon using (true);

drop policy if exists "quran_surahs_read" on public.quran_surahs;
create policy "quran_surahs_read" on public.quran_surahs for select to authenticated, anon using (true);

drop policy if exists "quran_ayahs_read" on public.quran_ayahs;
create policy "quran_ayahs_read" on public.quran_ayahs for select to authenticated, anon using (true);

drop policy if exists "quran_ayah_pages_read" on public.quran_ayah_pages;
create policy "quran_ayah_pages_read" on public.quran_ayah_pages for select to authenticated, anon using (true);

-- Admin Write Policies
drop policy if exists "quran_mushaf_editions_admin" on public.quran_mushaf_editions;
create policy "quran_mushaf_editions_admin" on public.quran_mushaf_editions for all to authenticated
    using (public.yhms_is_super_admin()) with check (public.yhms_is_super_admin());

drop policy if exists "quran_surahs_admin" on public.quran_surahs;
create policy "quran_surahs_admin" on public.quran_surahs for all to authenticated
    using (public.yhms_is_super_admin()) with check (public.yhms_is_super_admin());

drop policy if exists "quran_ayahs_admin" on public.quran_ayahs;
create policy "quran_ayahs_admin" on public.quran_ayahs for all to authenticated
    using (public.yhms_is_super_admin()) with check (public.yhms_is_super_admin());

drop policy if exists "quran_ayah_pages_admin" on public.quran_ayah_pages;
create policy "quran_ayah_pages_admin" on public.quran_ayah_pages for all to authenticated
    using (public.yhms_is_super_admin()) with check (public.yhms_is_super_admin());

-- GRANTS
grant select on public.quran_mushaf_editions to authenticated, anon;
grant select on public.quran_surahs to authenticated, anon;
grant select on public.quran_ayahs to authenticated, anon;
grant select on public.quran_ayah_pages to authenticated, anon;
grant execute on function public.yhms_quran_resolve_range to authenticated, anon;

commit;