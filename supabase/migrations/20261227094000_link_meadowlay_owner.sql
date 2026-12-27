-- Pre-create Meadowlay Farm owner login (no password stored; sign-in is by emailed link)
-- and link it as owner. Auto-link if the account is ever recreated with this email.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

do $$
declare
  owner_id uuid;
begin
  select id into owner_id from auth.users where lower(email) = 'kirongobusiness@gmail.com' limit 1;

  if owner_id is null then
    owner_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, is_sso_user, is_anonymous
    ) values (
      '00000000-0000-0000-0000-000000000000',
      owner_id,
      'authenticated',
      'authenticated',
      'kirongobusiness@gmail.com',
      null,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Ian Jirongo"}'::jsonb,
      now(),
      now(),
      '', '', '', '', '',
      false,
      false
    );

    insert into auth.identities (
      id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(),
      owner_id::text,
      owner_id,
      jsonb_build_object('sub', owner_id::text, 'email', 'kirongobusiness@gmail.com', 'email_verified', true),
      'email',
      now(),
      now(),
      now()
    );
  end if;

  insert into public.tenant_members (tenant_id, user_id, role, display_name)
  values ('6bc02fa0-07e0-4507-bb49-64a6e586df7f', owner_id, 'owner', 'Ian Jirongo')
  on conflict (tenant_id, user_id) do update
    set role = 'owner', display_name = excluded.display_name;
end $$;

create or replace function private.link_meadowlay_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(coalesce(new.email, '')) = 'kirongobusiness@gmail.com' then
    insert into public.tenant_members (tenant_id, user_id, role, display_name)
    values ('6bc02fa0-07e0-4507-bb49-64a6e586df7f', new.id, 'owner', 'Ian Jirongo')
    on conflict (tenant_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function private.link_meadowlay_owner() from public, anon, authenticated;

drop trigger if exists link_meadowlay_owner on auth.users;
create trigger link_meadowlay_owner
  after insert on auth.users
  for each row execute function private.link_meadowlay_owner();
