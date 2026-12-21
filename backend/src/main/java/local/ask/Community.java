package local.ask;

import java.util.*;
import org.springframework.web.multipart.MultipartFile;
import java.time.Instant;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.annotation.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Document("questions")
class Question {
    @Id public String id = UUID.randomUUID().toString();
    @Version @JsonIgnore public Long version;
    public String title,body,slug,placeSlug,placeName,acceptedAnswerId;
    public String status="OPEN", createdAt=Instant.now().toString();
    public List<String> tags;
    public PostLocation location;
    public Person author;
    public List<Attachment> media = new ArrayList<>();
    public int viewCount;
    public List<Answer> answers = new ArrayList<>();
    @JsonIgnore public Map<String,Integer> votes = new HashMap<>();
    public int getScore(){return (int)votes.values().stream().filter(value->value>0).count();}
    public int getAnswerCount(){return answers.size();}
    Answer answer(String aid) {
        return answers.stream().filter(a->a.id.equals(aid)).findFirst()
            .orElseThrow(()->new ResponseStatusException(NOT_FOUND,"Answer missing."));
    }
}

class Answer {
    public String id=UUID.randomUUID().toString(), body, createdAt=Instant.now().toString();
    public Person author;
    public List<Attachment> media = new ArrayList<>();
    public boolean accepted;
    public List<Comment> comments=new ArrayList<>();
    @JsonIgnore public Map<String,Integer> votes=new HashMap<>();
    public int getScore(){return (int)votes.values().stream().filter(value->value>0).count();}
}

record Comment(String id,String body,Person author,String createdAt) {}
record PostLocation(@NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
                    @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
                    @Size(max=120) String label) {}
@Document("reports")
record Report(@Id String id,String targetId,String targetTitle,String reason,String reportedBy,String createdAt,String status) {}

@RestController
@RequestMapping("/api")
class Community {
    private final MongoTemplate db;
    private final Accounts accounts;
    private final Media media;
    private final HttpServletRequest request;


    Community(MongoTemplate db, Accounts accounts, HttpServletRequest request, Media media) {
        this.media=media;
        this.db=db;
        this.accounts=accounts;
        this.request=request;
    }

    private Account user(){return accounts.require(request);}

    private Question find(String id) {
        Question q=db.findById(id,Question.class);
        if(q==null || !"OPEN".equals(q.status)) throw new ResponseStatusException(NOT_FOUND,"Question unavailable.");
        return q;
    }

    record State(String home,Collection<Place> places,Person user,boolean moderator,List<Person> people,List<Question> questions,
                 Set<String> bookmarks,Map<String,Integer> votes,List<Report> reports,Set<String> readNotifications,
                 Set<String> following,Map<String,Long> residents,List<Person> friends,
                 List<FriendRequestView> friendRequests,Set<String> sentFriendRequests,List<GroupSummary> groups,String guestName){}

