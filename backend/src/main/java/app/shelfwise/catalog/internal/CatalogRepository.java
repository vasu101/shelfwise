package app.shelfwise.catalog.internal;

import app.shelfwise.catalog.CatalogItem;
import app.shelfwise.catalog.CatalogSource;
import app.shelfwise.common.Category;
import app.shelfwise.common.Location;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class CatalogRepository {

  private final JdbcClient jdbc;

  CatalogRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<CatalogItem> findAll() {
    return jdbc.sql(
            """
            select id, name, aliases, category, default_location, pantry_days, fridge_days,
                   freezer_days, opened_days, source, source_ref
            from catalog_item
            order by id
            """)
        .query(CatalogRepository::mapRow)
        .list();
  }

  void upsertAll(List<CatalogItem> items) {
    jdbc.sql(
            """
            insert into catalog_item (id, name, aliases, category, default_location, pantry_days,
                                      fridge_days, freezer_days, opened_days, source, source_ref)
            values (:id, :name, :aliases, :category, :defaultLocation, :pantryDays,
                    :fridgeDays, :freezerDays, :openedDays, :source, :sourceRef)
            on conflict (id) do update set
              name = excluded.name,
              aliases = excluded.aliases,
              category = excluded.category,
              default_location = excluded.default_location,
              pantry_days = excluded.pantry_days,
              fridge_days = excluded.fridge_days,
              freezer_days = excluded.freezer_days,
              opened_days = excluded.opened_days,
              source = excluded.source,
              source_ref = excluded.source_ref
            """)
        .batch()
        .entries(items.stream().map(CatalogRepository::parameters).toList())
        .update();
  }

  private static Map<String, Object> parameters(CatalogItem item) {
    Map<String, Object> parameters = new HashMap<>(); // Map.of rejects null values.
    parameters.put("id", item.id());
    parameters.put("name", item.name());
    parameters.put("aliases", item.aliases().toArray(String[]::new));
    parameters.put("category", item.category().name());
    parameters.put("defaultLocation", item.defaultLocation().name());
    parameters.put("pantryDays", item.pantryDays());
    parameters.put("fridgeDays", item.fridgeDays());
    parameters.put("freezerDays", item.freezerDays());
    parameters.put("openedDays", item.openedDays());
    parameters.put("source", item.source().name());
    parameters.put("sourceRef", item.sourceRef());
    return parameters;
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
