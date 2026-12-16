package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.service.ProductService;
import com.samit.marketplaceservice.dto.ProductRequest;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.util.MultiValueMap;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;
import java.util.Map;
import java.math.BigDecimal;

@Controller
public class ProductViewController {
    private final ProductService service;

    public ProductViewController(ProductService service) {
        this.service = service;
    }

    @GetMapping("/")
    public String home() {
        return "redirect:/products";
    }

    @GetMapping({ "/products", "/catalogue" })
    public Mono<String> list(@RequestParam Map<String, String> q, Model m) {
        return service.search(q, null, false).collectList().map(p -> {
            m.addAttribute("products", p);
            m.addAttribute("filters", q);
            return "products/list";
        });
    }

    @GetMapping("/products/{id}")
    public Mono<String> detail(@PathVariable String id, Model m) {
        return service.get(id, null, false).map(p -> {
            m.addAttribute("product", p);
            return "products/detail";
        });
    }

    @GetMapping("/admin/products")
    public Mono<String> admin(Model m) {
        return service.search(Map.of(), null, true).collectList().map(p -> {
            m.addAttribute("products", p);
            return "products/admin";
        });
    }

    // Form fields arrive in the request body, which @RequestParam doesn't read in WebFlux.
    @PostMapping("/admin/products/save")
    public Mono<String> save(ServerWebExchange exchange, Model m) {
        return exchange.getFormData().map(MultiValueMap::toSingleValueMap).flatMap(f -> {
            var r = new ProductRequest(f.get("sellerId"), f.get("name"), f.get("category"), f.get("condition"),
                    new BigDecimal(f.get("price")), Integer.valueOf(f.get("quantity")), f.get("description"),
                    f.get("status"), f.get("imageUrl"));
            String id = f.getOrDefault("id", "");
            return id.isBlank() ? service.create(r, null, true) : service.update(id, r, null, true);
        }).thenReturn("redirect:/admin/products").onErrorResume(e -> {
            m.addAttribute("error", e instanceof ResponseStatusException r ? r.getReason()
                    : "Check that every field is filled in and the price and quantity are numbers.");
            return service.search(Map.of(), null, true).collectList().map(p -> {
                m.addAttribute("products", p);
                return "products/admin";
            });
        });
    }

    @PostMapping("/admin/products/{id}/delete")
    public Mono<String> delete(@PathVariable String id) {
        return service.delete(id, null, true).thenReturn("redirect:/admin/products");
    }

    @PostMapping("/admin/products/{id}/status")
    public Mono<String> status(@PathVariable String id, ServerWebExchange exchange) {
        return exchange.getFormData()
                .flatMap(f -> service.change(id, null, f.getFirst("status"), null, true))
                .thenReturn("redirect:/admin/products");
    }
}