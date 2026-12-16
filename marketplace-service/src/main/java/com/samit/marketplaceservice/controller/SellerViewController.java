package com.samit.marketplaceservice.controller;

import com.samit.marketplaceservice.dto.CreateSellerRequest;
import com.samit.marketplaceservice.dto.UpdateSellerRequest;
import com.samit.marketplaceservice.model.SellerStatus;
import com.samit.marketplaceservice.service.SellerService;

import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import reactor.core.publisher.Mono;

@Controller
@RequestMapping("/sellers")
public class SellerViewController {

    private final SellerService service;

    public SellerViewController(SellerService service) {
        this.service = service;
    }

    @GetMapping
    public Mono<String> list(
            @RequestParam(defaultValue = "false") boolean all,
            Model model) {

        return service.findAll(all)
                .collectList()
                .map(sellers -> {
                    model.addAttribute("sellers", sellers);
                    model.addAttribute("showAll", all);
                    return "sellers/list";
                });
    }

    @GetMapping("/{id}")
    public Mono<String> detail(
            @PathVariable String id,
            Model model) {

        return service.findById(id)
                .map(seller -> {
                    model.addAttribute("seller", seller);
                    return "sellers/detail";
                });
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("form",
                new CreateSellerRequest(
                        "", "", "", "", "", "", ""
                ));

        return "sellers/create";
    }

    @PostMapping("/create")
    public Mono<String> create(
            @Valid @ModelAttribute("form") CreateSellerRequest form,
            BindingResult errors,
            Model model) {

        if (errors.hasErrors()) {
            return Mono.just("sellers/create");
        }

        return service.create(form)
                .map(seller -> "redirect:/sellers/" + seller.id())
                .onErrorResume(error -> {
                    model.addAttribute("businessError",
                            "Unable to create seller.");
                    return Mono.just("sellers/create");
                });
    }

    @GetMapping("/{id}/edit")
    public Mono<String> editForm(
            @PathVariable String id,
            Model model) {

        return service.findById(id)
                .map(seller -> {
                    model.addAttribute("sellerId", id);
                    model.addAttribute("form",
                            new UpdateSellerRequest(
                                    seller.storeName(),
                                    seller.contactName(),
                                    seller.phone(),
                                    seller.description(),
                                    seller.location()
                            ));
                    return "sellers/edit";
                });
    }

    @PostMapping("/{id}/edit")
    public Mono<String> update(
            @PathVariable String id,
            @Valid @ModelAttribute("form") UpdateSellerRequest form,
            BindingResult errors,
            Model model) {

        model.addAttribute("sellerId", id);

        if (errors.hasErrors()) {
            return Mono.just("sellers/edit");
        }

        return service.update(id, form)
                .map(seller -> "redirect:/sellers/" + seller.id())
                .onErrorResume(error -> {
                    model.addAttribute("businessError",
                            "Unable to update seller.");
                    return Mono.just("sellers/edit");
                });
    }

    @PostMapping("/{id}/deactivate")
    public Mono<String> deactivate(
            @PathVariable String id) {

        return service.updateStatus(id, SellerStatus.INACTIVE)
                .thenReturn("redirect:/sellers?all=true");
    }

    @PostMapping("/{id}/delete")
    public Mono<String> delete(
            @PathVariable String id) {

        return service.delete(id)
                .thenReturn("redirect:/sellers");
    }
}
