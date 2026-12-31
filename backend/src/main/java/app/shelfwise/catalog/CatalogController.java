package app.shelfwise.catalog;

import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.ServletWebRequest;

/** {@code GET /api/v1/catalog} (docs/02 §7). Public, because guests need it too. */
@RestController
class CatalogController {

  private final CatalogService service;

  CatalogController(CatalogService service) {
    this.service = service;
  }

  /** Returns the catalog, or 304 when {@code If-None-Match} names the current version. */
  @ApiResponse(responseCode = "200", description = "The catalog, with its version as the ETag")
  @ApiResponse(
      responseCode = "304",
      description = "If-None-Match names the current version",
      content = @Content)
  @GetMapping(path = "/api/v1/catalog", produces = MediaType.APPLICATION_JSON_VALUE)
  ResponseEntity<Catalog> catalog(ServletWebRequest request) {
    // Without this, Spring Security adds no-store and browsers would never revalidate.
    request.getResponse().setHeader("Cache-Control", CacheControl.noCache().getHeaderValue());
    if (request.checkNotModified(service.version())) {
      return null; // The 304 status and the ETag are already on the response.
    }
    return ResponseEntity.ok(service.catalog());
  }
}
