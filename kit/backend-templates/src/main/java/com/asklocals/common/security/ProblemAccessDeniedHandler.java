package com.asklocals.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import java.io.IOException;

@Component
public class ProblemAccessDeniedHandler implements AccessDeniedHandler {
  private final ObjectMapper om;
  public ProblemAccessDeniedHandler(ObjectMapper om) { this.om = om; }

  @Override
  public void handle(HttpServletRequest req, HttpServletResponse res, AccessDeniedException ex) throws IOException {
    var pd = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, "You do not have permission for this action");
    pd.setTitle("Forbidden");
    res.setStatus(HttpStatus.FORBIDDEN.value());
    res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    om.writeValue(res.getOutputStream(), pd);
  }
}
