create table if not exists rush_rooms(code text primary key, rev integer not null, body jsonb not null, expires timestamptz not null);
create index if not exists rush_expiry on rush_rooms(expires);
alter table rush_rooms enable row level security;
