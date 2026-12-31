package app.shelfwise.catalog.internal;

import static org.assertj.core.api.Assertions.assertThat;

import app.shelfwise.IntegrationTest;
import app.shelfwise.catalog.CatalogItem;
import app.shelfwise.catalog.CatalogSource;
import app.shelfwise.common.Category;
import app.shelfwise.common.Location;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class CatalogSeederIT {

  @Autowired CatalogSeeder seeder;
  @Autowired CatalogCsv csv;
  @Autowired JdbcClient jdbc;

  @Test
  void startup_seedsEveryCsvRowUnchanged() {
    assertThat(storedItems()).containsExactlyInAnyOrderElementsOf(csv.items());
  }

  @Test
  void seed_runTwice_changesNothing() {
    List<CatalogItem> before = storedItems();

    seeder.seed();

    assertThat(storedItems()).isEqualTo(before);
  }

  @Test
  void seed_existingRowDiffers_isUpdatedFromCsv() {
    jdbc.sql("update catalog_item set name = 'Old', fridge_days = 99 where id = 'milk'").update();

    seeder.seed();

    assertThat(storedItems()).containsExactlyInAnyOrderElementsOf(csv.items());
  }

  private List<CatalogItem> storedItems() {
    return jdbc.sql(
            """
            select id, name, aliases, category, default_location, pantry_days, fridge_days,
                   freezer_days, opened_days, source, source_ref
            from catalog_item
            order by id
            """)
        .query(CatalogSeederIT::mapRow)
        .list();
  }

  private static CatalogItem mapRow(ResultSet rs, int rowNum) throws SQLException {
    return new CatalogItem(
        rs.getString("id"),
        rs.getString("name"),
        List.of((String[]) rs.getArray("aliases").getArray()),
        Category.valueOf(rs.getString("category")),
        Location.valueOf(rs.getString("default_location")),
        rs.getObject("pantry_days", Integer.class),
        rs.getObject("fridge_days", Integer.class),
        rs.getObject("freezer_days", Integer.class),
        rs.getObject("opened_days", Integer.class),
        CatalogSource.valueOf(rs.getString("source")),
        rs.getString("source_ref"));
  }
}
