package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.model.User;
import com.samit.marketplaceservice.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.web.reactive.result.view.CsrfRequestDataValueProcessor;
import org.springframework.security.web.server.csrf.CsrfToken;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.reactive.result.view.Rendering;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;

import reactor.core.publisher.Mono;

import java.util.Optional;

/**
 * Model shared by every server-rendered page (header, footer, forms) and the
 * HTML error page for failures inside the view controllers.
 */
@ControllerAdvice(assignableTypes = {
        AuthViewController.class,
        CommerceViewController.class,
        ProductViewController.class,
        SellerViewController.class })
public class ViewAdvice {

    private final UserRepository users;

    public ViewAdvice(UserRepository users) {
        this.users = users;
    }

    /**
     * Resolves the CSRF token and exposes it as the "_csrf" exchange attribute, which is
     * what lets th:action add the hidden _csrf field to every POST form automatically.
     */
    @ModelAttribute("csrf")
    public Mono<CsrfToken> csrf(ServerWebExchange exchange) {
        Mono<CsrfToken> token = exchange.getAttribute(CsrfToken.class.getName());
        return token == null ? Mono.empty()
                : token.doOnNext(t -> exchange.getAttributes()
                        .put(CsrfRequestDataValueProcessor.DEFAULT_CSRF_ATTR_NAME, t));
    }

    /** The signed-in user, or absent for visitors. Drives the role-aware navigation. */
    @ModelAttribute("currentUser")
    public Mono<User> currentUser(ServerWebExchange exchange) {
        return findCurrentUser(exchange);
    }

    @ModelAttribute("searchQuery")
    public String searchQuery(ServerWebExchange exchange) {
        String q = exchange.getRequest().getQueryParams().getFirst("q");
        return q == null ? "" : q;
    }

    @ModelAttribute("activeCategory")
    public String activeCategory(ServerWebExchange exchange) {
        String category = exchange.getRequest().getQueryParams().getFirst("category");
        return category == null ? "" : category;
    }

    /** Not found, forbidden, etc. raised by a page renders the styled error page. */
    @ExceptionHandler(ResponseStatusException.class)
    public Mono<Rendering> handleStatus(ResponseStatusException ex, ServerWebExchange exchange) {
        HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
        return errorPage(exchange, status == null ? HttpStatus.INTERNAL_SERVER_ERROR : status, ex.getReason());
    }

    // @ModelAttribute methods don't run for exception handlers, so the header's
    // user is looked up here.
    private Mono<Rendering> errorPage(ServerWebExchange exchange, HttpStatus status, String message) {
        return findCurrentUser(exchange)
                .map(Optional::of)
                .defaultIfEmpty(Optional.empty())
                .map(user -> {
                    Rendering.Builder<?> view = Rendering.view("error/error")
                            .status(status)
                            .modelAttribute("status", status.value())
                            .modelAttribute("error", status.getReasonPhrase());
                    user.ifPresent(u -> view.modelAttribute("currentUser", u));
                    if (message != null && !message.isBlank()) {
                        view.modelAttribute("message", message);
                    }
                    return view.build();
                });
    }

    private Mono<User> findCurrentUser(ServerWebExchange exchange) {
        return exchange.getPrincipal().flatMap(p -> users.findByEmail(p.getName()));
    }
}
