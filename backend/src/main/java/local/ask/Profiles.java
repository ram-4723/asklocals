package local.ask;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.net.URI;
import java.time.Instant;
import java.util.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static org.springframework.data.mongodb.core.query.Criteria.where;

class ProfileDetails {
    static final Map<String,Boolean> DEFAULT_VISIBILITY = Map.ofEntries(
        Map.entry("coverImage",true), Map.entry("headline",true), Map.entry("bio",true), Map.entry("favouriteFoods",false),
        Map.entry("favouriteFoodPlaces",false), Map.entry("hobbies",false), Map.entry("interests",false),
        Map.entry("favouriteLocalPlaces",false), Map.entry("languages",false), Map.entry("localKnowledge",false),
        Map.entry("occupationOrStudy",false), Map.entry("websiteAndSocialLinks",false),
        Map.entry("statistics",true), Map.entry("residentialLocality",false),
        Map.entry("questions",true), Map.entry("answers",false));

    String headline="", bio="";
    List<String> favouriteFoods=new ArrayList<>(), hobbies=new ArrayList<>(), interests=new ArrayList<>(),
        favouriteLocalPlaces=new ArrayList<>(), languages=new ArrayList<>(), localKnowledge=new ArrayList<>();
    List<ProfilePlace> favouriteFoodPlaces=new ArrayList<>();
    String occupationOrStudy="", websiteUrl="";
    Map<String,String> socialLinks=new LinkedHashMap<>();
    Map<String,Boolean> visibility=new LinkedHashMap<>(DEFAULT_VISIBILITY);
    String updatedAt;

    boolean isVisible(String key,boolean fallback) {
        return visibility==null ? fallback : visibility.getOrDefault(key,fallback);
    }
}

record ProfilePlace(@NotBlank @Size(max=80) String name,@Size(max=80) String area) {}
record ProfileUpdate(
    @NotBlank @Size(max=50) String displayName,
    @NotBlank @Pattern(regexp="[A-Za-z0-9][A-Za-z0-9._-]{2,29}") String username,
    @NotBlank @Size(max=80) String homeLocationId,
    @Size(max=100) String headline,
    @Size(max=300) String bio,
    @NotNull @Size(max=12) List<@NotBlank @Size(max=40) String> favouriteFoods,
    @NotNull @Size(max=12) List<@NotNull @Valid ProfilePlace> favouriteFoodPlaces,
    @NotNull @Size(max=20) List<@NotBlank @Size(max=40) String> hobbies,
    @NotNull @Size(max=20) List<@NotBlank @Size(max=40) String> interests,
    @NotNull @Size(max=20) List<@NotBlank @Size(max=80) String> favouriteLocalPlaces,
    @NotNull @Size(max=20) List<@NotBlank @Size(max=40) String> languages,
    @NotNull @Size(max=20) List<@NotBlank @Size(max=60) String> localKnowledge,
    @Size(max=80) String occupationOrStudy,
    @Size(max=300) String websiteUrl,
    @NotNull @Size(max=3) Map<@NotBlank @Size(max=20) String,@NotBlank @Size(max=300) String> socialLinks,
    @NotNull Map<@NotBlank @Size(max=40) String,@NotNull Boolean> visibility,
    @NotNull Boolean profilePublic) {}

record ProfileStats(long questionsAsked,long answersGiven,long helpfulVotesReceived,long acceptedAnswers) {}
record ProfileView(
    String id,String username,String displayName,String initials,String avatarColor,String avatarUrl,String coverUrl,
    String headline,String bio,String homeLocationId,String primaryCommunity,String city,String createdAt,
    String occupationOrStudy,List<String> favouriteFoods,List<ProfilePlace> favouriteFoodPlaces,
    List<String> hobbies,List<String> interests,List<String> favouriteLocalPlaces,List<String> languages,
    List<String> localKnowledge,String websiteUrl,Map<String,String> socialLinks,
    boolean owner,boolean profilePublic,Map<String,Boolean> visibility,ProfileStats statistics) {}

@RestController
@RequestMapping("/api/profile")
class Profiles {
    private final MongoTemplate db;
    private final Accounts accounts;
    private final HttpServletRequest request;

    Profiles(MongoTemplate db,Accounts accounts,HttpServletRequest request) {
        this.db=db;this.accounts=accounts;this.request=request;
    }

