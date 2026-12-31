package app.shelfwise;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModularityTest {

  private final ApplicationModules modules = ApplicationModules.of(ShelfwiseApplication.class);

  @Test
  void moduleBoundaries_areRespected() {
    modules.verify();
  }

  @Test
  void modules_areTheOnesBuiltSoFar() {
    assertThat(modules.stream().map(module -> module.getIdentifier().toString()))
        .containsExactlyInAnyOrder("auth", "catalog", "common");
  }
}
