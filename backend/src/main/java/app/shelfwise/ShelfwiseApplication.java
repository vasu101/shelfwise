package app.shelfwise;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

// The excluded configuration creates a default user and logs its generated password.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class ShelfwiseApplication {

  public static void main(String[] args) {
    SpringApplication.run(ShelfwiseApplication.class, args);
  }
}
