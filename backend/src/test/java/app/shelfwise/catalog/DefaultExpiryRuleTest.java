package app.shelfwise.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import app.shelfwise.common.Category;
import app.shelfwise.common.Location;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class DefaultExpiryRuleTest {

  private static final LocalDate ADDED_ON = LocalDate.of(2026, 12, 21);
  private static final CatalogItem PANEER = item(Location.FRIDGE, null, 5, 60);

  @Test
  void expiresOn_locationHasDays_addsThoseDays() {
    assertThat(DefaultExpiryRule.expiresOn(ADDED_ON, Location.FRIDGE, PANEER))
        .isEqualTo("2026-12-26");
    assertThat(DefaultExpiryRule.expiresOn(ADDED_ON, Location.FREEZER, PANEER))
        .isEqualTo("2027-02-19");
  }

  @Test
  void expiresOn_locationHasNoDays_usesDefaultLocation() {
    assertThat(DefaultExpiryRule.expiresOn(ADDED_ON, Location.PANTRY, PANEER))
        .isEqualTo("2026-12-26");
  }

  @Test
  void expiresOn_defaultLocationIsNotFridge_fallsBackToThatLocation() {
    CatalogItem rice = item(Location.PANTRY, 365, null, null);

    assertThat(DefaultExpiryRule.expiresOn(ADDED_ON, Location.FREEZER, rice))
        .isEqualTo("2027-12-21");
  }

  @Test
  void expiresOn_noCatalogItem_addsSevenDays() {
    assertThat(DefaultExpiryRule.expiresOn(ADDED_ON, Location.PANTRY, null))
        .isEqualTo("2026-12-28");
  }

  private static CatalogItem item(
      Location defaultLocation, Integer pantryDays, Integer fridgeDays, Integer freezerDays) {
    return new CatalogItem(
        "test",
        "Test",
        List.of(),
        Category.OTHER,
        defaultLocation,
        pantryDays,
        fridgeDays,
        freezerDays,
        null,
        CatalogSource.MANUAL,
        null);
  }
}
