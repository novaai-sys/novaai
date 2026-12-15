-- NovaAI: the Jessica US number assigned to each business.
--
-- Set by hand after the number is bought in Retell AI (no admin screen yet).
-- Nullable: until it is filled in, the dashboard shows that the number is
-- still being provisioned. Clients can read it but not change it.

alter table public.businesses
  add column if not exists jessica_phone text
  check (jessica_phone is null or jessica_phone ~ '^\+[1-9][0-9]{7,14}$');

grant select (jessica_phone) on public.businesses to authenticated;
