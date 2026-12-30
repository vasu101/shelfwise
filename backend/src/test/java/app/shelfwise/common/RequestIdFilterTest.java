package app.shelfwise.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RequestIdFilterTest {

  private final MockHttpServletRequest request = new MockHttpServletRequest();
  private final MockHttpServletResponse response = new MockHttpServletResponse();

  @Test
  void validHeader_isKeptInMdcResponseAndRequest() throws Exception {
    request.addHeader(RequestIdFilter.HEADER, "abc-123");

    assertThat(filterAndCaptureMdc()).isEqualTo("abc-123");
    assertThat(response.getHeader(RequestIdFilter.HEADER)).isEqualTo("abc-123");
    assertThat(RequestIdFilter.requestId(request)).isEqualTo("abc-123");
  }

  @Test
  void missingHeader_createsAnId() throws Exception {
    assertThat(filterAndCaptureMdc())
        .hasSize(36)
        .isEqualTo(response.getHeader(RequestIdFilter.HEADER));
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "a b", "line\nbreak", "<script>"})
  void unsafeHeader_isReplaced(String value) throws Exception {
    request.addHeader(RequestIdFilter.HEADER, value);

    assertThat(filterAndCaptureMdc()).hasSize(36);
  }

  @Test
  void tooLongHeader_isReplaced() throws Exception {
    request.addHeader(RequestIdFilter.HEADER, "a".repeat(65));

    assertThat(filterAndCaptureMdc()).hasSize(36);
  }

  @Test
  void mdc_isClearedAfterTheRequest() throws Exception {
    filterAndCaptureMdc();

    assertThat(MDC.get(RequestIdFilter.MDC_KEY)).isNull();
  }

  private String filterAndCaptureMdc() throws Exception {
    AtomicReference<String> captured = new AtomicReference<>();
    new RequestIdFilter()
        .doFilter(request, response, (req, res) -> captured.set(MDC.get(RequestIdFilter.MDC_KEY)));
    return captured.get();
  }
}
