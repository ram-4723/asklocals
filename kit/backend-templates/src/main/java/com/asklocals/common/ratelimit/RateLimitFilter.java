package com.asklocals.common.ratelimit;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Single-instance example for POST /auth/login (5/min per IP).
 * Production: use a bounded cache (Caffeine) or bucket4j-redis ProxyManager when running >1 instance,
 * and resolve client IP from trusted proxy headers only.
 */
@Component
@Order(1)
public class RateLimitFilter extends OncePerRequestFilter {
  private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

  private static Bucket loginBucket() {
    return Bucket.builder().addLimit(Bandwidth.builder().capacity(5).refillGreedy(5, Duration.ofMinutes(1)).build()).build();
  }

  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
    if ("POST".equals(req.getMethod()) && "/api/v1/auth/login".equals(req.getRequestURI())) {
      var probe = buckets.computeIfAbsent("login:" + req.getRemoteAddr(), k -> loginBucket()).tryConsumeAndReturnRemaining(1);
      if (!probe.isConsumed()) {
        res.setStatus(429);
        res.setHeader("Retry-After", String.valueOf(Math.max(1, probe.getNanosToWaitForRefill() / 1_000_000_000)));
        res.setContentType("application/problem+json");
        res.getWriter().write("{\"type\":\"https://asklocals.app/problems/rate-limited\",\"title\":\"Too many requests\",\"status\":429}");
        return;
      }
    }
    chain.doFilter(req, res);
  }
}
