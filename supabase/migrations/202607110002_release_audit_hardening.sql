-- Release-audit hardening: narrow mutations, prevent rate-limit parameter abuse,
-- validate stroke point shapes, and provide an audited member-moderation RPC.

drop policy if exists "profile safe self update" on public.profiles;
create policy "profile safe self update" on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke update on public.profiles from authenticated;
grant update (username, display_name, avatar_url, bio, interests, updated_at) on public.profiles to authenticated;

create or replace function public.guard_profile_update() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_moderator() and (
    new.id is distinct from old.id or new.role is distinct from old.role or
    new.is_muted is distinct from old.is_muted or new.banned_until is distinct from old.banned_until or
    new.created_at is distinct from old.created_at
  ) then raise exception 'protected profile fields cannot be changed'; end if;
  return new;
end $$;
drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update before update on public.profiles for each row execute function public.guard_profile_update();

create or replace function public.guard_message_update() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if public.is_moderator() then return new; end if;
  if old.user_id <> auth.uid() or new.user_id is distinct from old.user_id or
     new.room_id is distinct from old.room_id or new.parent_id is distinct from old.parent_id or
     new.created_at is distinct from old.created_at or new.is_pinned is distinct from old.is_pinned or
     new.client_nonce is distinct from old.client_nonce then
    raise exception 'immutable message fields cannot be changed';
  end if;
  if new.body is distinct from old.body and old.created_at <= now() - interval '15 minutes' then
    raise exception 'message edit window has expired';
  end if;
  if new.status is distinct from old.status and not (old.status = 'active' and new.status = 'deleted') then
    raise exception 'invalid message status transition';
  end if;
  return new;
end $$;
drop trigger if exists messages_guard_update on public.messages;
create trigger messages_guard_update before update on public.messages for each row execute function public.guard_message_update();

create or replace function public.guard_stroke_update() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if public.is_moderator() then return new; end if;
  if old.user_id <> auth.uid() or new.id is distinct from old.id or new.board_id is distinct from old.board_id or
     new.board_version is distinct from old.board_version or new.user_id is distinct from old.user_id or
     new.tool is distinct from old.tool or new.color is distinct from old.color or new.width is distinct from old.width or
     new.opacity is distinct from old.opacity or new.points is distinct from old.points or
     new.bounding_box is distinct from old.bounding_box or new.metadata is distinct from old.metadata or
     new.client_nonce is distinct from old.client_nonce or new.created_at is distinct from old.created_at or
     (old.deleted_at is not null and new.deleted_at is null) then
    raise exception 'only soft deletion of an owned stroke is allowed';
  end if;
  return new;
end $$;
drop trigger if exists strokes_guard_update on public.art_strokes;
create trigger strokes_guard_update before update on public.art_strokes for each row execute function public.guard_stroke_update();

create or replace function public.valid_art_points(value jsonb) returns boolean
language sql immutable strict set search_path = public as $$
  select jsonb_typeof(value) = 'array'
    and jsonb_array_length(value) between 1 and 4000
    and not exists (
      select 1 from jsonb_array_elements(value) point
      where jsonb_typeof(point) <> 'object'
        or jsonb_typeof(point->'x') <> 'number' or (point->>'x')::numeric not between 0 and 4096
        or jsonb_typeof(point->'y') <> 'number' or (point->>'y')::numeric not between 0 and 4096
        or (point ? 'pressure' and (jsonb_typeof(point->'pressure') <> 'number' or (point->>'pressure')::numeric not between 0 and 1))
    );
$$;
alter table public.art_strokes drop constraint if exists art_strokes_points_check;
alter table public.art_strokes add constraint art_strokes_points_check check (public.valid_art_points(points));
alter table public.art_strokes add constraint art_strokes_metadata_size_check check (octet_length(metadata::text) <= 16384);
alter table public.art_strokes add constraint art_strokes_bbox_size_check check (octet_length(bounding_box::text) <= 1024);

revoke execute on function public.consume_rate_limit(text, int, int) from authenticated, anon, public;
create or replace function public.consume_chat_rate_limit() returns boolean language sql volatile security definer set search_path=public as $$
  select public.consume_rate_limit('chat', 5, 30)
$$;
create or replace function public.consume_art_rate_limit() returns boolean language sql volatile security definer set search_path=public as $$
  select public.consume_rate_limit('art', 80, 60)
