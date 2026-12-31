package app.shelfwise.catalog.internal;

import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;

@Configuration(proxyBeanMethods = false)
class CatalogCsvConfig {

  @Bean
  CatalogCsv catalogCsv(@Value("classpath:catalog/catalog.csv") Resource resource)
      throws IOException {
    return CatalogCsv.parse(resource.getContentAsByteArray());
  }
}
