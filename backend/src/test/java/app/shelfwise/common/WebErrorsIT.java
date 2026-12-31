package app.shelfwise.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.shelfwise.IntegrationTest;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * SPA forwarding and error bodies, partly over real HTTP because MockMvc has no /error dispatch.
 */
@IntegrationTest
class WebErrorsIT {

  @Autowired MockMvc mvc;
  @Autowired JsonMapper json;
  @LocalServerPort int port;

  @ParameterizedTest
  @ValueSource(strings = {"/pantry", "/pantry/1/edit", "/a/b/c/d/e", "/apiary", "/v3x"})
  void spaRoute_isForwardedToIndex(String path) throws Exception {
    mvc.perform(get(path)).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"/", "/pantry"})
  void spaRoute_overHttp_servesTheShell(String path) throws Exception {
    HttpResponse<String> response = httpGet(path);

    assertThat(response.statusCode()).isEqualTo(200);
    assertThat(response.body()).contains("spa-test-shell");
  }

  @Test
  void staticAsset_isServedAsFile() throws Exception {
    assertThat(httpGet("/assets/app.js").body()).contains("test asset");
  }

  @ParameterizedTest
  @ValueSource(strings = {"/missing.js", "/assets/missing.css", "/v3/api-docs", "/v3"})
  void missingFileOrDisabledApiDocs_returnsNotFoundProblem(String path) throws Exception {
    mvc.perform(get(path))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("NOT_FOUND"))
        .andExpect(jsonPath("$.instance").value(path));
  }

  @Test
  void requestRejectedByFirewall_returnsProblemBody() throws Exception {
    HttpResponse<String> response = httpGet("/api/v1/catalog;a=b");

    assertThat(response.statusCode()).isEqualTo(400);
    JsonNode body = json.readTree(response.body());
    assertThat(body.get("code").asString()).isEqualTo("VALIDATION_FAILED");
    assertThat(body.get("instance").asString()).isEqualTo("/api/v1/catalog;a=b");
    assertThat(body.get("requestId").asString())
        .isEqualTo(response.headers().firstValue("X-Request-Id").orElseThrow());
  }

  @Test
  void unauthenticatedRequest_doesNotCreateASession() throws Exception {
    HttpResponse<String> response = httpGet("/api/v1/me");

    assertThat(response.statusCode()).isEqualTo(401);
    assertThat(response.headers().allValues("Set-Cookie"))
        .allMatch(cookie -> cookie.startsWith("XSRF-TOKEN="));
  }

  private HttpResponse<String> httpGet(String path) throws Exception {
    try (HttpClient client = HttpClient.newHttpClient()) {
      URI uri = URI.create("http://localhost:" + port + path);
      return client.send(HttpRequest.newBuilder(uri).build(), HttpResponse.BodyHandlers.ofString());
    }
  }
}
