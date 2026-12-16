package com.samit.marketplacegateway.security;

import org.springframework.stereotype.Component;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.http.HttpHeaders;
import reactor.core.publisher.Mono;

@Component
public class AuthorizationForwardingFilter implements WebFilter {

    public static final String AUTH_CONTEXT = "authorization";

    @Override
    public Mono<Void> filter(
            ServerWebExchange exchange,
            WebFilterChain chain) {

        String authorization = exchange.getRequest()
                .getHeaders()
                .getFirst(HttpHeaders.AUTHORIZATION);

        return chain.filter(exchange)
                .contextWrite(context -> authorization == null
                        ? context
                        : context.put(AUTH_CONTEXT, authorization));
    }
}