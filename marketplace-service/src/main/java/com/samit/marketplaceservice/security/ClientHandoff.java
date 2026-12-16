package com.samit.marketplaceservice.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Sends users who started sign-in from the React client back to it with a JWT.
 *
 * The React app links to /login?client=react or /register?client=react. After the
 * server-rendered form succeeds, the user is redirected to the configured client URL
 * (never a URL taken from the request, to avoid an open redirect) with the token in
 * the URL fragment, which browsers do not send to any server.
 */
@Component
public class ClientHandoff {

    public static final String CLIENT_PARAM = "client";
    public static final String REACT = "react";

    private final String clientUrl;

    public ClientHandoff(@Value("${app.client-url:http://localhost:5173}") String clientUrl) {
        this.clientUrl = clientUrl.endsWith("/")
                ? clientUrl.substring(0, clientUrl.length() - 1)
                : clientUrl;
    }

    public boolean isReact(String client) {
        return REACT.equals(client);
    }

    /** Returns "react" for the React client and null for anything else. */
    public String normalize(String client) {
        return isReact(client) ? REACT : null;
    }

    public String clientUrl() {
        return clientUrl;
    }

    public String callbackUrl(String token) {
        return clientUrl + "/auth/callback#token=" + token;
    }
}
