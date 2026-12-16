package com.samit.marketplaceservice.controller;
import com.samit.marketplaceservice.service.ProductService;
import com.samit.marketplaceservice.dto.ProductRequest;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;
import java.util.Map;
import java.math.BigDecimal;
@Controller
public class ProductViewController {
 private final ProductService service; public ProductViewController(ProductService service){this.service=service;}
 @GetMapping({"/products","/catalogue"}) public Mono<String> list(@RequestParam Map<String,String> q,Model m){return service.search(q,null,false).collectList().map(p->{m.addAttribute("products",p);return "products/list";});}
 @GetMapping("/products/{id}") public Mono<String> detail(@PathVariable String id,Model m){return service.get(id,null,false).map(p->{m.addAttribute("product",p);return "products/detail";});}
 @GetMapping("/admin/products") public Mono<String> admin(Model m){return service.search(Map.of(),null,true).collectList().map(p->{m.addAttribute("products",p);return "products/admin";});}
 @PostMapping("/admin/products/save") public Mono<String> save(@RequestParam Map<String,String> f,Model m){return Mono.defer(()->{var r=new ProductRequest(f.get("sellerId"),f.get("name"),f.get("category"),f.get("condition"),new BigDecimal(f.get("price")),Integer.valueOf(f.get("quantity")),f.get("description"),f.get("status"),f.get("imageUrl"));String id=f.getOrDefault("id","");return id.isBlank()?service.create(r,null,true):service.update(id,r,null,true);}).thenReturn("redirect:/admin/products").onErrorResume(e->{m.addAttribute("error",e.getMessage());return service.search(Map.of(),null,true).collectList().map(p->{m.addAttribute("products",p);return "products/admin";});});}
 @PostMapping("/admin/products/{id}/delete") public Mono<String> delete(@PathVariable String id){return service.delete(id,null,true).thenReturn("redirect:/admin/products");}
 @PostMapping("/admin/products/{id}/status") public Mono<String> status(@PathVariable String id,@RequestParam String status){return service.change(id,null,status,null,true).thenReturn("redirect:/admin/products");}
}