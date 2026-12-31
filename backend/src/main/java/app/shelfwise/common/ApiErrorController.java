package app.shelfwise.common;

import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Replaces Boot's default {@code /error} body for failures that never reach Spring MVC, such as a
 * request rejected by the HTTP firewall.
 */
@Hidden
@RestController
class ApiErrorController implements ErrorController {

  @RequestMapping("/error")
  ResponseEntity<ProblemDetail> error(HttpServletRequest request) {
    Object status = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
    Object path = request.getAttribute(RequestDispatcher.ERROR_REQUEST_URI);
    // No status means a client opened /error directly.
    HttpStatusCode statusCode =
        status instanceof Integer value ? HttpStatusCode.valueOf(value) : HttpStatus.NOT_FOUND;
    ErrorCode code = ErrorCode.forStatus(statusCode);
    String instance = path instanceof String value ? value : request.getRequestURI();
    return ResponseEntity.status(statusCode)
        .body(ProblemDetails.create(code, statusCode, code.title(), List.of(), instance, request));
  }
}
