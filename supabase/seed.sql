-- =====================================================================
-- Ledesma Fútbol · Datos de ejemplo (generado por scripts/generate-seed.mts, no editar a mano)
-- 3 complejos, 7 canchas, 6 equipos, 30 jugadores, 1 torneo en curso + 1 con inscripción abierta,
-- amistosos, avisos de "Busco rival" con equipos postulados, reservas y avisos de "Me falta uno". Las fechas se calculan relativas al día en que se corre.
-- Cuentas de prueba: jugador1..30@ledesmafutbol.test, dueno1..3@ledesmafutbol.test, admin@ledesmafutbol.test
-- Contraseña de todas: ledesma2027
-- =====================================================================

begin;

-- Usuarios de auth (el trigger handle_new_user crea el perfil básico)
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'jugador1@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Matías Quispe"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', '{"sub":"a0000000-0000-4000-8000-000000000001","email":"jugador1@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'jugador2@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Franco Cruz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', '{"sub":"a0000000-0000-4000-8000-000000000002","email":"jugador2@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'jugador3@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Diego Mamaní"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', '{"sub":"a0000000-0000-4000-8000-000000000003","email":"jugador3@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'jugador4@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Lucas Flores"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004', '{"sub":"a0000000-0000-4000-8000-000000000004","email":"jugador4@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'jugador5@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ramiro Vargas"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005', '{"sub":"a0000000-0000-4000-8000-000000000005","email":"jugador5@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'jugador6@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Nicolás Tolaba"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000006', '{"sub":"a0000000-0000-4000-8000-000000000006","email":"jugador6@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000007', 'authenticated', 'authenticated', 'jugador7@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sebastián Guanuco"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000007', '{"sub":"a0000000-0000-4000-8000-000000000007","email":"jugador7@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000008', 'authenticated', 'authenticated', 'jugador8@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Julián Choque"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000008', '{"sub":"a0000000-0000-4000-8000-000000000008","email":"jugador8@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000009', 'authenticated', 'authenticated', 'jugador9@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Agustín Sajama"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000009', '{"sub":"a0000000-0000-4000-8000-000000000009","email":"jugador9@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000010', 'authenticated', 'authenticated', 'jugador10@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Emanuel Ríos"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000010', '{"sub":"a0000000-0000-4000-8000-000000000010","email":"jugador10@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', 'jugador11@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Gonzalo Cardozo"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000011', '{"sub":"a0000000-0000-4000-8000-000000000011","email":"jugador11@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', 'jugador12@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Brian Aramayo"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000012', '{"sub":"a0000000-0000-4000-8000-000000000012","email":"jugador12@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000013', 'authenticated', 'authenticated', 'jugador13@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Facundo Liquín"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000013', '{"sub":"a0000000-0000-4000-8000-000000000013","email":"jugador13@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000014', 'authenticated', 'authenticated', 'jugador14@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ezequiel Copa"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000014', '{"sub":"a0000000-0000-4000-8000-000000000014","email":"jugador14@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000015', 'authenticated', 'authenticated', 'jugador15@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Walter Zerpa"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000015', 'a0000000-0000-4000-8000-000000000015', '{"sub":"a0000000-0000-4000-8000-000000000015","email":"jugador15@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000016', 'authenticated', 'authenticated', 'jugador16@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Martín Gutiérrez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000016', '{"sub":"a0000000-0000-4000-8000-000000000016","email":"jugador16@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000017', 'authenticated', 'authenticated', 'jugador17@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Pablo Sosa"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000017', '{"sub":"a0000000-0000-4000-8000-000000000017","email":"jugador17@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000018', 'authenticated', 'authenticated', 'jugador18@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Claudio Herrera"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000018', '{"sub":"a0000000-0000-4000-8000-000000000018","email":"jugador18@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000019', 'authenticated', 'authenticated', 'jugador19@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Raúl Benítez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000019', '{"sub":"a0000000-0000-4000-8000-000000000019","email":"jugador19@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000020', 'authenticated', 'authenticated', 'jugador20@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Héctor Valdez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000020', '{"sub":"a0000000-0000-4000-8000-000000000020","email":"jugador20@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000021', 'authenticated', 'authenticated', 'jugador21@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Kevin Palacios"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000021', '{"sub":"a0000000-0000-4000-8000-000000000021","email":"jugador21@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000022', 'authenticated', 'authenticated', 'jugador22@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Leandro Ortiz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000022', '{"sub":"a0000000-0000-4000-8000-000000000022","email":"jugador22@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000023', 'authenticated', 'authenticated', 'jugador23@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Maximiliano Ruiz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000023', '{"sub":"a0000000-0000-4000-8000-000000000023","email":"jugador23@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000024', 'authenticated', 'authenticated', 'jugador24@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alan Puca"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000024', '{"sub":"a0000000-0000-4000-8000-000000000024","email":"jugador24@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000025', 'authenticated', 'authenticated', 'jugador25@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Cristian Méndez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000025', 'a0000000-0000-4000-8000-000000000025', '{"sub":"a0000000-0000-4000-8000-000000000025","email":"jugador25@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000026', 'authenticated', 'authenticated', 'jugador26@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Tomás Aguirre"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000026', 'a0000000-0000-4000-8000-000000000026', '{"sub":"a0000000-0000-4000-8000-000000000026","email":"jugador26@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000027', 'authenticated', 'authenticated', 'jugador27@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Iván Romero"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000027', 'a0000000-0000-4000-8000-000000000027', '{"sub":"a0000000-0000-4000-8000-000000000027","email":"jugador27@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000028', 'authenticated', 'authenticated', 'jugador28@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Joaquín Medina"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000028', 'a0000000-0000-4000-8000-000000000028', '{"sub":"a0000000-0000-4000-8000-000000000028","email":"jugador28@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000029', 'authenticated', 'authenticated', 'jugador29@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Santiago Paz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000029', 'a0000000-0000-4000-8000-000000000029', '{"sub":"a0000000-0000-4000-8000-000000000029","email":"jugador29@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000030', 'authenticated', 'authenticated', 'jugador30@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rodrigo Ibarra"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000030', '{"sub":"a0000000-0000-4000-8000-000000000030","email":"jugador30@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000031', 'authenticated', 'authenticated', 'dueno1@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Jorge Arce"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000031', 'a0000000-0000-4000-8000-000000000031', '{"sub":"a0000000-0000-4000-8000-000000000031","email":"dueno1@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000032', 'authenticated', 'authenticated', 'dueno2@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Mónica Tejerina"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000032', 'a0000000-0000-4000-8000-000000000032', '{"sub":"a0000000-0000-4000-8000-000000000032","email":"dueno2@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000033', 'authenticated', 'authenticated', 'dueno3@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ricardo Burgos"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000033', 'a0000000-0000-4000-8000-000000000033', '{"sub":"a0000000-0000-4000-8000-000000000033","email":"dueno3@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000034', 'authenticated', 'authenticated', 'admin@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Admin Ledesma Fútbol"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000034', 'a0000000-0000-4000-8000-000000000034', '{"sub":"a0000000-0000-4000-8000-000000000034","email":"admin@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;

insert into profiles (id, full_name, nickname, birth_date, position, foot, level, zone, avatar_url, whatsapp, show_whatsapp, is_available, availability, is_admin) values
  ('a0000000-0000-4000-8000-000000000001', 'Matías Quispe', 'Mati', '1998-02-15', 'arquero', 'derecho', 'avanzado', 'Barrio Ledesma', null, '5493886400000', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000002', 'Franco Cruz', 'Pela', '1995-05-15', 'defensor', 'derecho', 'intermedio', 'Barrio Ledesma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000003', 'Diego Mamaní', 'Chino', '2000-09-15', 'mediocampista', 'izquierdo', 'avanzado', 'Barrio Ledesma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000004', 'Lucas Flores', 'Lucho', '2002-07-15', 'delantero', 'derecho', 'avanzado', 'Centro', null, '5493886400003', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000005', 'Ramiro Vargas', 'Rami', '2004-05-15', 'delantero', 'derecho', 'intermedio', 'Centro', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000006', 'Nicolás Tolaba', 'Nico', '1993-07-15', 'arquero', 'derecho', 'intermedio', 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000007', 'Sebastián Guanuco', 'Seba', '1997-03-15', 'defensor', 'derecho', 'avanzado', 'La Loma', null, '5493886400006', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000008', 'Julián Choque', 'Juli', '1999-01-15', 'mediocampista', 'ambos', 'intermedio', 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000009', 'Agustín Sajama', 'Agus', '2003-06-15', 'delantero', 'izquierdo', 'avanzado', 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000010', 'Emanuel Ríos', 'Ema', '1991-09-15', 'mediocampista', 'derecho', 'principiante', 'La Loma', null, '5493886400009', true, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000011', 'Gonzalo Cardozo', 'Gonza', '1996-04-15', 'arquero', 'derecho', 'avanzado', 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000012', 'Brian Aramayo', 'Bri', '2001-08-15', 'defensor', 'derecho', 'intermedio', 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000013', 'Facundo Liquín', 'Facu', '1998-02-15', 'mediocampista', 'derecho', 'avanzado', 'Calilegua', null, '5493886400012', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000014', 'Ezequiel Copa', 'Eze', '2005-04-15', 'delantero', 'izquierdo', 'intermedio', 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000015', 'Walter Zerpa', 'Tano', '1988-03-15', 'defensor', 'derecho', 'principiante', 'Calilegua', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000016', 'Martín Gutiérrez', 'Tincho', '1985-06-15', 'arquero', 'derecho', 'intermedio', 'Barrio Jardín', null, '5493886400015', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000017', 'Pablo Sosa', 'Pablito', '1982-09-15', 'defensor', 'derecho', 'intermedio', 'Barrio Jardín', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000018', 'Claudio Herrera', 'Cacho', '1987-04-15', 'mediocampista', 'derecho', 'avanzado', 'Barrio Jardín', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000019', 'Raúl Benítez', 'Rulo', '1984-07-15', 'delantero', 'ambos', 'intermedio', 'Barrio Jardín', null, '5493886400018', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000020', 'Héctor Valdez', 'Toto', '1980-02-15', 'mediocampista', 'izquierdo', 'principiante', 'Barrio Jardín', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000021', 'Kevin Palacios', 'Kevo', '2007-02-15', 'arquero', 'derecho', 'principiante', 'Fraile Pintado', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000022', 'Leandro Ortiz', 'Lean', '1999-01-15', 'defensor', 'derecho', 'avanzado', 'Fraile Pintado', null, '5493886400021', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000023', 'Maximiliano Ruiz', 'Maxi', '2002-07-15', 'mediocampista', 'derecho', 'intermedio', 'Fraile Pintado', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000024', 'Alan Puca', 'Alan', '2006-03-15', 'delantero', 'derecho', 'avanzado', 'Fraile Pintado', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000025', 'Cristian Méndez', 'Cris', '1994-06-15', 'defensor', 'izquierdo', 'intermedio', 'Fraile Pintado', null, '5493886400024', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000026', 'Tomás Aguirre', 'Tomi', '2000-09-15', 'arquero', 'derecho', 'avanzado', 'Centro', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000027', 'Iván Romero', 'Ivo', '1997-03-15', 'defensor', 'derecho', 'intermedio', 'Centro', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000028', 'Joaquín Medina', 'Joaco', '2001-08-15', 'mediocampista', 'derecho', 'avanzado', 'Centro', null, '5493886400027', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000029', 'Santiago Paz', 'Santi', '2003-06-15', 'delantero', 'izquierdo', 'intermedio', 'Barrio San Martín', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000030', 'Rodrigo Ibarra', 'Rodri', '1996-04-15', 'mediocampista', 'derecho', 'principiante', 'Barrio San Martín', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000031', 'Jorge Arce', 'Jorge', null, null, null, null, 'Barrio Ledesma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000032', 'Mónica Tejerina', 'Moni', null, null, null, null, 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000033', 'Ricardo Burgos', 'Richard', null, null, null, null, 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000034', 'Admin Ledesma Fútbol', 'Admin', null, null, null, null, 'Centro', null, null, false, false, '[]'::jsonb, true)
on conflict (id) do update set full_name = excluded.full_name, nickname = excluded.nickname, birth_date = excluded.birth_date, position = excluded.position, foot = excluded.foot, level = excluded.level, zone = excluded.zone, avatar_url = excluded.avatar_url, whatsapp = excluded.whatsapp, show_whatsapp = excluded.show_whatsapp, is_available = excluded.is_available, availability = excluded.availability, is_admin = excluded.is_admin;

insert into teams (id, name, slug, color_primary, color_secondary, neighborhood, category, modality, crest_url, description, captain_id, invite_code) values
  ('b0000000-0000-4000-8000-000000000001', 'Los Cañeros', 'los-caneros', '#121212', '#D4A63A', 'Barrio Ledesma', 'libre', 'f5', null, 'Equipo de fútbol 5 de Barrio Ledesma. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000002', 'invloscanero'),
  ('b0000000-0000-4000-8000-000000000002', 'Deportivo La Loma', 'deportivo-la-loma', '#1B3A6B', '#FFFFFF', 'La Loma', 'libre', 'f5', null, 'Equipo de fútbol 5 de La Loma. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000007', 'invdeportivo'),
  ('b0000000-0000-4000-8000-000000000003', 'Yungas FC', 'yungas-fc', '#1E5631', '#F8F4E8', 'Calilegua', 'libre', 'f5', null, 'Equipo de fútbol 5 de Calilegua. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000012', 'invyungasfc'),
  ('b0000000-0000-4000-8000-000000000004', 'Unión Jardín', 'union-jardin', '#7A1F1F', '#FFFFFF', 'Barrio Jardín', 'mas30', 'f5', null, 'Equipo de fútbol 5 de Barrio Jardín. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000017', 'invunionjard'),
  ('b0000000-0000-4000-8000-000000000005', 'Real Fraile', 'real-fraile', '#5B2C83', '#E6CF94', 'Fraile Pintado', 'libre', 'f5', null, 'Equipo de fútbol 5 de Fraile Pintado. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000022', 'invrealfrail'),
  ('b0000000-0000-4000-8000-000000000006', 'Sportivo Centro', 'sportivo-centro', '#C9A227', '#121212', 'Centro', 'libre', 'f5', null, 'Equipo de fútbol 5 de Centro. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000027', 'invsportivoc')
on conflict do nothing;

insert into team_members (team_id, player_id, role, status, shirt_number) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030', 'jugador', 'activo', 10)
on conflict (team_id, player_id) do update set role = excluded.role, status = excluded.status, shirt_number = excluded.shirt_number;

insert into complexes (id, owner_id, name, slug, address, neighborhood, lat, lng, whatsapp, description, photos, services, opens_at, closes_at, deposit_amount, is_featured) values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', 'Complejo El Ingenio', 'complejo-el-ingenio', 'Av. Libertad 1450, Libertador Gral. San Martín', 'Barrio Ledesma', -23.8085, -64.7905, '5493886000001', 'El complejo más completo de Ledesma: 3 canchas de sintético, vestuarios con agua caliente y buffet.', '{}'::text[], array['vestuarios','estacionamiento','buffet','iluminacion','parrilla']::text[], '14:00:00', '01:00:00', 5000, true),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000032', 'La Loma Fútbol 5', 'la-loma-futbol-5', 'Calle Jujuy 320, La Loma', 'La Loma', -23.8021, -64.7842, '5493886000002', 'Canchas techadas para jugar llueva o truene. Ideal para la noche.', '{}'::text[], array['vestuarios','buffet','iluminacion']::text[], '16:00:00', '00:00:00', 0, true),
  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000033', 'Complejo Yungas', 'complejo-yungas', 'Ruta 34 km 1.240, Calilegua', 'Calilegua', -23.7745, -64.7701, '5493886000003', 'Césped natural para fútbol 11 y sintético para fútbol 7, rodeado de verde.', '{}'::text[], array['vestuarios','estacionamiento','parrilla','iluminacion']::text[], '09:00:00', '23:00:00', 10000, false)
on conflict do nothing;

insert into fields (id, complex_id, name, modality, surface, is_covered, price_per_hour, price_night, price_weekend, night_from, is_active) values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Cancha 1 · Fútbol 5', 'f5', 'sintetico', false, 28000, 34000, 36000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'Cancha 2 · Fútbol 5', 'f5', 'sintetico', false, 28000, 34000, 36000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 'Cancha 3 · Fútbol 7', 'f7', 'sintetico', false, 42000, 50000, 52000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000002', 'Cancha Techada A', 'f5', 'sintetico', true, 30000, 36000, null, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000002', 'Cancha Techada B', 'f5', 'sintetico', true, 30000, 36000, null, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000003', 'Cancha Fútbol 7', 'f7', 'sintetico', false, 38000, 45000, 45000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000003', 'Cancha Fútbol 11', 'f11', 'natural', false, 90000, 110000, 110000, '20:00:00', true)
on conflict do nothing;

insert into field_blocks (id, field_id, starts_at, ends_at, reason) values
  ('60000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '17:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'Escuelita infantil'),
  ('60000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000007', ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '09:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '13:00') at time zone 'America/Argentina/Jujuy'), 'Mantenimiento del césped')
on conflict do nothing;

insert into tournaments (id, name, slug, organizer_id, complex_id, modality, category, format, max_teams, entry_fee, starts_on, ends_on, rules, status, points_win, points_draw) values
  ('e0000000-0000-4000-8000-000000000001', 'Copa Ledesma de Verano', 'copa-ledesma-verano', 'a0000000-0000-4000-8000-000000000031', 'c0000000-0000-4000-8000-000000000001', 'f5', 'libre', 'liga', 6, 60000, ((now() at time zone 'America/Argentina/Jujuy')::date + -21), ((now() at time zone 'America/Argentina/Jujuy')::date + 14), 'Partidos de 2 tiempos de 25 minutos.
Victoria 3 puntos, empate 1.
Tarjeta roja = 1 fecha de suspensión.
Tolerancia de 10 minutos para presentarse.', 'en_curso', 3, 1),
  ('e0000000-0000-4000-8000-000000000002', 'Torneo Nocturno +30', 'torneo-nocturno-mas30', 'a0000000-0000-4000-8000-000000000032', 'c0000000-0000-4000-8000-000000000002', 'f5', 'mas30', 'eliminacion', 8, 45000, ((now() at time zone 'America/Argentina/Jujuy')::date + 20), null, 'Eliminación directa. Empate: penales.', 'inscripcion', 3, 1)
on conflict do nothing;

insert into tournament_teams (tournament_id, team_id, status, group_name, paid) values
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000005', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'aceptado', null, false)
on conflict do nothing;

insert into matches (id, kind, status, home_team_id, away_team_id, starts_at, modality, field_id, venue_text, tournament_id, round, group_name, home_score, away_score, created_by, notes) values
  ('f0000000-0000-4000-8000-000000000001', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + -20) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 1, null, 4, 2, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000002', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + -20) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 1, null, 3, 3, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000003', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', ((((now() at time zone 'America/Argentina/Jujuy')::date + -20) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 1, null, 2, 1, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000004', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', ((((now() at time zone 'America/Argentina/Jujuy')::date + -13) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 2, null, 1, 5, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000005', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', ((((now() at time zone 'America/Argentina/Jujuy')::date + -13) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 2, null, 2, 0, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000006', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + -13) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 2, null, 3, 2, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000007', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + -6) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 3, null, 2, 2, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000008', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', ((((now() at time zone 'America/Argentina/Jujuy')::date + -6) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 3, null, 1, 3, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000009', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + -6) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 3, null, 4, 1, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000010', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 4, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000011', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 4, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000012', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000003', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 4, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000013', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 5, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000014', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 5, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000015', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 5, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000101', 'amistoso', 'confirmado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000004', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000002', null),
  ('f0000000-0000-4000-8000-000000000102', 'amistoso', 'confirmado', 'b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000017', null),
  ('f0000000-0000-4000-8000-000000000103', 'amistoso', 'propuesto', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000005', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000007', null),
  ('f0000000-0000-4000-8000-000000000104', 'amistoso', 'abierto', 'b0000000-0000-4000-8000-000000000006', null, ((((now() at time zone 'America/Argentina/Jujuy')::date + 6) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'f5', null, 'Cancha a definir en Libertador', null, null, null, null, null, 'a0000000-0000-4000-8000-000000000027', 'Buscamos rival de nivel intermedio. La cancha se paga a medias.'),
  ('f0000000-0000-4000-8000-000000000106', 'amistoso', 'abierto', 'b0000000-0000-4000-8000-000000000005', null, ((((now() at time zone 'America/Argentina/Jujuy')::date + 4) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000022', 'Tenemos la cancha en El Ingenio. Buscamos rival tranqui, +30, para un partido con tercer tiempo.'),
  ('f0000000-0000-4000-8000-000000000105', 'amistoso', 'jugado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + -4) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000006', null, null, null, null, 3, 3, 'a0000000-0000-4000-8000-000000000012', null)
on conflict do nothing;

insert into match_players (match_id, team_id, player_id) values
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025')
on conflict do nothing;

insert into match_goals (id, match_id, team_id, player_id, assist_player_id, minute, own_goal) values
  ('40000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000003', 4, false),
  ('40000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000004', 13, false),
  ('40000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000005', 22, false),
  ('40000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 31, false),
  ('40000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029', 'a0000000-0000-4000-8000-000000000028', 4, false),
  ('40000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000029', 13, false),
  ('40000000-0000-4000-8000-000000000007', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000008', 5, false),
  ('40000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000009', 14, false),
  ('40000000-0000-4000-8000-000000000009', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000010', 23, false),
  ('40000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025', 'a0000000-0000-4000-8000-000000000023', 5, false),
  ('40000000-0000-4000-8000-000000000011', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000024', 14, false),
  ('40000000-0000-4000-8000-000000000012', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000025', 23, false),
  ('40000000-0000-4000-8000-000000000013', 'f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013', null, 6, false),
  ('40000000-0000-4000-8000-000000000014', 'f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014', null, 15, false),
  ('40000000-0000-4000-8000-000000000015', 'f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', null, 6, false),
  ('40000000-0000-4000-8000-000000000016', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000029', 4, false),
  ('40000000-0000-4000-8000-000000000017', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000019', 4, false),
  ('40000000-0000-4000-8000-000000000018', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000020', 13, false),
  ('40000000-0000-4000-8000-000000000019', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000017', 22, false),
  ('40000000-0000-4000-8000-000000000020', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000018', 31, false),
  ('40000000-0000-4000-8000-000000000021', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000019', 40, false),
  ('40000000-0000-4000-8000-000000000022', 'f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000024', 5, false),
  ('40000000-0000-4000-8000-000000000023', 'f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000025', 14, false),
  ('40000000-0000-4000-8000-000000000024', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', null, 6, false),
  ('40000000-0000-4000-8000-000000000025', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000005', 15, false),
  ('40000000-0000-4000-8000-000000000026', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000002', 24, false),
  ('40000000-0000-4000-8000-000000000027', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', null, 6, false),
  ('40000000-0000-4000-8000-000000000028', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000010', 15, false),
  ('40000000-0000-4000-8000-000000000029', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000010', 4, false),
  ('40000000-0000-4000-8000-000000000030', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000007', 13, false),
  ('40000000-0000-4000-8000-000000000031', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028', 'a0000000-0000-4000-8000-000000000030', 4, false),
  ('40000000-0000-4000-8000-000000000032', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029', 'a0000000-0000-4000-8000-000000000027', 13, false),
  ('40000000-0000-4000-8000-000000000033', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000015', 5, false),
  ('40000000-0000-4000-8000-000000000034', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000005', 5, false),
  ('40000000-0000-4000-8000-000000000035', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 14, false),
  ('40000000-0000-4000-8000-000000000036', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000003', 23, false),
  ('40000000-0000-4000-8000-000000000037', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000020', 6, false),
  ('40000000-0000-4000-8000-000000000038', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000017', 15, false),
  ('40000000-0000-4000-8000-000000000039', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', null, 24, false),
  ('40000000-0000-4000-8000-000000000040', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', null, 33, false),
  ('40000000-0000-4000-8000-000000000041', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000025', 6, false)
on conflict do nothing;

insert into match_cards (id, match_id, team_id, player_id, color, minute) values
  ('50000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'amarilla', 12),
  ('50000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027', 'roja', 38),
  ('50000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022', 'amarilla', 20),
  ('50000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'amarilla', 31)
on conflict do nothing;

insert into bookings (id, field_id, user_id, starts_at, ends_at, status, price, is_paid, deposit_amount, payment_status, mp_preference_id, mp_payment_id, match_id, contact_name, notes) values
  ('20000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 36000, false, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000101', null, null),
  ('20000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000017', ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 34000, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000102', null, null),
  ('20000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000007', ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'pendiente', 36000, false, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000103', null, null),
  ('20000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000027', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 34000, true, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000012', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'pendiente', 34000, false, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000022', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 50000, false, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000013', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '18:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'pendiente', 38000, false, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000009', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 36000, true, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000020', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000010', null, null),
  ('20000000-0000-4000-8000-000000000021', 'd0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000011', null, null),
  ('20000000-0000-4000-8000-000000000022', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000012', null, null),
  ('20000000-0000-4000-8000-000000000023', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000013', null, null),
  ('20000000-0000-4000-8000-000000000024', 'd0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000014', null, null),
  ('20000000-0000-4000-8000-000000000025', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000015', null, null)
on conflict do nothing;

insert into player_requests (id, team_id, created_by, position, needed, starts_at, field_id, venue_text, zone, level, modality, notes, status) values
  ('10000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'arquero', 1, ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000004', null, 'La Loma', 'intermedio', 'f5', 'Nos falta un arquero para el amistoso contra Yungas. Se paga la cancha entre todos.', 'abierto'),
  ('10000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'delantero', 1, ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000002', null, 'Barrio Ledesma', null, 'f5', 'Buscamos un 9 para completar. Categoría +30, buena onda.', 'abierto'),
  ('10000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022', null, 2, ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000005', null, 'La Loma', 'avanzado', 'f5', 'Faltan dos para el desafío con La Loma. Cualquier puesto.', 'abierto'),
  ('10000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012', 'defensor', 1, ((((now() at time zone 'America/Argentina/Jujuy')::date + 4) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000006', null, 'Calilegua', 'principiante', 'f7', 'Picadito de fútbol 7 en Calilegua, nos falta un defensor.', 'abierto')
on conflict do nothing;

insert into player_request_applications (request_id, player_id, message, status) values
  ('10000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000021', 'Atajo todos los jueves, cuenten conmigo.', 'pendiente'),
  ('10000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000005', null, 'pendiente')
on conflict do nothing;

insert into team_search_posts (id, player_id, position, zone, level, modality, days, notes, status) values
  ('30000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000030', 'mediocampista', 'Barrio San Martín', 'principiante', 'f5', array[2,4]::smallint[], 'Me mudé hace poco, busco equipo para jugar los martes o jueves.', 'abierto'),
  ('30000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000020', 'mediocampista', 'Barrio Jardín', 'principiante', 'f7', array[6]::smallint[], 'Busco equipo +40 para los sábados.', 'abierto')
on conflict do nothing;

insert into match_applications (match_id, team_id, created_by, message, status, created_at) values
  ('f0000000-0000-4000-8000-000000000104', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', '¡Vamos! Nosotros llevamos pelota y pecheras.', 'pendiente', ((((now() at time zone 'America/Argentina/Jujuy')::date + -1) + time '18:30') at time zone 'America/Argentina/Jujuy')),
  ('f0000000-0000-4000-8000-000000000104', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'Somos +30, si les sirve nos sumamos.', 'pendiente', ((((now() at time zone 'America/Argentina/Jujuy')::date + -1) + time '21:10') at time zone 'America/Argentina/Jujuy')),
  ('f0000000-0000-4000-8000-000000000106', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', null, 'pendiente', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '09:15') at time zone 'America/Argentina/Jujuy'))
on conflict do nothing;

commit;
