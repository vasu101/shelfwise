package app.shelfwise.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.shelfwise.IntegrationTest;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@IntegrationTest
class SecurityConfigIT {

  @Autowired MockMvc mvc;

  @Test
  void protectedEndpoint_withoutSession_returnsTheContractErrorBody() throws Exception {
    mvc.perform(get("/api/v1/me").header("X-Request-Id", "req-1"))
        .andExpect(status().isUnauthorized())
        .andExpect(content().contentType("application/problem+json"))
        .andExpect(header().string("X-Request-Id", "req-1"))
        .andExpect(header().doesNotExist("WWW-Authenticate"))
        .andExpect(jsonPath("$.type").value("about:blank"))
        .andExpect(jsonPath("$.title").value("Authentication required"))
        .andExpect(jsonPath("$.status").value(401))
        .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
        .andExpect(jsonPath("$.detail").value("Sign in to continue"))
        .andExpect(jsonPath("$.instance").value("/api/v1/me"))
        .andExpect(jsonPath("$.requestId").value("req-1"))
        .andExpect(jsonPath("$.errors").isEmpty());
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "/api/v1/sync/changes",
        "/api/v1/insights",
        "/api/v1/catalog/milk",
        "/api/v1/unknown",
        "/actuator",
        "/actuator/env"
      })
  void protectedPath_withoutSession_returns401(String path) throws Exception {
    mvc.perform(get(path).accept("text/html"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
  }

  @Test
  void stateChange_withoutCsrfToken_returnsCsrfInvalid() throws Exception {
    mvc.perform(post("/api/v1/sync/push"))
        .andExpect(status().isForbidden())
        .andExpect(content().contentType("application/problem+json"))
        .andExpect(jsonPath("$.code").value("CSRF_INVALID"))
        .andExpect(jsonPath("$.requestId", matchesPattern("[0-9a-f-]{36}")));
  }

  @Test
  void stateChange_withCsrfTokenButNoSession_returns401() throws Exception {
    mvc.perform(post("/api/v1/sync/push").with(matchingCsrfTokens()))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
  }

  @Test
  void csrfCookie_echoedInHeader_isAccepted() throws Exception {
    Cookie token =
        mvc.perform(get("/api/v1/catalog")).andReturn().getResponse().getCookie("XSRF-TOKEN");
    assertThat(token).isNotNull();
    assertThat(token.isHttpOnly()).isFalse();

    mvc.perform(post("/api/v1/sync/push").cookie(token).header("X-XSRF-TOKEN", token.getValue()))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void health_isPublicAndShowsOnlyTheStatus() throws Exception {
    mvc.perform(get("/actuator/health"))
        .andExpect(status().isOk())
        .andExpect(content().json("{\"status\":\"UP\"}", JsonCompareMode.STRICT));
  }

  @Test
  void loginPage_isNotGenerated() throws Exception {
    mvc.perform(post("/login").with(matchingCsrfTokens())).andExpect(status().isUnauthorized());
  }

  /**
   * Sends the token as the SPA does. Spring Security's own {@code csrf()} helper replaces the token
   * repository of the application context, which all ITs share, and so breaks other tests.
   */
  private static RequestPostProcessor matchingCsrfTokens() {
    return request -> {
      request.setCookies(new Cookie("XSRF-TOKEN", "test-token"));
      request.addHeader("X-XSRF-TOKEN", "test-token");
      return request;
    };
  }
}
