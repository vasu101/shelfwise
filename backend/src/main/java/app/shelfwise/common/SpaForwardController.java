package app.shelfwise.common;

import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import java.util.regex.Pattern;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** Serves the SPA for client-side routes such as {@code /pantry} (docs/02 §10). */
@Hidden
@Controller
class SpaForwardController {

  private static final Pattern SERVER_PATH = Pattern.compile("/(api|actuator|v3)(/.*)?");

  /** Matches any depth, as long as the last segment has no file extension. */
  @GetMapping("/**/{segment:[^.]+}")
  String forward(HttpServletRequest request) {
    String path = request.getRequestURI().substring(request.getContextPath().length());
    if (SERVER_PATH.matcher(path).matches()) {
      throw new ApiException(ErrorCode.NOT_FOUND, ErrorCode.NOT_FOUND.title());
    }
    return "forward:/index.html";
  }
}
