-- Storage bucket for published strips.
-- Public read (share page + OG crawlers fetch the PNG directly);
-- writes happen only via signed upload URLs minted by the service role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('strips', 'strips', true, 10485760, array['image/png'])
on conflict (id) do nothing;
