package app.shelfwise;

import static org.assertj.core.api.Assertions.assertThat;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

@IntegrationTest
class FlywayMigrationIT {

  @Autowired Flyway flyway;
  @Autowired JdbcClient jdbc;

  @Test
  void migrate_emptyDatabase_appliesV1ToV4() {
    assertThat(flyway.info().applied())
        .extracting(MigrationInfo::getScript)
        .containsExactly(
            "V1__users.sql",
            "V2__spring_session.sql",
            "V3__catalog.sql",
            "V4__pantry_shopping_sync.sql");
    assertThat(flyway.info().pending()).isEmpty();
  }

  @Test
  void migrate_emptyDatabase_createsAllTables() {
    assertThat(
            jdbc.sql(
                    """
                    select table_name from information_schema.tables
                    where table_schema = 'public' and table_name <> 'flyway_schema_history'
                    """)
                .query(String.class)
                .list())
        .containsExactlyInAnyOrder(
            "app_user",
            "spring_session",
            "spring_session_attributes",
            "catalog_item",
            "pantry_item",
            "shopping_entry",
            "processed_op");
  }

  @Test
  void database_isPostgres17() {
    assertThat(jdbc.sql("show server_version").query(String.class).single()).startsWith("17");
  }
}
