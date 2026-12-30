package app.shelfwise.catalog;

import app.shelfwise.common.Category;
import app.shelfwise.common.Location;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * Read-only reference data for one food. A null number of days means that storing the item there is
 * not recommended, or for {@code openedDays} that the value is unknown.
 */
@Schema(
    requiredProperties = {
      "id",
      "name",
      "aliases",
      "category",
      "defaultLocation",
      "pantryDays",
      "fridgeDays",
      "freezerDays",
      "openedDays",
      "source",
      "sourceRef"
    })
public record CatalogItem(
    String id,
    String name,
    List<String> aliases,
    Category category,
    Location defaultLocation,
    @Schema(types = {"integer", "null"}) @Nullable Integer pantryDays,
    @Schema(types = {"integer", "null"}) @Nullable Integer fridgeDays,
    @Schema(types = {"integer", "null"}) @Nullable Integer freezerDays,
    @Schema(types = {"integer", "null"}) @Nullable Integer openedDays,
    CatalogSource source,
    @Schema(types = {"string", "null"}) @Nullable String sourceRef) {

  /** Shelf life in the given location, or null if storing the item there is not recommended. */
  public @Nullable Integer daysIn(Location location) {
    return switch (location) {
      case PANTRY -> pantryDays;
      case FRIDGE -> fridgeDays;
      case FREEZER -> freezerDays;
    };
  }
}
