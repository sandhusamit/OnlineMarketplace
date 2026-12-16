package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.dto.RegisterRequest;
import com.samit.marketplaceservice.security.ClientHandoff;
import com.samit.marketplaceservice.service.AuthService;

import jakarta.validation.Validator;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.reactive.result.view.Rendering;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.util.UriComponentsBuilder;

import reactor.core.publisher.Mono;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

/**
 * Server-rendered sign-in, registration and sign-out pages, shared by the
 * Thymeleaf UI and the React client (which links here with ?client=react).
 * The login POST itself is handled by Spring Security (see SecurityConfig).
 */
@Controller
public class AuthViewController {

    private static final Map<String, String> FIELD_LABELS = Map.of(
            "name", "Full name",
            "email", "Email",
            "password", "Password",
            "role", "Account type");

    private final AuthService auth;
    private final ClientHandoff handoff;
    private final Validator validator;

    public AuthViewController(AuthService auth, ClientHandoff handoff, Validator validator) {
        this.auth = auth;
        this.handoff = handoff;
        this.validator = validator;
    }

    /** Form submitted by the registration page. */
    public record RegisterForm(String name, String email, String password, String role,
            String storeName, String phone, String client) {
    }

    @GetMapping("/login")
    public String login(ServerWebExchange exchange, Model model) {
        MultiValueMap<String, String> query = exchange.getRequest().getQueryParams();
        String client = handoff.normalize(query.getFirst(ClientHandoff.CLIENT_PARAM));

        model.addAttribute("error", query.containsKey("error"));
        model.addAttribute("registered", query.containsKey("registered"));
        model.addAttribute("loggedOut", query.containsKey("logout"));
        addClientLinks(model, client, null);
        return "auth/login";
    }

    @GetMapping("/register")
    public String register(@RequestParam(required = false) String role,
            @RequestParam(required = false) String client, Model model) {

        String normalizedRole = "SELLER".equals(role) ? "SELLER" : "CUSTOMER";
        return registerView(model,
                new RegisterForm("", "", "", normalizedRole, "", "", handoff.normalize(client)),
                null, List.of());
    }

    /** Older links to the customer-only page now go to the shared registration page. */
    @GetMapping("/register/customer")
    public String registerCustomer() {
        return "redirect:/register?role=CUSTOMER";
    }

    @PostMapping("/register")
    public Mono<Rendering> submitRegistration(@ModelAttribute RegisterForm form) {

        String client = handoff.normalize(form.client());
        RegisterRequest request = new RegisterRequest(
                trim(form.name()), trim(form.email()), form.password(), form.role(),
                trim(form.storeName()), trim(form.phone()));

        List<String> fieldErrors = validator.validate(request).stream()
                .sorted(Comparator.comparing(v -> v.getPropertyPath().toString()))
                .map(v -> FIELD_LABELS.getOrDefault(v.getPropertyPath().toString(),
                        v.getPropertyPath().toString()) + " " + v.getMessage())
                .toList();

        if (!fieldErrors.isEmpty()) {
            return Mono.just(registerRendering(form, client, null, fieldErrors));
        }

        return auth.register(request)
                .map(session -> handoff.isReact(client)
                        ? Rendering.redirectTo(handoff.callbackUrl(session.token())).build()
                        : Rendering.redirectTo("/login?registered").build())
                .onErrorResume(ResponseStatusException.class, e -> Mono.just(
                        registerRendering(form, client, e.getReason(), List.of())));
    }

    /** Confirmation page; the POST to /logout is handled by Spring Security. */
    @GetMapping("/logout")
    public String logout() {
        return "auth/logout";
    }

    /** Where Spring Security sends signed-in users who open a page their role can't use. */
    @GetMapping("/denied")
    public String denied(ServerWebExchange exchange, Model model) {
        exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
        model.addAttribute("status", HttpStatus.FORBIDDEN.value());
        model.addAttribute("error", HttpStatus.FORBIDDEN.getReasonPhrase());
        return "error/error";
    }

    private String registerView(Model model, RegisterForm form, String error, List<String> fieldErrors) {
        model.addAttribute("form", form);
        model.addAttribute("formError", error);
        model.addAttribute("fieldErrors", fieldErrors);
        addClientLinks(model, form.client(), form.role());
        return "auth/register";
    }

    private Rendering registerRendering(RegisterForm form, String client, String error, List<String> fieldErrors) {
        // Never echo the password back into the page.
        RegisterForm safe = new RegisterForm(form.name(), form.email(), "",
                "SELLER".equals(form.role()) ? "SELLER" : "CUSTOMER",
                form.storeName(), form.phone(), client);

        Rendering.Builder<?> view = Rendering.view("auth/register")
                .modelAttribute("form", safe)
                .modelAttribute("fieldErrors", fieldErrors);
        if (error != null) {
            view.modelAttribute("formError", error);
        }
        if (client != null) {
            view.modelAttribute("client", client);
        }
        return view.modelAttribute("loginUrl", link("/login", client, null)).build();
    }

    private void addClientLinks(Model model, String client, String role) {
        model.addAttribute("client", client);
        model.addAttribute("loginUrl", link("/login", client, null));
        model.addAttribute("registerUrl", link("/register", client, role));
    }

    private static String link(String path, String client, String role) {
        UriComponentsBuilder uri = UriComponentsBuilder.fromPath(path);
        if (client != null) {
            uri.queryParam(ClientHandoff.CLIENT_PARAM, client);
        }
        if (role != null) {
            uri.queryParam("role", role);
        }
        return uri.build().toUriString();
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }
}
