-- Schéma et politiques de base pour le livre d'or audio.
-- À exécuter dans le SQL Editor du projet Supabase neuf.
create table if not exists public.voice_messages (
  id uuid primary key default gen_random_uuid(),
  guest_name text,
  audio_path text not null,
  duration_seconds integer not null check (duration_seconds >= 1 and duration_seconds <= 180),
  created_at timestamptz not null default now()
);

alter table public.voice_messages enable row level security;

-- Les invités peuvent uniquement ajouter une ligne respectant les champs requis.
drop policy if exists "Public can submit voice message" on public.voice_messages;
create policy "Public can submit voice message"
on public.voice_messages for insert to anon
with check (
  audio_path is not null
  and length(trim(audio_path)) > 0
  and duration_seconds between 1 and 180
);

-- Les administrateurs connectés peuvent consulter les enregistrements.
drop policy if exists "Authenticated admins can read voice messages" on public.voice_messages;
create policy "Authenticated admins can read voice messages"
on public.voice_messages for select to authenticated
using (true);

grant usage on schema public to anon, authenticated;
grant insert on public.voice_messages to anon;
grant select on public.voice_messages to authenticated;

-- Créez le bucket voice-messages en mode PRIVATE dans Storage avant d'ajouter la policy.
drop policy if exists "Guests can upload audio" on storage.objects;
create policy "Guests can upload audio"
on storage.objects for insert to anon
with check (bucket_id = 'voice-messages');

drop policy if exists "Admins can read audio" on storage.objects;
create policy "Admins can read audio"
on storage.objects for select to authenticated
using (bucket_id = 'voice-messages');