    @GetMapping("/state")
    State state() {
        var u=accounts.current(request);
        var session=request.getSession(false);
        String guestName=session==null?null:(String)session.getAttribute("guestName");
        if(u==null && guestName==null)
            return new State(Places.DEFAULT,Places.all(),null,false,List.of(),List.of(),Set.of(),Map.of(),
                List.of(),Set.of(),Set.of(),Map.of(),List.of(),List.of(),Set.of(),List.of(),null);
        String home=guestName!=null?(String)session.getAttribute("guestHome"):u.home;
        var questions=db.find(query(where("status").is("OPEN")).with(org.springframework.data.domain.Sort.by("createdAt").descending()),Question.class);
        var members=db.findAll(Account.class);
        Map<String,Account> memberById=new HashMap<>();
        members.forEach(member->memberById.put(member.id,member));
        var people=members.stream().map(Account::publicProfile).toList();
        // Embedded authors predate profile privacy and username changes. Rebuild their public
        // identity at read time so an old post cannot keep exposing a field the user hid.
        for(var question:questions){
            Account author=question.author==null?null:memberById.get(question.author.id());
            if(author!=null) question.author=author.publicProfile();
            for(var answer:question.answers){
                Account answerAuthor=answer.author==null?null:memberById.get(answer.author.id());
                if(answerAuthor!=null) answer.author=answerAuthor.publicProfile();
                answer.comments=answer.comments.stream().map(comment->{
                    Account commentAuthor=comment.author()==null?null:memberById.get(comment.author().id());
                    return commentAuthor==null?comment:new Comment(comment.id(),comment.body(),commentAuthor.publicProfile(),comment.createdAt());
                }).toList();
            }
        }
        Map<String,Long> residents=new HashMap<>();
        for(var member:members) residents.merge(member.home==null?Places.DEFAULT:member.home,1L,Long::sum);
        Map<String,Integer> votes=new HashMap<>();
        if(u!=null) for(var q:questions){
            if(q.votes.containsKey(u.id)) votes.put(u.id+":QUESTION:"+q.id,q.votes.get(u.id));
            for(var a:q.answers) if(a.votes.containsKey(u.id)) votes.put(u.id+":ANSWER:"+a.id,a.votes.get(u.id));
        }
        boolean mod=u!=null && u.moderator;
        List<Person> friends=u==null?List.of():u.friends.stream().map(id->db.findById(id,Account.class))
            .filter(Objects::nonNull).map(Account::publicProfile).toList();
        List<FriendRequestView> friendRequests=List.of();
        Set<String> sentFriendRequests=Set.of();
        List<GroupSummary> groups=List.of();
        if(u!=null){
            friendRequests=db.find(query(where("recipientId").is(u.id).and("status").is("PENDING")),FriendRequest.class)
                .stream().map(item->{
                    Account sender=db.findById(item.senderId,Account.class);
                    return sender==null?null:new FriendRequestView(item.id,sender.publicProfile(),item.createdAt);
                }).filter(Objects::nonNull).toList();
            sentFriendRequests=db.find(query(where("senderId").is(u.id).and("status").is("PENDING")),FriendRequest.class)
                .stream().map(item->item.recipientId).collect(java.util.stream.Collectors.toSet());
            groups=Social.groups(db,u);
        }
        return new State(home==null?Places.DEFAULT:home,Places.all(),u==null?null:u.publicProfile(),mod,people,questions,u==null?Set.of():u.bookmarks,
            votes,mod?db.findAll(Report.class):List.of(),u==null?Set.of():u.read,u==null?Set.of():u.following,residents,friends,friendRequests,sentFriendRequests,groups,guestName);
    }

    @PostMapping("/follow/{kind:place|person}/{id}")
    void follow(@PathVariable String kind,@PathVariable String id) {
        Account member=user();
        if(kind.equals("place")) Places.require(id);
        else if(member.id.equals(id) || !db.exists(query(where("_id").is(id)),Account.class))
            throw new ResponseStatusException(BAD_REQUEST,"Choose another member.");
        String key=kind+":"+id;
        if(!member.following.add(key)) member.following.remove(key);
        db.save(member);
    }

    @PostMapping("/questions/{id}/view")
    void view(@PathVariable String id) {
        var result=db.updateFirst(query(where("_id").is(id).and("status").is("OPEN")),
            new org.springframework.data.mongodb.core.query.Update().inc("viewCount",1),Question.class);
        if(result.getMatchedCount()==0) throw new ResponseStatusException(NOT_FOUND,"Question unavailable.");
    }

    record NewQuestion(@NotBlank @Size(min=15,max=200) String title,@Size(max=10000) String body,
                       @NotNull @Size(max=5) List<@NotBlank @Size(max=40) String> tags,@NotBlank String placeSlug,
                       @Valid PostLocation location){}
    record EditQuestion(@NotBlank @Size(min=15,max=200) String title,@Size(max=10000) String body,
                        @NotNull @Size(max=5) List<@NotBlank @Size(max=40) String> tags,@NotBlank String placeSlug,
                        @Valid PostLocation location,@NotNull @Size(max=4) List<@NotBlank @Size(max=80) String> keepMediaIds){}
    @PostMapping(value="/questions",consumes="application/json")
    Question ask(@Valid @RequestBody NewQuestion input) {
        return askWithMedia(input,List.of());
    }

