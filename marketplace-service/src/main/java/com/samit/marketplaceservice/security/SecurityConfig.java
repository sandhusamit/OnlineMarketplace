package com.samit.marketplaceservice.security;

import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.authentication.UserDetailsRepositoryReactiveAuthenticationManager;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.util.matcher.ServerWebExchangeMatchers;
import org.springframework.security.web.server.context.NoOpServerSecurityContextRepository;
import org.springframework.security.oauth2.server.resource.authentication.*;
import org.springframework.security.config.Customizer;
import com.samit.marketplaceservice.repository.UserRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.ReactiveUserDetailsService;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    @Order(1)
    public SecurityWebFilterChain apiSecurity(ServerHttpSecurity http) {

        JwtGrantedAuthoritiesConverter roles =
                new JwtGrantedAuthoritiesConverter();

        roles.setAuthoritiesClaimName("role");
        roles.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(roles);

        return http
                .securityMatcher(
                        ServerWebExchangeMatchers.pathMatchers("/api/**"))
                .csrf(csrf -> csrf.disable())
                .securityContextRepository(
                        NoOpServerSecurityContextRepository.getInstance())
                .authorizeExchange(auth -> auth
                        .pathMatchers("/api/system/**").permitAll()
                        .pathMatchers(HttpMethod.GET, "/api/products", "/api/products/**").permitAll()
                        .pathMatchers("/api/products", "/api/products/**").hasAnyRole("SELLER", "ADMIN")
                        .pathMatchers(HttpMethod.POST,
                                "/api/auth/login",
                                "/api/auth/register").permitAll()
                        .pathMatchers(HttpMethod.GET,
                                "/api/sellers/**").permitAll()
                        .pathMatchers(HttpMethod.POST,
                                "/api/sellers").hasRole("ADMIN")
                        .pathMatchers(HttpMethod.PUT,
                                "/api/sellers/**").hasAnyRole("SELLER", "ADMIN")
                        .pathMatchers(HttpMethod.PATCH,
                                "/api/sellers/**").hasAnyRole("SELLER", "ADMIN")
                        .pathMatchers(HttpMethod.DELETE,
                                "/api/sellers/**").hasRole("ADMIN")
                        .anyExchange().authenticated()
                )
                .oauth2ResourceServer(oauth -> oauth
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(
                                new ReactiveJwtAuthenticationConverterAdapter(converter)))
                )
                .build();
    }

    @Bean
    @Order(2)
    public SecurityWebFilterChain webSecurity(
            ServerHttpSecurity http,
            ReactiveUserDetailsService users,
            PasswordEncoder passwordEncoder) {

        var manager =
                new UserDetailsRepositoryReactiveAuthenticationManager(users);

        manager.setPasswordEncoder(passwordEncoder);

        return http
                .authenticationManager(manager)
                .authorizeExchange(auth -> auth
                        .pathMatchers("/css/**").permitAll()
                        .pathMatchers(HttpMethod.GET, "/register/customer").permitAll()
                        .pathMatchers("/admin", "/customers").hasRole("ADMIN")
                        .pathMatchers("/profile", "/checkout").hasRole("CUSTOMER")
                        .pathMatchers("/customers/**", "/orders", "/orders/**").hasAnyRole("CUSTOMER", "ADMIN")
                        .pathMatchers("/products", "/products/**", "/catalogue").permitAll()
                        .pathMatchers("/admin/products", "/admin/products/**").hasRole("ADMIN")
                        .pathMatchers("/sellers", "/sellers/**")
                        .hasRole("ADMIN")
                        .anyExchange().authenticated()
                )
                .formLogin(Customizer.withDefaults())
                .build();
    }

    @Bean
    public ReactiveUserDetailsService userDetailsService(
            UserRepository users) {

        return username -> users.findByEmail(
                        username.trim().toLowerCase(java.util.Locale.ROOT))
                .map(user -> User.withUsername(user.email())
                        .password(user.passwordHash())
                        .roles(user.role().name())
                        .build());
    }
}
