package app.shelfwise.catalog;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.ServletWebRequest;

@RestController
class CatalogController {

  private final CatalogService service;

  CatalogController(CatalogService service) {
    this.service = service;
  }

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
