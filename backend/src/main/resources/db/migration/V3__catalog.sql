create table catalog_item (
  id               varchar(40) primary key,          -- slug, e.g. 'milk'
  name             varchar(80) not null,
  aliases          text[]      not null default '{}',-- e.g. {'doodh'}
  category         varchar(20) not null,
  default_location varchar(7)  not null,
  pantry_days      integer, fridge_days integer, freezer_days integer,  -- null = not recommended
  opened_days      integer,                           -- shelf life after opening, if known
  source           varchar(10) not null check (source in ('FOODKEEPER','MANUAL')),
  source_ref       varchar(40)                        -- FoodKeeper product ID when applicable
);