    @PostMapping(value="/questions",consumes="multipart/form-data")
    Question askWithMedia(@Valid @RequestPart("post") NewQuestion input,@RequestPart("files") List<MultipartFile> files) {
        var q=new Question();
        q.author=user().publicProfile();
        q.title=input.title().strip();
        q.body=Objects.toString(input.body(),"").strip();
        q.tags=input.tags();
        q.placeSlug=input.placeSlug();
        q.placeName=Places.require(q.placeSlug).name();
        q.location=cleanLocation(input.location());
        if(q.placeName==null || q.title.length()<15)
            throw new ResponseStatusException(BAD_REQUEST,"Check the place and question title.");
        q.slug=q.title.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+","-");
        return media.attach(files, items->{q.media=items; return db.insert(q);});
    }

    @PutMapping(value="/questions/{id}",consumes="application/json")
    Question edit(@PathVariable String id,@Valid @RequestBody EditQuestion input){
        return editWithMedia(id,input,List.of());
    }

    @PutMapping(value="/questions/{id}",consumes="multipart/form-data")
    Question editWithMedia(@PathVariable String id,@Valid @RequestPart("post") EditQuestion input,
                           @RequestPart(value="files",required=false) List<MultipartFile> files){
        Account owner=user();
        Question question=find(id);
        if(question.author==null||!question.author.id().equals(owner.id))
            throw new ResponseStatusException(FORBIDDEN,"Only the author can edit this question.");
        List<MultipartFile> additions=files==null?List.of():files;
        var keepIds=new LinkedHashSet<>(input.keepMediaIds());
        if(keepIds.size()!=input.keepMediaIds().size()||keepIds.size()+additions.size()>4)
            throw new ResponseStatusException(BAD_REQUEST,"Keep up to four attachments in total.");
        if(!question.media.stream().map(Attachment::id).collect(java.util.stream.Collectors.toSet()).containsAll(keepIds))
            throw new ResponseStatusException(BAD_REQUEST,"An attachment no longer belongs to this question.");
        List<Attachment> old=List.copyOf(question.media);
        List<Attachment> retained=old.stream().filter(item->keepIds.contains(item.id())).toList();
        Place place=Places.require(input.placeSlug());
        PostLocation location=cleanLocation(input.location());
        question.title=input.title().strip();
        question.body=Objects.toString(input.body(),"").strip();
        question.tags=input.tags().stream().map(String::strip).map(tag->tag.toLowerCase(Locale.ROOT).replaceFirst("^#", ""))
            .filter(tag->!tag.isBlank()).distinct().limit(5).toList();
        question.placeSlug=place.slug();
        question.placeName=place.name();
        question.location=location;
        question.slug=question.title.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+","-");
        return media.attach(additions,items->{
            question.media=new ArrayList<>(retained);
            question.media.addAll(items);
            db.save(question);
            media.removeUnreferenced(old.stream().filter(item->!keepIds.contains(item.id())).map(Attachment::id).toList());
            return question;
        });
    }

    private static PostLocation cleanLocation(PostLocation location){
        if(location==null)return null;
        if(location.latitude()==null||location.longitude()==null)
            throw new ResponseStatusException(BAD_REQUEST,"Choose a complete map pin or remove it.");
        String label=location.label()==null?"":location.label().strip();
        return new PostLocation(location.latitude(),location.longitude(),label);
    }

    @DeleteMapping("/questions/{id}")
    void deleteQuestion(@PathVariable String id){
        Account owner=user();
        Question question=find(id);
        if(question.author==null||!question.author.id().equals(owner.id))
            throw new ResponseStatusException(FORBIDDEN,"Only the author can delete this question.");
        List<String> mediaIds=new ArrayList<>();
        question.media.forEach(item->mediaIds.add(item.id()));
        question.answers.forEach(answer->answer.media.forEach(item->mediaIds.add(item.id())));
        question.media=new ArrayList<>();
        question.answers.forEach(answer->answer.media=new ArrayList<>());
        question.status="HIDDEN";
        db.save(question);
        media.removeUnreferenced(mediaIds);
    }

    record Text(@NotBlank @Size(min=3,max=8000) String body){}
    record AnswerText(@NotBlank @Size(min=3,max=10000) String body){}
    @PostMapping(value="/questions/{id}/answers",consumes="application/json")
    Answer answer(@PathVariable String id,@Valid @RequestBody AnswerText input) {
        return answerWithMedia(id,input,List.of());
    }

