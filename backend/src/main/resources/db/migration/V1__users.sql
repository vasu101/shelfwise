create table app_user (
  id             uuid primary key,
  email          varchar(254) not null,
  password_hash  varchar(100) not null,
  currency       char(3)      not null default 'INR',
  lead_days      smallint     not null default 3 check (lead_days between 1 and 7),
  theme          varchar(6)   not null default 'SYSTEM',
  created_at     timestamptz  not null default now(),
  updated_at     timestamptz  not null default now()
);
create unique index ux_app_user_email on app_user (lower(email));
