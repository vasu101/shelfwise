package app.shelfwise.common;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.io.IOException;
import org.hibernate.validator.constraints.Range;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

class ApiExceptionHandlerTest {

  private final MockMvc mvc =
      MockMvcBuilders.standaloneSetup(new FailingController())
          .setControllerAdvice(new ApiExceptionHandler())
          .addFilters(new RequestIdFilter())
          .build();

  @Test
  void apiException_usesItsCodeStatusAndDetail() throws Exception {
    mvc.perform(get("/api-exception"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"))
        .andExpect(jsonPath("$.detail").value("That email is in use"));
  }

  @Test
  void invalidBody_listsEachFieldError() throws Exception {
    mvc.perform(
            post("/validated")
                .contentType(APPLICATION_JSON)
                .content("{\"leadDays\": 9, \"name\": \" \"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.detail").value("2 fields are invalid"))
        .andExpect(jsonPath("$.errors.length()").value(2))
        .andExpect(jsonPath("$.errors[?(@.field == 'leadDays')].code").value("RANGE"))
        .andExpect(
            jsonPath("$.errors[?(@.field == 'leadDays')].message").value("must be between 1 and 7"))
        .andExpect(jsonPath("$.errors[?(@.field == 'name')].code").value("NOT_BLANK"));
  }

  @Test
  void malformedJson_isAValidationFailureWithoutParserDetails() throws Exception {
    mvc.perform(post("/validated").contentType(APPLICATION_JSON).content("{oops"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
        .andExpect(jsonPath("$.detail").value("Validation failed"));
  }

  @Test
  void unexpectedException_returns500WithoutLeakingTheMessage() throws Exception {
    mvc.perform(get("/unexpected"))
        .andExpect(status().isInternalServerError())
        .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
        .andExpect(content().string(not(containsString("select secret"))));
  }

  @Test
  void clientDisconnect_isNotReportedAsAServerError() throws Exception {
    mvc.perform(get("/disconnect")).andExpect(status().isOk()).andExpect(content().string(""));
  }

  @Test
  void wrongMethod_keeps405AndTheAllowHeader() throws Exception {
    mvc.perform(post("/unexpected"))
        .andExpect(status().isMethodNotAllowed())
        .andExpect(header().string("Allow", "GET"))
        .andExpect(jsonPath("$.status").value(405))
        .andExpect(jsonPath("$.code").value("NOT_FOUND"));
  }

  @RestController
  static class FailingController {

    @GetMapping("/api-exception")
    void apiException() {
      throw new ApiException(ErrorCode.EMAIL_TAKEN, "That email is in use");
    }

    @GetMapping("/unexpected")
    void unexpected() {
      throw new IllegalStateException("select secret from table");
    }

    @GetMapping("/disconnect")
    void disconnect() throws IOException {
      throw new IOException("Broken pipe");
    }

    @PostMapping("/validated")
    void validated(@Valid @RequestBody Body body) {}
  }

  record Body(@Range(min = 1, max = 7) int leadDays, @NotBlank String name) {}
}
