package com.samit.marketplaceservice.service;

import com.samit.marketplaceservice.dto.*;
import com.samit.marketplaceservice.model.*;
import com.samit.marketplaceservice.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;

import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.time.Instant;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

@Service
public class AuthService {

    private final UserRepository users;
    private final SellerRepository sellers;
    private final SellerService sellerService;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;

    public AuthService(
            UserRepository users,
            SellerRepository sellers,
            SellerService sellerService,
            PasswordEncoder encoder,
            JwtEncoder jwtEncoder) {

        this.users = users;
        this.sellers = sellers;
        this.sellerService = sellerService;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
    }

    public Mono<AuthResponse> register(RegisterRequest request) {

        String email = request.email().trim()
                .toLowerCase(Locale.ROOT);

        if (!"CUSTOMER".equals(request.role())
                && !"SELLER".equals(request.role())) {
            return Mono.error(new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid role"));
        }

        Role role = Role.valueOf(request.role());

        if (role == Role.SELLER &&
                (request.storeName() == null ||
                        request.storeName().isBlank() ||
                        request.storeName().length() > 80)) {

            return Mono.error(new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Valid store name required"));
        }

        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            return Mono.error(new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Password exceeds byte limit"));
        }

        return users.existsByEmail(email)
                .flatMap(exists -> {
                    if (exists) {
                        return Mono.error(new ResponseStatusException(
                                HttpStatus.CONFLICT, "Email already registered"));
                    }

                    return Mono.fromCallable(() -> new User(
                                    null,
                                    request.name(),
                                    email,
                                    encoder.encode(request.password()),
                                    request.phone(),
                                    role
                            )).subscribeOn(Schedulers.boundedElastic())
                            .flatMap(users::save);
                })
                .flatMap(user -> {
                    if (user.role() == Role.SELLER) {
                        return sellerService.create(
                                new CreateSellerRequest(
                                        user.id(),
                                        request.storeName(),
                                        user.name(),
                                        user.email(),
                                        user.phone(),
                                        "",
                                        ""
                                )
                        ).then(createSession(user));
                    }

                    return createSession(user);
                });
    }

    public Mono<AuthResponse> login(LoginRequest request) {

        return users.findByEmail(
                        request.email().trim().toLowerCase(Locale.ROOT))
                .flatMap(user -> Mono.fromCallable(() ->
                                encoder.matches(request.password(), user.passwordHash()))
                        .subscribeOn(Schedulers.boundedElastic())
                        .flatMap(matches -> matches
                                ? Mono.just(user)
                                : Mono.error(invalidCredentials())))
                .switchIfEmpty(Mono.error(invalidCredentials()))
                .flatMap(this::createSession);
    }

    /**
     * Issues a JWT session for a user who has already been authenticated by the
     * server-rendered login form, so the React client can be handed a token.
     */
    public Mono<AuthResponse> sessionForEmail(String email) {

        return users.findByEmail(email.trim().toLowerCase(Locale.ROOT))
                .switchIfEmpty(Mono.error(invalidCredentials()))
                .flatMap(this::createSession);
    }

    public Mono<UserResponse> me(String userId) {

        return users.findById(userId)
                .switchIfEmpty(Mono.error(invalidCredentials()))
                .flatMap(this::toResponse);
    }

    private Mono<AuthResponse> createSession(User user) {

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.id())
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .claim("role", user.role().name())
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        String token = jwtEncoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();

        return toResponse(user)
                .map(response -> new AuthResponse(token, response));
    }

    private Mono<UserResponse> toResponse(User user) {

        return sellers.findByUserId(user.id())
                .map(seller -> seller.id())
                .defaultIfEmpty("")
                .map(sellerId -> new UserResponse(
                        user.id(),
                        user.name(),
                        user.email(),
                        user.phone(),
                        user.role(),
                        sellerId.isEmpty() ? null : sellerId
                ));
    }

    private ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid credentials");
    }
}