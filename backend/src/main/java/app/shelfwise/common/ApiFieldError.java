package app.shelfwise.common;

/**
 * One entry of the {@code errors} array in an error body.
 *
 * @param field name of the invalid field
 * @param code violated constraint in upper snake case, for example {@code NOT_BLANK}
 * @param message explanation for people
 */
public record ApiFieldError(String field, String code, String message) {}
