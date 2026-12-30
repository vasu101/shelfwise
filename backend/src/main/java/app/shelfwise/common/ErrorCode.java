package app.shelfwise.common;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

/** The stable error codes of the API contract (docs/02 §7) with their HTTP status. */
public enum ErrorCode {
  VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "Validation failed"),
  UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Authentication required"),
  INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Invalid credentials"),
  CSRF_INVALID(HttpStatus.FORBIDDEN, "Invalid CSRF token"),
  NOT_FOUND(HttpStatus.NOT_FOUND, "Not found"),
  EMAIL_TAKEN(HttpStatus.CONFLICT, "Email already registered"),
  PAYLOAD_TOO_LARGE(HttpStatus.CONTENT_TOO_LARGE, "Payload too large"),
  RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS, "Too many requests"),
  INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Internal error");

  private final HttpStatus status;
  private final String title;

  ErrorCode(HttpStatus status, String title) {
    this.status = status;
    this.title = title;
  }

  public HttpStatus status() {
    return status;
  }

  public String title() {
    return title;
  }

  /**
   * Picks the code for an error raised by the framework rather than by {@link ApiException}.
   * Statuses the contract has no code for (405, 406, 415…) use the closest documented one.
   */
  static ErrorCode forStatus(HttpStatusCode status) {
    return switch (status.value()) {
      case 401 -> UNAUTHENTICATED;
      case 404, 405 -> NOT_FOUND;
      case 413 -> PAYLOAD_TOO_LARGE;
      case 429 -> RATE_LIMITED;
      default -> status.is4xxClientError() ? VALIDATION_FAILED : INTERNAL_ERROR;
    };
  }
}
