create sequence change_version_seq;

create table pantry_item (
  id                 uuid primary key,                -- client-generated (UUID v4)
  user_id            uuid not null references app_user(id) on delete cascade,
  name               varchar(80)  not null,
  category           varchar(20)  not null,
  location           varchar(7)   not null,
  quantity           numeric(8,2) not null check (quantity >= 0),
  initial_quantity   numeric(8,2) not null check (initial_quantity > 0),
  unit               varchar(4)   not null,
  added_on           date not null,
  expires_on         date not null,
  opened_on          date,
  price_minor        integer check (price_minor >= 0),  -- in user's currency minor units, for the whole item
  catalog_item_id    varchar(40) references catalog_item(id),
  status             varchar(6)   not null default 'ACTIVE',
  resolved_on        date,
  notes              varchar(280),
  deleted            boolean      not null default false,
  version            bigint       not null,           -- nextval(change_version_seq) on every write
  client_modified_at timestamptz  not null,
  server_modified_at timestamptz  not null default now(),
  check ((status = 'ACTIVE') = (resolved_on is null))
);
create index ix_item_user_version  on pantry_item (user_id, version);
create index ix_item_user_resolved on pantry_item (user_id, resolved_on) where status <> 'ACTIVE' and not deleted;

create table shopping_entry (
  id                 uuid primary key,
  user_id            uuid not null references app_user(id) on delete cascade,
  name               varchar(80) not null,
  quantity           numeric(8,2),
  unit               varchar(4),
  checked            boolean not null default false,
  catalog_item_id    varchar(40) references catalog_item(id),
  created_at         timestamptz not null,
  deleted            boolean not null default false,
  version            bigint not null,
  client_modified_at timestamptz not null,
  server_modified_at timestamptz not null default now()
);
create index ix_entry_user_version on shopping_entry (user_id, version);

create table processed_op (
  op_id        uuid primary key,
  user_id      uuid not null references app_user(id) on delete cascade,
  processed_at timestamptz not null default now()
);
