package app.shelfwise.common;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;

/** Builds the one error body shape defined in docs/02 §7. */
final class ProblemDetails {

  private ProblemDetails() {}

  static ProblemDetail create(
      ErrorCode code,
      HttpStatusCode status,
      String detail,
      List<ApiFieldError> errors,
      String path,
      HttpServletRequest request) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
    problem.setType(URI.create("about:blank"));
    problem.setTitle(code.title());
    problem.setInstance(URI.create(path));
    problem.setProperty("code", code.name());
    problem.setProperty("requestId", RequestIdFilter.requestId(request));
    problem.setProperty("errors", errors);
    return problem;
  }
}
