package app.shelfwise;

import org.springframework.boot.SpringApplication;

public class TestShelfwiseApplication {

  public static void main(String[] args) {
    SpringApplication.from(ShelfwiseApplication::main)
        .with(TestcontainersConfiguration.class)
        .run(args);
  }
}
