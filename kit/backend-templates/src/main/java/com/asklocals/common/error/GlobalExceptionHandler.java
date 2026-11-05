package com.asklocals.common.error;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
  private static final String BASE = "https://asklocals.app/problems/";

  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex, HttpHeaders h, HttpStatusCode s, WebRequest r) {
    var pd = problem(HttpStatus.BAD_REQUEST, "validation", "Validation failed", "Request validation failed");
    List<Map<String, String>> errors = ex.getBindingResult().getFieldErrors().stream()
      .map(f -> Map.of("field", f.getField(), "message", String.valueOf(f.getDefaultMessage()))).toList();
    pd.setProperty("errors", errors);
    return ResponseEntity.badRequest().contentType(MediaType.APPLICATION_PROBLEM_JSON).body(pd);
  }

  @ExceptionHandler(DomainExceptions.NotFound.class)
  ProblemDetail notFound(DomainExceptions.NotFound ex) { return problem(HttpStatus.NOT_FOUND, "not-found", "Not found", ex.getMessage()); }

  @ExceptionHandler(DomainExceptions.Conflict.class)
  ProblemDetail conflict(DomainExceptions.Conflict ex) { return problem(HttpStatus.CONFLICT, "conflict", "Conflict", ex.getMessage()); }

  @ExceptionHandler(DomainExceptions.Forbidden.class)
  ProblemDetail forbidden(DomainExceptions.Forbidden ex) { return problem(HttpStatus.FORBIDDEN, "forbidden", "Forbidden", ex.getMessage()); }

  @ExceptionHandler(DomainExceptions.RateLimited.class)
  ResponseEntity<ProblemDetail> rateLimited(DomainExceptions.RateLimited ex) {
    return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).header(HttpHeaders.RETRY_AFTER, String.valueOf(ex.retryAfterSeconds()))
      .body(problem(HttpStatus.TOO_MANY_REQUESTS, "rate-limited", "Too many requests", "Please try again later"));
  }

  @ExceptionHandler(Exception.class)
  ProblemDetail unexpected(Exception ex) {
    log.error("Unhandled error", ex);   // never echo internals to clients
    return problem(HttpStatus.INTERNAL_SERVER_ERROR, "internal", "Internal error", "Something went wrong");
  }

  private static ProblemDetail problem(HttpStatus s, String type, String title, String detail) {
    var pd = ProblemDetail.forStatusAndDetail(s, detail);
    pd.setType(URI.create(BASE + type));
    pd.setTitle(title);
    return pd;
  }
}
