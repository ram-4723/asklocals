package local.ask;

import java.time.Instant;
import java.util.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

@Document("friend_requests")
class FriendRequest {
    @Id String id=UUID.randomUUID().toString();
    String senderId,recipientId,status="PENDING",createdAt=Instant.now().toString();
    FriendRequest(String senderId,String recipientId){this.senderId=senderId;this.recipientId=recipientId;}
    FriendRequest(){}
}

@Document("local_groups")
class LocalGroup {
    @Id String id=UUID.randomUUID().toString();
    String ownerId,name,description,createdAt=Instant.now().toString();
    GroupActivity lastChat,lastPost;
    Set<String> memberIds=new LinkedHashSet<>();
}

record FriendRequestView(String id,Person person,String createdAt) {}
record GroupSummary(String id,String name,String description,String ownerId,List<Person> members,String createdAt,GroupActivity lastChat,GroupActivity lastPost) {}
record CreateGroup(@NotBlank @Size(min=2,max=60) String name,@Size(max=300) String description,
                   @NotEmpty @Size(max=30) Set<@NotBlank String> members) {}

@RestController
@RequestMapping("/api")
class Social {
    private final MongoTemplate db;
    private final Accounts accounts;
    private final HttpServletRequest request;

    Social(MongoTemplate db,Accounts accounts,HttpServletRequest request) {
        this.db=db;this.accounts=accounts;this.request=request;
    }

    private Account user(){return accounts.require(request);}
    private Account member(String id){
        var member=db.findById(id,Account.class);
        if(member==null)throw new ResponseStatusException(NOT_FOUND,"Neighbour not found.");
        return member;
    }

    @PostMapping("/friends/requests/{id}")
    void request(@PathVariable String id){
        Account sender=user();
        Account recipient=member(id);
        if(sender.id.equals(recipient.id))throw new ResponseStatusException(BAD_REQUEST,"You cannot add yourself.");
        if(sender.friends.contains(id))throw new ResponseStatusException(CONFLICT,"You are already friends.");
        var pending=query(where("senderId").is(sender.id).and("recipientId").is(id).and("status").is("PENDING"));
        if(db.exists(pending,FriendRequest.class))throw new ResponseStatusException(CONFLICT,"A friend request is already pending.");
        var reverse=query(where("senderId").is(id).and("recipientId").is(sender.id).and("status").is("PENDING"));
        if(db.exists(reverse,FriendRequest.class))throw new ResponseStatusException(CONFLICT,"This neighbour already sent you a request.");
        db.insert(new FriendRequest(sender.id,recipient.id));
    }

    @PostMapping("/friends/requests/{id}/accept")
    void accept(@PathVariable String id){
        Account recipient=user();
        FriendRequest request=db.findById(id,FriendRequest.class);
        if(request==null||!request.recipientId.equals(recipient.id)||!request.status.equals("PENDING"))
            throw new ResponseStatusException(NOT_FOUND,"Friend request unavailable.");
        Account sender=member(request.senderId);
        sender.friends.add(recipient.id);
        recipient.friends.add(sender.id);
        db.save(sender);
        db.save(recipient);
        request.status="ACCEPTED";
        db.save(request);
    }

    @PostMapping("/friends/requests/{id}/decline")
    void decline(@PathVariable String id){
        Account recipient=user();
        FriendRequest request=db.findById(id,FriendRequest.class);
        if(request==null||!request.recipientId.equals(recipient.id)||!request.status.equals("PENDING"))
            throw new ResponseStatusException(NOT_FOUND,"Friend request unavailable.");
        request.status="DECLINED";
        db.save(request);
    }

    @PostMapping("/friends/requests/{id}/cancel")
    void cancel(@PathVariable String id){
        Account sender=user();
        var query=query(where("senderId").is(sender.id).and("recipientId").is(id).and("status").is("PENDING"));
        FriendRequest request=db.findOne(query,FriendRequest.class);
        if(request==null)throw new ResponseStatusException(NOT_FOUND,"Pending friend request unavailable.");
        request.status="CANCELLED";
        db.save(request);
    }

    @PostMapping("/friends/{id}/remove")
    void remove(@PathVariable String id){
        Account current=user();
        Account other=member(id);
        if(!current.friends.remove(id))throw new ResponseStatusException(NOT_FOUND,"Friend not found.");
        other.friends.remove(current.id);
        db.save(current);
        db.save(other);
    }

    @PostMapping("/groups")
    GroupSummary create(@Valid @RequestBody CreateGroup input){
        Account owner=user();
        Set<String> selected=new LinkedHashSet<>(input.members());
        selected.remove(owner.id);
        if(selected.isEmpty())throw new ResponseStatusException(BAD_REQUEST,"Choose at least one friend.");
        if(!owner.friends.containsAll(selected))
            throw new ResponseStatusException(FORBIDDEN,"Groups can include your friends only.");
        List<Person> people=new ArrayList<>();
        people.add(owner.publicProfile());
        for(String id:selected)people.add(member(id).publicProfile());
        LocalGroup group=new LocalGroup();
        group.ownerId=owner.id;
        group.name=input.name().strip();
        group.description=input.description()==null?"":input.description().strip();
        group.memberIds.add(owner.id);
        group.memberIds.addAll(selected);
        db.insert(group);
        return view(db,group);
    }

    static List<GroupSummary> groups(MongoTemplate db,Account user){
        var records=db.find(query(where("memberIds").in(user.id)),LocalGroup.class);
        return records.stream().map(group->view(db,group)).toList();
    }

    private static GroupSummary view(MongoTemplate db,LocalGroup group){
        var people=group.memberIds.stream().map(id->db.findById(id,Account.class)).filter(Objects::nonNull)
            .map(Account::publicProfile).toList();
        return new GroupSummary(group.id,group.name,group.description,group.ownerId,people,group.createdAt,group.lastChat,group.lastPost);
    }
}
