package com.samit.marketplacegateway.controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.http.*;
import org.springframework.http.server.reactive.ServerHttpRequest;
import reactor.core.publisher.Mono;
@RestController public class CommerceGatewayController {
 private final WebClient client; public CommerceGatewayController(WebClient.Builder builder){client=builder.build();}
 @RequestMapping({"/api/customers","/api/customers/**","/api/orders","/api/orders/**","/api/admin/summary"})
 public Mono<ResponseEntity<String>> proxy(ServerHttpRequest request,@RequestBody(required=false) String body){var spec=client.method(request.getMethod()).uri("http://marketplace-service"+request.getURI().getRawPath()+(request.getURI().getRawQuery()==null?"":"?"+request.getURI().getRawQuery()));String auth=request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);if(auth!=null)spec.header(HttpHeaders.AUTHORIZATION,auth);if(body!=null)spec.contentType(MediaType.APPLICATION_JSON).bodyValue(body);return spec.exchangeToMono(r->r.toEntity(String.class));}
}