    private Account user(){return accounts.require(request);}

    @GetMapping("/me")
    ProfileView mine(){ return view(user(),true); }

    @GetMapping("/{username}")
    ProfileView publicProfile(@PathVariable String username){
        Account account=db.findOne(Query.query(where("profile.username").is(username)),Account.class);
        if(account==null) throw new ResponseStatusException(NOT_FOUND,"Profile unavailable.");
        Account viewer=accounts.current(request);
        boolean owner=viewer!=null&&viewer.id.equals(account.id);
        if(!owner&&!account.isProfilePublic()) throw new ResponseStatusException(NOT_FOUND,"Profile unavailable.");
        return view(account,owner);
    }

    @PutMapping("/me")
    ProfileView update(@Valid @RequestBody ProfileUpdate input){
        Account account=user();
        String username=input.username().strip().toLowerCase(Locale.ROOT);
        var duplicate=Query.query(where("profile.username").is(username).and("_id").ne(account.id));
        if(db.exists(duplicate,Account.class)) throw new ResponseStatusException(CONFLICT,"That username is already taken.");
        validateUrl(input.websiteUrl());
        for(var link:input.socialLinks().entrySet()) {
            if(!Set.of("instagram","linkedin","github").contains(link.getKey()))
                throw new ResponseStatusException(BAD_REQUEST,"Choose a supported social link.");
            validateUrl(link.getValue());
        }
        if(!ProfileDetails.DEFAULT_VISIBILITY.keySet().containsAll(input.visibility().keySet()))
            throw new ResponseStatusException(BAD_REQUEST,"Unknown profile visibility setting.");
        accounts.applyHome(account,input.homeLocationId());
        String name=input.displayName().strip();
        Person old=account.profile;
        account.profile=new Person(account.id,name,username,initials(name),old.avatarColor(),old.reputation(),
            old.verifiedLocal(),Places.require(account.home).city(),clean(input.bio()),
            account.avatarMediaId==null?null:"/api/profile/media/"+account.avatarMediaId);
        ProfileDetails details=new ProfileDetails();
        details.headline=clean(input.headline());
        details.bio=clean(input.bio());
        details.favouriteFoods=cleanList(input.favouriteFoods());
        details.favouriteFoodPlaces=input.favouriteFoodPlaces().stream().map(item->new ProfilePlace(item.name().strip(),clean(item.area()))).toList();
        details.hobbies=cleanList(input.hobbies());
        details.interests=cleanList(input.interests());
        details.favouriteLocalPlaces=cleanList(input.favouriteLocalPlaces());
        details.languages=cleanList(input.languages());
        details.localKnowledge=cleanList(input.localKnowledge());
        details.occupationOrStudy=clean(input.occupationOrStudy());
        details.websiteUrl=clean(input.websiteUrl());
        details.socialLinks=new LinkedHashMap<>();
        input.socialLinks().forEach((key,value)->details.socialLinks.put(key,clean(value)));
        details.visibility=new LinkedHashMap<>(ProfileDetails.DEFAULT_VISIBILITY);
        details.visibility.putAll(input.visibility());
        details.updatedAt=Instant.now().toString();
        account.profileDetails=details;
        account.profilePublic=input.profilePublic();
        db.save(account);
        return view(account,true);
    }

    private static String initials(String name){
        return name.substring(0,name.offsetByCodePoints(0,1)).toUpperCase(Locale.ROOT);
    }

    private static String clean(String value){return value==null?"":value.strip();}
    private static List<String> cleanList(List<String> values){
        LinkedHashMap<String,String> result=new LinkedHashMap<>();
        for(String value:values){String item=value.strip();if(!item.isBlank())result.putIfAbsent(item.toLowerCase(Locale.ROOT),item);}
        return new ArrayList<>(result.values());
    }

    private static void validateUrl(String value){
        if(value==null||value.isBlank()) return;
        try {
            URI uri=URI.create(value.strip());
            if(!Set.of("http","https").contains(uri.getScheme()==null?"":uri.getScheme().toLowerCase(Locale.ROOT))
                || uri.getHost()==null || uri.getUserInfo()!=null)
                throw new IllegalArgumentException();
        } catch(IllegalArgumentException error){
            throw new ResponseStatusException(BAD_REQUEST,"Enter a valid website URL starting with https://.");
        }
    }

