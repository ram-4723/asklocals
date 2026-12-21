package local.ask;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;

@SpringBootApplication
public class Application {
    public static void main(String[] args) { SpringApplication.run(Application.class, args); }
}

@Component
class RequestGuard extends OncePerRequestFilter {
    private final ConcurrentHashMap<String,Integer> attempts = new ConcurrentHashMap<>();
    private long minute;

    private synchronized boolean allowed(String address, boolean auth) {
        long now = System.currentTimeMillis()/60000;
        if (now != minute) { attempts.clear(); minute = now; }
        return attempts.merge(address + auth, 1, Integer::sum) <= (auth ? 15 : 100);
    }

    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        if (!req.getMethod().equals("GET")) {
            // Cross-origin scripts cannot send this header without a successful preflight.
            if (!"1".equals(req.getHeader("X-AskLocals"))) { res.sendError(403); return; }
            if (!allowed(req.getRemoteAddr(),req.getRequestURI().contains("/auth/"))) {
                res.sendError(429); return;
            }
        }
        String path=req.getRequestURI();
        if (path.startsWith("/api/media/") || path.startsWith("/api/profile/") ||
                (path.startsWith("/api/questions/") && path.endsWith("/view"))) {
            var session=req.getSession(false);
            if(session==null || (session.getAttribute("uid")==null && session.getAttribute("guestName")==null)){
                res.sendError(401);
                return;
            }
        }
        chain.doFilter(req,res);
    }
}

@RestControllerAdvice
class GlobalExceptionHandler {
    @ExceptionHandler({DuplicateKeyException.class, OptimisticLockingFailureException.class})
    ProblemDetail conflict() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,"Account already exists or the conversation changed. Refresh and retry.");
    }
    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail failed(ResponseStatusException ex) {
        return ProblemDetail.forStatusAndDetail(ex.getStatusCode(),ex.getReason());
    }
}
