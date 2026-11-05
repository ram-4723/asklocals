package com.asklocals.auth.infra;

import com.asklocals.auth.domain.RefreshToken;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;
import java.time.Instant;
import java.util.Optional;

public interface RefreshTokenRepository extends MongoRepository<RefreshToken, String> {
  Optional<RefreshToken> findByTokenHash(String tokenHash);

  @Query("{ 'familyId': ?0, 'revokedAt': null }")
  @Update("{ '$set': { 'revokedAt': ?1 } }")
  long revokeFamily(String familyId, Instant at);
}
