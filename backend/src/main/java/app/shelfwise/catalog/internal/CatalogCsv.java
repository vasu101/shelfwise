package app.shelfwise.catalog.internal;

import app.shelfwise.catalog.CatalogItem;
import app.shelfwise.catalog.CatalogSource;
import app.shelfwise.common.Category;
import app.shelfwise.common.Location;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;

/**
 * The curated catalog file and its version. The format is deliberately plain: one row per line,
 * comma-separated, aliases separated by {@code |}, empty means null, no quoting.
 *
 * @param version first 12 hexadecimal characters of the SHA-256 of the file
 */
public record CatalogCsv(String version, List<CatalogItem> items) {

  static final String HEADER =
      "id,name,aliases,category,default_location,"
          + "pantry_days,fridge_days,freezer_days,opened_days,source,source_ref";

  private static final int COLUMNS = HEADER.split(",").length;
  private static final int VERSION_LENGTH = 12;

  /**
   * Parses the whole file.
   *
   * @throws IllegalArgumentException if the header or any row is invalid; the message quotes the
   *     row
   */
  static CatalogCsv parse(byte[] content) {
    List<String> lines = new String(content, StandardCharsets.UTF_8).lines().toList();
    if (lines.isEmpty() || !lines.getFirst().equals(HEADER)) {
      throw new IllegalArgumentException("Catalog CSV must start with the header: " + HEADER);
    }
    List<CatalogItem> items = lines.stream().skip(1).map(CatalogCsv::parseRow).toList();
    return new CatalogCsv(sha256(content).substring(0, VERSION_LENGTH), items);
  }

  private static CatalogItem parseRow(String line) {
    String[] cells = line.split(",", -1);
    if (cells.length != COLUMNS || line.contains("\"")) {
      throw new IllegalArgumentException(
          "Catalog CSV row needs " + COLUMNS + " unquoted columns: " + line);
    }
    try {
      CatalogItem item =
          new CatalogItem(
              cells[0],
              cells[1],
              cells[2].isEmpty() ? List.of() : List.of(cells[2].split("\\|")),
              Category.valueOf(cells[3]),
              Location.valueOf(cells[4]),
              days(cells[5]),
              days(cells[6]),
              days(cells[7]),
              days(cells[8]),
              CatalogSource.valueOf(cells[9]),
              cells[10].isEmpty() ? null : cells[10]);
      if (item.daysIn(item.defaultLocation()) == null) {
        throw new IllegalArgumentException("default_location has no days");
      }
      return item;
    } catch (IllegalArgumentException ex) {
      throw new IllegalArgumentException("Invalid catalog CSV row: " + line, ex);
    }
  }

  private static Integer days(String cell) {
    return cell.isEmpty() ? null : Integer.valueOf(cell);
  }

  private static String sha256(byte[] content) {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
    } catch (NoSuchAlgorithmException ex) {
      throw new IllegalStateException(ex); // Every Java platform must provide SHA-256.
    }
  }
}
