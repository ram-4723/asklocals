package local.ask;

import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.domain.Sort;
import org.springframework.data.annotation.*;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;
import java.util.*;

record Person(String id, String displayName, String username, String initials, String avatarColor,
              int reputation, boolean verifiedLocal, String area, String bio) {}

@Document("users")
class Account {
    @Id String id;
    @Version Long version;
    String email, passwordHash;
    String home, gender;
    Integer age;
    Person profile;
    Person publicProfile(){
        if(home!=null) return profile;
        return new Person(profile.id(),profile.displayName(),profile.username(),profile.initials(),
            profile.avatarColor(),profile.reputation(),profile.verifiedLocal(),Places.require(Places.DEFAULT).city(),profile.bio());
    }
    boolean moderator;
    Set<String> following=new HashSet<>();
    Set<String> friends=new LinkedHashSet<>();
    Set<String> bookmarks = new HashSet<>(), read = new HashSet<>();
}

@RestController
@RequestMapping("/api/auth")
class Accounts {
    private final MongoTemplate db;
    private final Pbkdf2PasswordEncoder encoder = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    private final String dummy = encoder.encode(UUID.randomUUID().toString());

    Accounts(MongoTemplate db) {
        this.db = db;
        db.indexOps(Account.class).ensureIndex(new Index().on("email",Sort.Direction.ASC).unique());
        db.indexOps(Account.class).ensureIndex(new Index().on("profile.username",Sort.Direction.ASC).unique());
    }

    Account current(HttpServletRequest request) {
        var session = request.getSession(false);
        return session == null || session.getAttribute("uid")==null ? null :
            db.findById(session.getAttribute("uid"),Account.class);
    }

    Account require(HttpServletRequest request) {
        var user = current(request);
        if (user == null) throw new ResponseStatusException(UNAUTHORIZED,"Please sign in.");
        return user;
    }

    record Credentials(@NotBlank @Email @Size(max=254) String email,
                       @NotBlank @Size(min=10,max=128) String password, @Size(max=50) String name, String home,
                       @Min(1) @Max(120) Integer age,
                       @Pattern(regexp="woman|man|nonbinary|other") String gender) {}

    record Home(@NotBlank String home) {}

    @PostMapping("/home")
    void updateHome(@Valid @RequestBody Home input, HttpServletRequest request) {
        Account account=require(request);
        var place=Places.require(input.home());
        account.home=place.slug();
        var p=account.profile;
        account.profile=new Person(p.id(),p.displayName(),p.username(),p.initials(),p.avatarColor(),
             p.reputation(),p.verifiedLocal(),place.city(),p.bio());
        db.save(account);
    }

    @PostMapping("/{flow:register|login}")
    Person authenticate(@PathVariable String flow, @RequestBody @Valid Credentials input, HttpServletRequest request) {
        String email = input.email().strip().toLowerCase(Locale.ROOT);
        Account user;
        if (flow.equals("register")) {
            String name = input.name()==null ? "" : input.name().strip();
            if (name.isBlank()) throw new ResponseStatusException(BAD_REQUEST,"Enter a display name.");
            var place = Places.require(input.home()==null ? Places.DEFAULT : input.home());
            user = new Account();
            user.home=place.slug();
            user.age=input.age();
            user.gender=input.gender();
            user.id = UUID.randomUUID().toString();
            user.email = email;
            user.passwordHash = encoder.encode(input.password());
            user.profile = new Person(user.id,name,"local-"+user.id.substring(0,12),
                name.substring(0,name.offsetByCodePoints(0,1)).toUpperCase(Locale.ROOT),"teal",0,false,place.city(),"");
            db.insert(user);
        } else {
            user = db.findOne(query(where("email").is(email)),Account.class);
            if (!encoder.matches(input.password(),user==null ? dummy : user.passwordHash) || user==null)
                throw new ResponseStatusException(UNAUTHORIZED,"Check your email and password.");
        }
        logout(request);
        request.getSession().setAttribute("uid",user.id);
        return user.publicProfile();
    }

    @PostMapping("/logout")
    void logout(HttpServletRequest request) {
        var previous = request.getSession(false);
        if (previous!=null) previous.invalidate();
    }
}
