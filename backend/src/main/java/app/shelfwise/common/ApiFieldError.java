package app.shelfwise.common;

/** One entry of the {@code errors} array in an error body. */
public record ApiFieldError(String field, String code, String message) {}
