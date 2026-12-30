package app.shelfwise.catalog.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import app.shelfwise.catalog.CatalogItem;
import app.shelfwise.catalog.CatalogSource;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.core.io.ClassPathResource;

/** The first half checks the parser, the second half the curated file itself. */
class CatalogCsvTest {

  @Test
  void parse_validRow_mapsEveryColumn() {
    CatalogItem item =
        parse("milk,Milk,doodh|cow milk,DAIRY,FRIDGE,,5,30,2,FOODKEEPER,123").items().getFirst();

    assertThat(item.id()).isEqualTo("milk");
    assertThat(item.aliases()).containsExactly("doodh", "cow milk");
    assertThat(item.pantryDays()).isNull();
    assertThat(item.fridgeDays()).isEqualTo(5);
    assertThat(item.freezerDays()).isEqualTo(30);
    assertThat(item.openedDays()).isEqualTo(2);
    assertThat(item.source()).isEqualTo(CatalogSource.FOODKEEPER);
    assertThat(item.sourceRef()).isEqualTo("123");
  }

  @Test
  void parse_emptyCells_becomeEmptyListAndNull() {
    CatalogItem item = parse("milk,Milk,,DAIRY,FRIDGE,,5,,,MANUAL,").items().getFirst();

    assertThat(item.aliases()).isEmpty();
    assertThat(item.openedDays()).isNull();
    assertThat(item.sourceRef()).isNull();
  }

  @Test
  void version_isFirst12HexCharactersOfSha256() {
    // printf '%s\n' "$HEADER" | sha256sum
    assertThat(CatalogCsv.parse((CatalogCsv.HEADER + "\n").getBytes(StandardCharsets.UTF_8)))
        .extracting(CatalogCsv::version)
        .isEqualTo("f95ad886b5ed");
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "milk,Milk,,DAIRY,FRIDGE,,5,,,MANUAL", // missing column
        "milk,Milk,,CHEESE,FRIDGE,,5,,,MANUAL,", // unknown category
        "milk,Milk,,DAIRY,CELLAR,,5,,,MANUAL,", // unknown location
        "milk,Milk,,DAIRY,FRIDGE,,five,,,MANUAL,", // not a number
        "milk,Milk,,DAIRY,PANTRY,,5,,,MANUAL,", // default location without days
        "milk,\"Milk\",,DAIRY,FRIDGE,,5,,,MANUAL," // quoting is not supported
      })
  void parse_invalidRow_isRejectedAndNamed(String row) {
    assertThatThrownBy(() -> parse(row))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessageContaining(row);
  }

  @Test
  void catalogFile_hasAtLeast150Rows() throws Exception {
    assertThat(catalog()).hasSizeGreaterThanOrEqualTo(150);
  }

  @Test
  void catalogFile_idsAreUniqueSlugs() throws Exception {
    assertThat(catalog())
        .extracting(CatalogItem::id)
        .doesNotHaveDuplicates()
        .allMatch(id -> id.length() <= 40 && id.matches("[a-z0-9]+(-[a-z0-9]+)*"));
  }

  @Test
  void catalogFile_namesAndAliasesAreTrimmedAndUnambiguous() throws Exception {
    List<String> terms =
        catalog().stream()
            .flatMap(item -> Stream.concat(Stream.of(item.name()), item.aliases().stream()))
            .toList();

    assertThat(terms)
        .allMatch(term -> !term.isBlank() && term.equals(term.strip()) && term.length() <= 80);
    assertThat(terms.stream().map(term -> term.toLowerCase(Locale.ROOT))).doesNotHaveDuplicates();
  }

  @Test
  void catalogFile_daysArePositiveAndWithinTheExpiryLimit() throws Exception {
    assertThat(catalog())
        .flatExtracting(
            CatalogItem::pantryDays,
            CatalogItem::fridgeDays,
            CatalogItem::freezerDays,
            CatalogItem::openedDays)
        .filteredOn(Objects::nonNull)
        .allMatch(days -> (Integer) days >= 1 && (Integer) days <= 3650);
  }

  @Test
  void catalogFile_onlyFoodKeeperRowsHaveASourceRef() throws Exception {
    assertThat(catalog())
        .allMatch(
            item -> (item.source() == CatalogSource.FOODKEEPER) == (item.sourceRef() != null));
  }

  private static CatalogCsv parse(String row) {
    return CatalogCsv.parse((CatalogCsv.HEADER + "\n" + row).getBytes(StandardCharsets.UTF_8));
  }

  private static List<CatalogItem> catalog() throws Exception {
    return CatalogCsv.parse(new ClassPathResource("catalog/catalog.csv").getContentAsByteArray())
        .items();
  }
}