    private ProfileView view(Account account,boolean owner){
        ProfileDetails d=account.profileDetails==null?new ProfileDetails():account.profileDetails;
        boolean publicProfile=account.isProfilePublic();
        Map<String,Boolean> visibility=visibleSettings(d);
        String home=account.home==null?Places.DEFAULT:account.home;
        Place place=Places.require(home);
        boolean showLocality=allowed(account,d,"residentialLocality",owner);
        String avatar=account.avatarMediaId!=null&&(owner||publicProfile)?"/api/profile/media/"+account.avatarMediaId:null;
        boolean showCover=owner||(publicProfile&&d.isVisible("coverImage",true));
        ProfileStats stats=(owner||publicProfile&&d.isVisible("statistics",true))?statistics(account.id):null;
        String bio=account.profileDetails==null?account.profile.bio():d.bio;
        return new ProfileView(account.id,account.profile.username(),account.profile.displayName(),account.profile.initials(),
            account.profile.avatarColor(),avatar,showCover&&account.coverMediaId!=null?"/api/profile/media/"+account.coverMediaId:null,
            visible(account,d,"headline",d.headline,owner), visible(account,d,"bio",bio,owner),showLocality?home:"",
            showLocality?place.name():"",
            place.city(),account.createdAt,
            visible(account,d,"occupationOrStudy",d.occupationOrStudy,owner),
            list(account,d,"favouriteFoods",d.favouriteFoods,owner),
            places(account,d,"favouriteFoodPlaces",d.favouriteFoodPlaces,owner),
            list(account,d,"hobbies",d.hobbies,owner),list(account,d,"interests",d.interests,owner),
            list(account,d,"favouriteLocalPlaces",d.favouriteLocalPlaces,owner),list(account,d,"languages",d.languages,owner),
            list(account,d,"localKnowledge",d.localKnowledge,owner),visible(account,d,"websiteAndSocialLinks",d.websiteUrl,owner),
            visible(account,d,"websiteAndSocialLinks",d.socialLinks,owner),owner,publicProfile,visibility,stats);
    }

    private static boolean allowed(Account a,ProfileDetails d,String key,boolean owner){
        return owner||a.isProfilePublic()&&d.isVisible(key,ProfileDetails.DEFAULT_VISIBILITY.getOrDefault(key,false));
    }
    private static String visible(Account a,ProfileDetails d,String key,String value,boolean owner){return allowed(a,d,key,owner)?value:"";}
    private static Map<String,String> visible(Account a,ProfileDetails d,String key,Map<String,String> value,boolean owner){
        return allowed(a,d,key,owner)&&value!=null?Map.copyOf(value):Map.of();
    }
    private static <T> List<T> list(Account a,ProfileDetails d,String key,List<T> value,boolean owner){
        return allowed(a,d,key,owner)?value==null?List.of():List.copyOf(value):List.of();
    }
    private static List<ProfilePlace> places(Account a,ProfileDetails d,String key,List<ProfilePlace> value,boolean owner){
        return allowed(a,d,key,owner)?value==null?List.of():List.copyOf(value):List.of();
    }
    private static Map<String,Boolean> visibleSettings(ProfileDetails d){
        LinkedHashMap<String,Boolean> result=new LinkedHashMap<>(ProfileDetails.DEFAULT_VISIBILITY);
        if(d.visibility!=null)result.putAll(d.visibility);
        return result;
    }

    private ProfileStats statistics(String id){
        long questionsAsked=0,answersGiven=0,helpful=0,accepted=0;
        for(Question question:db.findAll(Question.class)){
            if(!"OPEN".equals(question.status)) continue;
            if(question.author!=null&&id.equals(question.author.id())) questionsAsked++;
            if(question.author!=null&&id.equals(question.author.id())) helpful+=question.votes.values().stream().filter(v->v>0).count();
            for(Answer answer:question.answers){
                if(answer.author!=null&&id.equals(answer.author.id())){
                    answersGiven++;
                    if(answer.accepted)accepted++;
                    helpful+=answer.votes.values().stream().filter(v->v>0).count();
                }
            }
        }
        return new ProfileStats(questionsAsked,answersGiven,helpful,accepted);
    }
}
