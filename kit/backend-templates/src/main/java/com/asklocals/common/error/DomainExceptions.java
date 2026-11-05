package com.asklocals.common.error;

public final class DomainExceptions {
  private DomainExceptions() {}
  public static class NotFound extends RuntimeException { public NotFound(String m) { super(m); } }
  public static class Conflict extends RuntimeException { public Conflict(String m) { super(m); } }
  public static class Forbidden extends RuntimeException { public Forbidden(String m) { super(m); } }
  public static class RateLimited extends RuntimeException {
    private final long retryAfterSeconds;
    public RateLimited(long s) { super("rate limited"); this.retryAfterSeconds = s; }
    public long retryAfterSeconds() { return retryAfterSeconds; }
  }
}
