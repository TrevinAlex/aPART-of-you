-- One fixed admin account for the console. Admins sign in from the landing
-- page with these credentials; every other account is demoted to a normal user
-- and cannot edit or delete catalogue rows.
--
--   email:    admin@apartofyou
--   password: admin123
--
-- The account is written straight into auth.users with a bcrypt password and an
-- email identity, exactly like GoTrue does on signup, so password sign-in works.

create extension if not exists pgcrypto;

do $$
declare
  v_id uuid;
  v_pgcrypto text;
  v_password text;
  v_identity_id_type text;
begin
  select n.nspname into v_pgcrypto
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where p.proname = 'gen_salt'
  limit 1;

  if v_pgcrypto is null then
    raise exception 'pgcrypto (gen_salt) is not available in this database';
  end if;

  execute format(
    'select %I.crypt(%L, %I.gen_salt(%L))',
    v_pgcrypto, 'admin123', v_pgcrypto, 'bf'
  ) into v_password;

  -- Only the account below keeps admin rights.
  update public.profiles set is_admin = false where is_admin;

  select id into v_id from auth.users where lower(email) = 'admin@apartofyou' limit 1;

  if v_id is null then
    v_id := gen_random_uuid();

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_id,
      'authenticated',
      'authenticated',
      'admin@apartofyou',
      v_password,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Admin"}'::jsonb,
      now(),
      now()
    );

    select data_type into v_identity_id_type
    from information_schema.columns
    where table_schema = 'auth' and table_name = 'identities' and column_name = 'id';

    if v_identity_id_type = 'uuid' then
      insert into auth.identities (
        id, user_id, identity_data, provider, provider_id,
        last_sign_in_at, created_at, updated_at
      ) values (
        gen_random_uuid(), v_id,
        jsonb_build_object('sub', v_id::text, 'email', 'admin@apartofyou'),
        'email', v_id::text, now(), now(), now()
      );
    else
      insert into auth.identities (
        id, user_id, identity_data, provider, provider_id,
        last_sign_in_at, created_at, updated_at
      ) values (
        gen_random_uuid()::text, v_id,
        jsonb_build_object('sub', v_id::text, 'email', 'admin@apartofyou'),
        'email', v_id::text, now(), now(), now()
      );
    end if;
  else
    update auth.users
      set encrypted_password = v_password,
          email_confirmed_at = coalesce(email_confirmed_at, now()),
          updated_at = now()
      where id = v_id;
  end if;

  insert into public.profiles (id, full_name, is_admin)
  values (v_id, 'Admin', true)
  on conflict (id) do update
    set is_admin = true,
        full_name = coalesce(public.profiles.full_name, 'Admin');
end
$$;
