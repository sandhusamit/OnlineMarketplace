package com.samit.marketplacegateway.config;

import com.samit.marketplacegateway.security.AuthorizationForwardingFilter;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.web.reactive.function.client.*;
import org.springframework.http.HttpHeaders;

import reactor.core.publisher.Mono;

@Configuration
public class WebClientConfig {

    @Bean
    @LoadBalanced
    public WebClient.Builder webClientBuilder() {

        return WebClient.builder()
                .filter((request, next) ->
                        Mono.deferContextual(context -> {

                            if (!context.hasKey(
                                    AuthorizationForwardingFilter.AUTH_CONTEXT)) {
                                return next.exchange(request);
                            }

                            ClientRequest authenticated =
                                    ClientRequest.from(request)
                                            .headers(headers -> headers.set(
                                                    HttpHeaders.AUTHORIZATION,
                                                    context.get(
                                                            AuthorizationForwardingFilter.AUTH_CONTEXT)))
                                            .build();

                            return next.exchange(authenticated);
                        }));
    }
}