$$;
revoke all on function public.consume_chat_rate_limit() from public;
revoke all on function public.consume_art_rate_limit() from public;
grant execute on function public.consume_chat_rate_limit() to authenticated;
grant execute on function public.consume_art_rate_limit() to authenticated;

drop policy if exists "messages member insert" on public.messages;
create policy "messages member insert" on public.messages for insert to authenticated
  with check (user_id=auth.uid() and public.can_contribute() and public.consume_chat_rate_limit()
    and exists(select 1 from public.chat_rooms r where r.id=room_id and not r.is_read_only));
drop policy if exists "strokes member insert" on public.art_strokes;
create policy "strokes member insert" on public.art_strokes for insert to authenticated
  with check (user_id=auth.uid() and public.can_contribute() and public.consume_art_rate_limit()
    and exists(select 1 from public.art_boards b where b.id=board_id and b.status='active' and b.version=board_version));

create or replace function public.moderate_member(target uuid, operation text, until_at timestamptz, reason text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_moderator(auth.uid()) then raise exception 'moderator role required'; end if;
  if char_length(trim(reason)) < 3 then raise exception 'reason required'; end if;
  if operation = 'mute' then update profiles set is_muted=true, updated_at=now() where id=target;
  elsif operation = 'unmute' then update profiles set is_muted=false, updated_at=now() where id=target;
  elsif operation = 'ban' then update profiles set banned_until=coalesce(until_at,'infinity'::timestamptz), updated_at=now() where id=target;
  elsif operation = 'unban' then update profiles set banned_until=null, updated_at=now() where id=target;
  else raise exception 'unsupported moderation operation'; end if;
  if not found then raise exception 'target member not found'; end if;
  insert into moderation_actions(moderator_id,target_user_id,target_type,target_id,action,reason,metadata)
    values(auth.uid(),target,'profile',target,operation,reason,jsonb_build_object('until',until_at));
end $$;
revoke all on function public.moderate_member(uuid,text,timestamptz,text) from public;
grant execute on function public.moderate_member(uuid,text,timestamptz,text) to authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public as $$
declare generated_username text := 'user_' || substr(replace(new.id::text,'-',''),1,8);
begin
  insert into public.profiles(id,username,display_name,avatar_url)
  values(
    new.id,
    generated_username,
    left(coalesce(nullif(new.raw_user_meta_data->>'full_name',''),nullif(new.raw_user_meta_data->>'name',''),generated_username),40),
    case when coalesce(new.raw_user_meta_data->>'avatar_url','') ~ '^https://' then new.raw_user_meta_data->>'avatar_url' else null end
  );
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.guard_message_insert() returns trigger
language plpgsql security invoker set search_path=public as $$
declare parent_room uuid; parent_parent uuid; slow_seconds int;
begin
  if new.parent_id is not null then
    select room_id,parent_id into parent_room,parent_parent from public.messages where id=new.parent_id and status='active' and deleted_at is null;
    if parent_room is null or parent_room <> new.room_id or parent_parent is not null then
      raise exception 'replies must target a top-level active message in the same room';
    end if;
  end if;
  if exists(select 1 from public.messages where user_id=new.user_id and room_id=new.room_id and body=new.body and created_at>now()-interval '60 seconds') then
    raise exception 'duplicate message';
  end if;
  select slow_mode_seconds into slow_seconds from public.chat_rooms where id=new.room_id;
  if slow_seconds > 0 and exists(select 1 from public.messages where user_id=new.user_id and room_id=new.room_id and created_at>now()-make_interval(secs=>slow_seconds)) then
    raise exception 'room slow mode is active';
  end if;
  return new;
end $$;
drop trigger if exists messages_guard_insert on public.messages;
create trigger messages_guard_insert before insert on public.messages for each row execute function public.guard_message_insert();

create or replace function public.valid_bounding_box(value jsonb) returns boolean
language sql immutable strict set search_path=public as $$
  select jsonb_typeof(value)='object'
    and jsonb_typeof(value->'x')='number' and (value->>'x')::numeric between 0 and 4096
    and jsonb_typeof(value->'y')='number' and (value->>'y')::numeric between 0 and 4096
    and jsonb_typeof(value->'width')='number' and (value->>'width')::numeric between 0 and 4096
    and jsonb_typeof(value->'height')='number' and (value->>'height')::numeric between 0 and 4096;
$$;
alter table public.art_strokes add constraint art_strokes_bbox_shape_check check (public.valid_bounding_box(bounding_box));