    @PostMapping(value="/questions/{id}/answers",consumes="multipart/form-data")
    Answer answerWithMedia(@PathVariable String id,@Valid @RequestPart("post") AnswerText input,
                           @RequestPart("files") List<MultipartFile> files) {
        var q=find(id);
        Account author=user();
        if(q.author!=null&&Objects.equals(q.author.id(),author.id))
            throw new ResponseStatusException(FORBIDDEN,"You cannot answer your own question.");
        Answer a=new Answer();
        a.author=author.publicProfile();
        a.body=input.body().strip();
        q.answers.add(a);
        return media.attach(files, items->{a.media=items; db.save(q); return a;});
    }

    @DeleteMapping("/questions/{id}/answers/{aid}")
    void deleteAnswer(@PathVariable String id,@PathVariable String aid) {
        Account owner=user();
        Question question=find(id);
        Answer answer=question.answer(aid);
        if(answer.author==null||!Objects.equals(answer.author.id(),owner.id))
            throw new ResponseStatusException(FORBIDDEN,"Only the answer's author can delete it.");
        List<String> mediaIds=answer.media.stream().map(Attachment::id).toList();
        question.answers.remove(answer);
        if(answer.accepted||Objects.equals(question.acceptedAnswerId,aid)) {
            question.acceptedAnswerId=null;
            question.answers.forEach(item->item.accepted=false);
        }
        db.save(question);
        media.removeUnreferenced(mediaIds);
    }

    @PostMapping("/questions/{id}/comments/{aid}")
    void comment(@PathVariable String id,@PathVariable String aid,@Valid @RequestBody Text input) {
        var u=user();
        var q=find(id);
        q.answer(aid).comments.add(new Comment(UUID.randomUUID().toString(),input.body().strip(),u.publicProfile(),Instant.now().toString()));
        db.save(q);
    }

    @PostMapping("/questions/{id}/accept/{aid}")
    void accept(@PathVariable String id,@PathVariable String aid) {
        var u=user();
        var q=find(id);
        if(!q.author.id().equals(u.id)) throw new ResponseStatusException(FORBIDDEN,"Only the author can accept.");
        q.acceptedAnswerId=q.answer(aid).id;
        q.answers.forEach(a->a.accepted=a.id.equals(aid));
        db.save(q);
    }

    @PostMapping("/questions/{id}/vote/{target}/{value}")
    void vote(@PathVariable String id,@PathVariable String target,@PathVariable int value) {
        var u=user();
        if(value!=1 && value!=-1) throw new ResponseStatusException(BAD_REQUEST,"Invalid like.");
        var q=find(id);
        var votes=id.equals(target)?q.votes:q.answer(target).votes;
        if(value==1) votes.compute(u.id,(key,old)->old!=null && old==1 ? null : Integer.valueOf(1));
        else votes.remove(u.id);
        db.save(q);
    }

    @PostMapping("/questions/{id}/bookmark")
    void bookmark(@PathVariable String id) {
        var u=user();
        find(id);
        if(!u.bookmarks.add(id)) u.bookmarks.remove(id);
        db.save(u);
    }

    @PostMapping("/read")
    void read(@RequestBody @Valid Read input) {
        var u=user();
        if(input.read()) u.read.addAll(input.ids()); else u.read.removeAll(input.ids());
        db.save(u);
    }
    record Read(@NotNull @Size(max=1000) List<@NotBlank @Size(max=80) String> ids,boolean read){}

    @PostMapping("/questions/{id}/reports")
    void report(@PathVariable String id,@Valid @RequestBody Text input) {
        var u=user();
        var q=find(id);
        db.insert(new Report(UUID.randomUUID().toString(),id,q.title,input.body(),u.profile.username(),Instant.now().toString(),"OPEN"));
    }

    @PostMapping("/reports/{id}/{status:RESOLVED|REJECTED}")
    void review(@PathVariable String id,@PathVariable String status) {
        if(!user().moderator) throw new ResponseStatusException(FORBIDDEN,"Moderator access required.");
        var r=db.findById(id,Report.class);
        if(r==null || !r.status().equals("OPEN")) throw new ResponseStatusException(NOT_FOUND,"Report unavailable.");
        if(status.equals("RESOLVED")){
            var q=db.findById(r.targetId(),Question.class);
            if(q!=null){q.status="HIDDEN"; db.save(q);}
        }
        db.save(new Report(id,r.targetId(),r.targetTitle(),r.reason(),r.reportedBy(),r.createdAt(),status));
    }
}
