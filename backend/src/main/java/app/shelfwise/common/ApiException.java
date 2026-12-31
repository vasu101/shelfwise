package app.shelfwise.common;

/** An expected failure that is reported to the client. The detail must be safe to show. */
public class ApiException extends RuntimeException {

  private final ErrorCode code;

  /**
   * @param code decides the HTTP status and the {@code code} field of the error body
   * @param detail text shown to the client
   */
  public ApiException(ErrorCode code, String detail) {
    super(detail);
    this.code = code;
  }

  public ErrorCode code() {
    return code;
  }
}
