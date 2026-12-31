package app.shelfwise.auth;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.config.annotation.web.configurers.RequestCacheConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.servlet.HandlerExceptionResolver;

/**
 * Access rules only. Sign-in, sessions and the login limiter arrive with M3; until then nobody can
 * authenticate, so every protected endpoint answers 401.
 */
@Configuration(proxyBeanMethods = false)
class SecurityConfig {

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      @Qualifier("handlerExceptionResolver") HandlerExceptionResolver exceptionResolver) {
    return http.authorizeHttpRequests(auth ->
            auth.requestMatchers(HttpMethod.GET, "/api/v1/catalog", "/actuator/health")
                .permitAll()
                .requestMatchers("/api/**", "/actuator/**")
                .authenticated()
                // Static files, SPA routes and, in dev, the API description.
                .requestMatchers(HttpMethod.GET, "/**")
                .permitAll()
                .requestMatchers(HttpMethod.HEAD, "/**")
                .permitAll()
                .requestMatchers("/error")
                .permitAll()
                .anyRequest()
                .authenticated())
        .csrf(CsrfConfigurer::spa)
        .formLogin(AbstractHttpConfigurer::disable)
        .httpBasic(AbstractHttpConfigurer::disable)
        .logout(AbstractHttpConfigurer::disable)
        .requestCache(RequestCacheConfigurer::disable)
        // Errors go through the MVC advice so that they share the one ProblemDetail shape.
        .exceptionHandling(errors ->
            errors
                .authenticationEntryPoint((request, response, ex) ->
                    exceptionResolver.resolveException(request, response, null, ex))
                .accessDeniedHandler((request, response, ex) ->
                    exceptionResolver.resolveException(request, response, null, ex)))
        .build();
  }
}
