package app.shelfwise.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.shelfwise.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@IntegrationTest
class CatalogControllerIT {

  @Autowired MockMvc mvc;
  @Autowired CatalogService service;
  @Autowired JsonMapper json;
  @Autowired JdbcClient jdbc;

  @Test
  void catalog_withoutETag_returnsVersionItemsAndETag() throws Exception {
    mvc.perform(get("/api/v1/catalog"))
        .andExpect(status().isOk())
        .andExpect(header().string("ETag", '"' + service.version() + '"'))
        .andExpect(header().string("Cache-Control", "no-cache"))
        .andExpect(jsonPath("$.version", matchesPattern("[0-9a-f]{12}")))
        .andExpect(jsonPath("$.version").value(service.version()))
        .andExpect(jsonPath("$.items.length()", greaterThanOrEqualTo(150)))
        .andExpect(jsonPath("$.items[?(@.id == 'milk')].aliases[*]", hasItem("doodh")));
  }

  @Test
  void catalog_item_hasEveryContractFieldIncludingNulls() throws Exception {
    String body =
        mvc.perform(get("/api/v1/catalog")).andReturn().getResponse().getContentAsString();

    JsonNode milk =
        json.readTree(body)
            .get("items")
            .valueStream()
            .filter(item -> item.get("id").asString().equals("milk"))
            .findFirst()
            .orElseThrow();
    assertThat(milk.propertyNames())
        .containsExactlyInAnyOrder(
            "id",
            "name",
            "aliases",
            "category",
            "defaultLocation",
            "pantryDays",
            "fridgeDays",
            "freezerDays",
            "openedDays",
            "source",
            "sourceRef");
    assertThat(milk.get("pantryDays").isNull()).isTrue();
    assertThat(milk.get("fridgeDays").isInt()).isTrue();
  }

  @Test
  void catalog_matchingETag_returns304WithoutBody() throws Exception {
    String eTag = '"' + service.version() + '"';

    mvc.perform(get("/api/v1/catalog").header("If-None-Match", eTag))
        .andExpect(status().isNotModified())
        .andExpect(header().string("ETag", eTag))
        .andExpect(content().string(""));
  }

  @Test
  void catalog_staleETag_returns200() throws Exception {
    mvc.perform(get("/api/v1/catalog").header("If-None-Match", "\"000000000000\""))
        .andExpect(status().isOk())
        .andExpect(header().string("ETag", '"' + service.version() + '"'));
  }

  @Test
  void catalog_rowOnlyInTheDatabase_isNotServed() throws Exception {
    jdbc.sql(
            """
            insert into catalog_item (id, name, category, default_location, fridge_days, source)
            values ('retired', 'Retired', 'OTHER', 'FRIDGE', 1, 'MANUAL')
            """)
        .update();
    try {
      mvc.perform(get("/api/v1/catalog"))
          .andExpect(jsonPath("$.items[?(@.id == 'retired')]").isEmpty());
    } finally {
      jdbc.sql("delete from catalog_item where id = 'retired'").update();
    }
  }
}
