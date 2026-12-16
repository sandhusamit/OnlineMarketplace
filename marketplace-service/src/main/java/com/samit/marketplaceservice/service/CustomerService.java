package com.samit.marketplaceservice.service;

import com.samit.marketplaceservice.model.*;
import com.samit.marketplaceservice.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.*;
import java.util.Locale;

@Service
public class CustomerService {
    public record Profile(String id, String name, String email, String phone, String shippingAddress) {
    }

    public record Edit(String name, String email, String phone, String shippingAddress) {
    }

    private final UserRepository users;
    private final CustomerProfileRepository profiles;

    public CustomerService(UserRepository users, CustomerProfileRepository profiles) {
        this.users = users;
        this.profiles = profiles;
    }

    public Mono<User> user(String id) {
        return users.findById(id).filter(u -> u.role() == Role.CUSTOMER)
                .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found")));
    }

    private Mono<Profile> view(User u) {
        return profiles.findById(u.id()).map(CustomerProfile::shippingAddress).defaultIfEmpty("")
                .map(a -> new Profile(u.id(), u.name(), u.email(), u.phone(), a));
    }

    public Flux<Profile> list() {
        return users.findAll().filter(u -> u.role() == Role.CUSTOMER).concatMap(this::view);
    }

    public Mono<Profile> get(String id) {
        return user(id).flatMap(this::view);
    }

    public Mono<Profile> update(String id, Edit e) {
        return Mono.defer(() -> {
            if (e.name() == null || e.name().isBlank() || e.email() == null
                    || !e.email().matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+"))
                return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid name and email required"));
            String email = e.email().trim().toLowerCase(Locale.ROOT);
            return user(id)
                    .flatMap(u -> users.findByEmail(email).filter(other -> !other.id().equals(id)).hasElement()
                            .flatMap(taken -> taken
                                    ? Mono.error(new ResponseStatusException(HttpStatus.CONFLICT,
                                            "Email already registered"))
                                    : users.save(new User(id, e.name(), email, u.passwordHash(), e.phone(), u.role()))))
                    .flatMap(u -> profiles
                            .save(new CustomerProfile(id, e.shippingAddress() == null ? "" : e.shippingAddress()))
                            .then(view(u)));
        });
    }
}