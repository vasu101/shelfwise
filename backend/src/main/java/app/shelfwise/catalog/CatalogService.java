package app.shelfwise.catalog;

import app.shelfwise.catalog.internal.CatalogCsv;
import app.shelfwise.catalog.internal.CatalogRepository;
import org.springframework.stereotype.Service;

@Service
public class CatalogService {

  private final CatalogCsv csv;
  private final CatalogRepository repository;

  CatalogService(CatalogCsv csv, CatalogRepository repository) {
    this.csv = csv;
    this.repository = repository;
  }

  public String version() {
    return csv.version();
  }

  public Catalog catalog() {
    return new Catalog(csv.version(), repository.findAll());
  }
}
