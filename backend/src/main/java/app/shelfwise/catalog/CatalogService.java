package app.shelfwise.catalog;

import app.shelfwise.catalog.internal.CatalogCsv;
import org.springframework.stereotype.Service;

/**
 * Serves the catalog this application version was built with.
 *
 * <p>The items come from the CSV rather than from {@code catalog_item}, so that they always match
 * the version. The table exists for foreign keys: it keeps rows that a newer CSV no longer has, and
 * during a deployment it may already hold the rows of another application version.
 */
@Service
public class CatalogService {

  private final CatalogCsv csv;

  CatalogService(CatalogCsv csv) {
    this.csv = csv;
  }

  /** Identifies the content of {@link #catalog()}; used as the HTTP {@code ETag}. */
  public String version() {
    return csv.version();
  }

  /** Returns every catalog item together with the version. */
  public Catalog catalog() {
    return new Catalog(csv.version(), csv.items());
  }
}
