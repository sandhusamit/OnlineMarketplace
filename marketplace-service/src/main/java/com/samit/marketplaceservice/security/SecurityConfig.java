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
import org.springframework.security.web.server.DefaultServerRedirectStrategy;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.server.savedrequest.WebSessionServerRequestCache;
import org.springframework.security.web.server.authentication.ServerAuthenticationFailureHandler;
import org.springframework.security.web.server.authentication.ServerAuthenticationSuccessHandler;
import com.samit.marketplaceservice.repository.UserRepository;
import com.samit.marketplaceservice.service.AuthService;
import java.net.URI;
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
            PasswordEncoder passwordEncoder,
            AuthService authService,
            ClientHandoff handoff) {

        var manager =
                new UserDetailsRepositoryReactiveAuthenticationManager(users);

        manager.setPasswordEncoder(passwordEncoder);

        return http
                .authenticationManager(manager)
                .authorizeExchange(auth -> auth
                        .pathMatchers("/css/**", "/favicon.svg").permitAll()
                        .pathMatchers("/", "/login", "/logout", "/register", "/register/**", "/denied").permitAll()
                        .pathMatchers("/admin", "/customers").hasRole("ADMIN")
                        .pathMatchers("/profile", "/checkout").hasRole("CUSTOMER")
                        .pathMatchers("/customers/**", "/orders", "/orders/**").hasAnyRole("CUSTOMER", "ADMIN")
                        .pathMatchers("/products", "/products/**", "/catalogue").permitAll()
                        .pathMatchers("/admin/products", "/admin/products/**").hasRole("ADMIN")
                        .pathMatchers("/sellers", "/sellers/**")
                        .hasRole("ADMIN")
                        .anyExchange().authenticated()
                )
                // Login, register and logout pages are Thymeleaf views (AuthViewController).
                .formLogin(form -> form
                        .loginPage("/login")
                        .authenticationSuccessHandler(loginSuccess(authService, handoff))
                        .authenticationFailureHandler(loginFailure(handoff)))
                // Signed-in users opening a page their role can't use get the styled 403 page.
                .exceptionHandling(errors -> errors.accessDeniedHandler((exchange, denied) ->
                        new DefaultServerRedirectStrategy().sendRedirect(exchange, URI.create("/denied"))))
                .build();
    }

    /**
     * Sign-ins started from the React client get a JWT and are sent back to it;
     * everyone else continues to the page they asked for, or their role's home
     * page (the same landing pages the React client uses).
     */
    private static ServerAuthenticationSuccessHandler loginSuccess(
            AuthService authService, ClientHandoff handoff) {

        var requestCache = new WebSessionServerRequestCache();
        var redirects = new DefaultServerRedirectStrategy();

        return (webFilterExchange, authentication) -> webFilterExchange.getExchange()
                .getFormData()
                .flatMap(form -> handoff.isReact(form.getFirst(ClientHandoff.CLIENT_PARAM))
                        ? authService.sessionForEmail(authentication.getName())
                                .flatMap(session -> redirects.sendRedirect(
                                        webFilterExchange.getExchange(),
                                        URI.create(handoff.callbackUrl(session.token()))))
                        : requestCache.getRedirectUri(webFilterExchange.getExchange())
                                .defaultIfEmpty(URI.create(homeFor(authentication)))
                                .flatMap(uri -> redirects.sendRedirect(webFilterExchange.getExchange(), uri)));
    }

    private static String homeFor(Authentication authentication) {
        boolean admin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return admin ? "/admin" : "/products";
    }

    private static ServerAuthenticationFailureHandler loginFailure(ClientHandoff handoff) {

        var redirects = new DefaultServerRedirectStrategy();

        return (webFilterExchange, exception) -> webFilterExchange.getExchange()
                .getFormData()
                .flatMap(form -> redirects.sendRedirect(
                        webFilterExchange.getExchange(),
                        URI.create(handoff.isReact(form.getFirst(ClientHandoff.CLIENT_PARAM))
                                ? "/login?error&client=" + ClientHandoff.REACT
                                : "/login?error")));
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
