package com.asklocals.auth.application;

import com.asklocals.auth.domain.RefreshToken;
import com.asklocals.auth.infra.RefreshTokenRepository;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/** Opaque refresh tokens: stored hashed, rotated on every use, reuse => revoke whole family. */
@Service
public class RefreshTokenService {
  private final RefreshTokenRepository repo;
  private final SecureRandom random = new SecureRandom();

  public RefreshTokenService(RefreshTokenRepository repo) { this.repo = repo; }

  public record Issued(String rawToken, RefreshToken entity) {}

  public Issued issue(String userId, String familyId, Duration ttl) {
    byte[] bytes = new byte[32];
    random.nextBytes(bytes);
    String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    var now = Instant.now();
    var token = new RefreshToken(null, userId, familyId != null ? familyId : UUID.randomUUID().toString(),
      hash(raw), now.plus(ttl), null, null, now);
    return new Issued(raw, repo.save(token));
  }

  public Issued rotate(String raw, Duration ttl) {
    var current = repo.findByTokenHash(hash(raw)).orElseThrow(InvalidRefreshToken::new);
    var now = Instant.now();
    if (current.revokedAt() != null) {            // reuse detected
      repo.revokeFamily(current.familyId(), now);
      throw new InvalidRefreshToken();
    }
    if (current.expiresAt().isBefore(now)) throw new InvalidRefreshToken();
    var next = issue(current.userId(), current.familyId(), ttl);
    repo.save(current.revoke(now, next.entity().id()));
    return next;
  }

  public void revokeFamilyOf(String raw) {
    repo.findByTokenHash(hash(raw)).ifPresent(t -> repo.revokeFamily(t.familyId(), Instant.now()));
  }

  static String hash(String raw) {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  public static class InvalidRefreshToken extends RuntimeException {}
}
