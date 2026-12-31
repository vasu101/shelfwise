package app.shelfwise.catalog;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** Response body of {@code GET /api/v1/catalog}. */
@Schema(requiredProperties = {"version", "items"})
public record Catalog(String version, List<CatalogItem> items) {}
