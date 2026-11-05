package com.asklocals.auth.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Document("refresh_tokens")
public record RefreshToken(@Id String id, String userId, String familyId, String tokenHash,
                           Instant expiresAt, Instant revokedAt, String replacedBy, Instant createdAt) {
  public RefreshToken revoke(Instant at, String replacedById) {
    return new RefreshToken(id, userId, familyId, tokenHash, expiresAt, at, replacedById, createdAt);
  }
}
