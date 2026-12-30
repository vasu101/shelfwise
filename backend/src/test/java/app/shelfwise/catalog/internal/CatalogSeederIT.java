package app.shelfwise.catalog.internal;

import static org.assertj.core.api.Assertions.assertThat;

import app.shelfwise.IntegrationTest;
import app.shelfwise.catalog.CatalogItem;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class CatalogSeederIT {

  @Autowired CatalogSeeder seeder;
  @Autowired CatalogRepository repository;
  @Autowired CatalogCsv csv;
  @Autowired JdbcClient jdbc;

  @Test
  void startup_seedsEveryCsvRowUnchanged() {
    assertThat(repository.findAll()).containsExactlyInAnyOrderElementsOf(csv.items());
  }

  @Test
  void seed_runTwice_changesNothing() {
    List<CatalogItem> before = repository.findAll();

    seeder.seed();

    assertThat(repository.findAll()).isEqualTo(before);
  }

  @Test
  void seed_existingRowDiffers_isUpdatedFromCsv() {
    jdbc.sql("update catalog_item set name = 'Old', fridge_days = 99 where id = 'milk'").update();

    seeder.seed();

    assertThat(repository.findAll()).containsExactlyInAnyOrderElementsOf(csv.items());
  }
}
