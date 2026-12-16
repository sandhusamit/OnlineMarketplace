package com.samit.marketplacegateway.controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.http.*;
import org.springframework.http.server.reactive.ServerHttpRequest;
import reactor.core.publisher.Mono;
@RestController
public class ProductGatewayController {
 private final WebClient client; public ProductGatewayController(WebClient.Builder builder){client=builder.build();}
 @RequestMapping({"/api/products","/api/products/**"})
 public Mono<ResponseEntity<String>> proxy(ServerHttpRequest request,@RequestBody(required=false) String body){
 var spec=client.method(request.getMethod()).uri("http://marketplace-service"+request.getURI().getRawPath()+(request.getURI().getRawQuery()==null?"":"?"+request.getURI().getRawQuery()));
 if(body!=null)spec.contentType(MediaType.APPLICATION_JSON).bodyValue(body);
 return spec.exchangeToMono(r->r.toEntity(String.class));
 }
}