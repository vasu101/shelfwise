package app.shelfwise.catalog.internal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionOperations;

/**
 * Upserts the catalog CSV on startup. This runs before the web server accepts requests: otherwise a
 * client could cache an empty or outdated catalog under the new version and never refresh it.
 */
@Component
class CatalogSeeder implements SmartInitializingSingleton {

  private static final Logger log = LoggerFactory.getLogger(CatalogSeeder.class);

  private final CatalogCsv csv;
  private final CatalogRepository repository;
  private final TransactionOperations transaction;

  CatalogSeeder(CatalogCsv csv, CatalogRepository repository, TransactionOperations transaction) {
    this.csv = csv;
    this.repository = repository;
    this.transaction = transaction;
  }

  @Override
  public void afterSingletonsInstantiated() {
    seed();
  }

  void seed() {
    transaction.executeWithoutResult(status -> repository.upsertAll(csv.items()));
    log.info("Catalog version {} seeded with {} items", csv.version(), csv.items().size());
  }
}
