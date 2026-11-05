package com.asklocals.common.security;

import org.springframework.boot.context.properties.ConfigurationProperties;
import java.time.Duration;
import java.util.List;

@ConfigurationProperties("app.security")
public record SecurityProperties(String jwtSecret, Duration accessTtl, Duration refreshTtl,
                                 List<String> corsOrigins, boolean cookieSecure) {}
