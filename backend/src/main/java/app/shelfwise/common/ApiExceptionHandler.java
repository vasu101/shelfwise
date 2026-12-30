package app.shelfwise.common;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.validation.BindException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.web.util.DisconnectedClientHelper;

/**
 * Maps every exception to the error body of docs/02 §7. The security filter chain delegates here
 * too, so there is a single place that decides what an error looks like.
 */
@RestControllerAdvice
class ApiExceptionHandler extends ResponseEntityExceptionHandler {

  private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

  @ExceptionHandler
  ResponseEntity<Object> handleApiException(ApiException ex, WebRequest request) {
    return respond(ex.code(), ex.code().status(), ex.getMessage(), List.of(), null, request);
  }

  @ExceptionHandler
  ResponseEntity<Object> handleAuthentication(AuthenticationException ex, WebRequest request) {
    ErrorCode code = ErrorCode.UNAUTHENTICATED;
    return respond(code, code.status(), "Sign in to continue", List.of(), null, request);
  }

  @ExceptionHandler
  ResponseEntity<Object> handleCsrf(CsrfException ex, WebRequest request) {
    ErrorCode code = ErrorCode.CSRF_INVALID;
    String detail = "The CSRF token is missing or does not match";
    return respond(code, code.status(), detail, List.of(), null, request);
  }

  @ExceptionHandler
  ResponseEntity<Object> handleUnexpected(Exception ex, WebRequest request) {
    if (DisconnectedClientHelper.isClientDisconnectedException(ex)) {
      return null; // Nobody is left to answer, and it is not a server fault.
    }
    log.error("Unhandled exception", ex);
    ErrorCode code = ErrorCode.INTERNAL_ERROR;
    return respond(code, code.status(), "Something went wrong", List.of(), null, request);
  }

  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException ex,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    List<ApiFieldError> errors = fieldErrors(ex);
    String detail =
        errors.size() == 1 ? "1 field is invalid" : errors.size() + " fields are invalid";
    return respond(ErrorCode.VALIDATION_FAILED, status, detail, errors, headers, request);
  }

  /** Every other Spring MVC exception ends up here. */
  @Override
  protected ResponseEntity<Object> handleExceptionInternal(
      Exception ex, Object body, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
    if (DisconnectedClientHelper.isClientDisconnectedException(ex)) {
      return null;
    }
    if (status.is5xxServerError()) {
      log.error("Unhandled exception", ex);
    }
    ErrorCode code = ErrorCode.forStatus(status);
    return respond(code, status, code.title(), List.of(), headers, request);
  }

  private static List<ApiFieldError> fieldErrors(BindException ex) {
    return ex.getFieldErrors().stream()
        .map(e -> new ApiFieldError(e.getField(), fieldErrorCode(e), e.getDefaultMessage()))
        .toList();
  }

  /** {@code @Range} becomes {@code RANGE}, {@code @NotBlank} becomes {@code NOT_BLANK}. */
  private static String fieldErrorCode(FieldError error) {
    String constraint = error.getCode() == null ? "Invalid" : error.getCode();
    return constraint.replaceAll("([a-z])([A-Z])", "$1_$2").toUpperCase(Locale.ROOT);
  }

  private static ResponseEntity<Object> respond(
      ErrorCode code,
      HttpStatusCode status,
      String detail,
      List<ApiFieldError> errors,
      HttpHeaders headers,
      WebRequest webRequest) {
    HttpServletRequest request = ((ServletWebRequest) webRequest).getRequest();
    ProblemDetail problem =
        ProblemDetails.create(code, status, detail, errors, request.getRequestURI(), request);
    return ResponseEntity.status(status).headers(headers).body(problem);
  }
}
