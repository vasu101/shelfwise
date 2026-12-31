package app.shelfwise.catalog;

import app.shelfwise.common.Location;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** The default expiry rule of docs/02 §5.4. The web client implements the same rule. */
public final class DefaultExpiryRule {

  static final int DAYS_WITHOUT_CATALOG_ITEM = 7;

  private DefaultExpiryRule() {}

  /**
   * Suggests an expiry date. Locations without guidance use the item's default location.
   *
   * @param item the matching catalog item, or null if there is none
   */
  public static LocalDate expiresOn(
      LocalDate addedOn, Location location, @Nullable CatalogItem item) {
    return addedOn.plusDays(shelfLifeDays(location, item));
  }

  private static int shelfLifeDays(Location location, @Nullable CatalogItem item) {
    if (item == null) {
      return DAYS_WITHOUT_CATALOG_ITEM;
    }
    Integer days = item.daysIn(location);
    // The CSV parser guarantees that the default location has a value.
    return days != null ? days : item.daysIn(item.defaultLocation());
  }
}
