package local.ask;

import java.time.Instant;
import java.util.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.bson.types.ObjectId;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.MongoId;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;
import static org.springframework.http.HttpStatus.*;

record GroupActivity(String id,String entryId,String authorId,String createdAt,String kind) {}
record GroupReply(String id,String authorId,String body,String createdAt) {}

@Document("group_entries")
record GroupEntry(@MongoId String id,String groupId,String channel,String authorId,String body,
                  String createdAt,List<Attachment> media,List<GroupReply> comments) {}

@RestController
@RequestMapping("/api/groups/{groupId}")
class GroupRooms {
    private final MongoTemplate db;
    private final Accounts accounts;
    private final HttpServletRequest request;
    private final Media media;

    GroupRooms(MongoTemplate db,Accounts accounts,HttpServletRequest request,Media media){
        this.db=db;
        this.accounts=accounts;
        this.request=request;
        this.media=media;
        db.indexOps(GroupEntry.class).ensureIndex(new Index().on("groupId",Sort.Direction.ASC)
            .on("channel",Sort.Direction.ASC).on("_id",Sort.Direction.DESC));
    }

    private ResponseStatusException missing(){
        return new ResponseStatusException(NOT_FOUND,"This group or item is unavailable.");
    }

    private LocalGroup group(String groupId,Account user){
        LocalGroup group=db.findOne(query(where("_id").is(groupId).and("memberIds").is(user.id)),LocalGroup.class);
        if(group==null)throw missing();
        return group;
    }

    private void requireAdmin(LocalGroup group,Account user){
        if(!user.id.equals(group.ownerId))throw new ResponseStatusException(FORBIDDEN,"Only the group admin can do that.");
    }

    record Page(List<GroupEntry> entries,boolean more) {}
    record Content(@Size(max=10000) String body) {}
    record Reply(@NotBlank @Size(max=2000) String body) {}

    @GetMapping("/{channel:chat|posts}")
    Page list(@PathVariable String groupId,@PathVariable String channel,@RequestParam(required=false) String before){
        group(groupId,accounts.require(request));
        var criteria=where("groupId").is(groupId).and("channel").is(channel);
        if(before!=null)criteria.and("_id").lt(before);
        int size=channel.equals("chat")?50:15;
        var items=db.find(query(criteria).with(Sort.by("_id").descending()).limit(size+1),GroupEntry.class);
        return new Page(items.subList(0,Math.min(size,items.size())),items.size()>size);
    }

    @GetMapping("/posts/{id}")
    GroupEntry post(@PathVariable String groupId,@PathVariable String id){
        group(groupId,accounts.require(request));
        var post=db.findOne(query(where("groupId").is(groupId).and("channel").is("posts").and("_id").is(id)),GroupEntry.class);
        if(post==null)throw missing();
        return post;
    }

    @PostMapping(value="/{channel:chat|posts}",consumes="application/json")
    GroupEntry send(@PathVariable String groupId,@PathVariable String channel,@Valid @RequestBody Content input){
        return upload(groupId,channel,input,List.of());
    }

    @PostMapping(value="/{channel:chat|posts}",consumes="multipart/form-data")
    GroupEntry upload(@PathVariable String groupId,@PathVariable String channel,
                      @Valid @RequestPart("post") Content input,@RequestPart("files") List<MultipartFile> files){
        var user=accounts.require(request);
        group(groupId,user);
        String body=Objects.toString(input.body(),"").strip();
        if(body.isBlank()&&files.isEmpty())throw new ResponseStatusException(BAD_REQUEST,"Write something or attach a file.");
        return media.attach(files,attachments->store(groupId,channel,user,body,attachments));
    }

    // Recheck membership after uploading. Serialize the final write with member changes and deletion.
    private synchronized GroupEntry store(String groupId,String channel,Account user,String body,List<Attachment> files){
        group(groupId,user);
        String id=new ObjectId().toHexString();
        var entry=new GroupEntry(id,groupId,channel,user.id,body,Instant.now().toString(),files,List.of());
        db.insert(entry);
        try {
            activity(groupId,new GroupActivity(id,id,user.id,entry.createdAt(),channel));
        }catch(RuntimeException failure){
            db.remove(entry);
            throw failure;
        }
        return entry;
    }

    private void activity(String groupId,GroupActivity item){
        var change=new Update().set(item.kind().equals("chat")?"lastChat":"lastPost",item);
        if(db.updateFirst(query(where("_id").is(groupId).and("memberIds").is(item.authorId())),change,LocalGroup.class)
                .getMatchedCount()==0)throw missing();
    }

    @PostMapping("/posts/{id}/comments")
    synchronized void comment(@PathVariable String groupId,@PathVariable String id,@Valid @RequestBody Reply input){
        var user=accounts.require(request);
        group(groupId,user);
        var reply=new GroupReply(new ObjectId().toHexString(),user.id,input.body().strip(),Instant.now().toString());
        var wherePost=where("groupId").is(groupId).and("channel").is("posts").and("_id").is(id);
        if(db.updateFirst(query(wherePost),new Update().push("comments",reply),GroupEntry.class).getMatchedCount()==0)
            throw missing();
        activity(groupId,new GroupActivity(reply.id(),id,user.id,reply.createdAt(),"comment"));
    }

    @GetMapping("/media/{entryId}/{fileId}")
    ResponseEntity<Resource> attachment(@PathVariable String groupId,@PathVariable String entryId,@PathVariable String fileId){
        group(groupId,accounts.require(request));
        var entry=db.findOne(query(where("groupId").is(groupId).and("_id").is(entryId)),GroupEntry.class);
        if(entry==null)throw missing();
        return media.serve(entry.media().stream().filter(file->file.id().equals(fileId)).findFirst().orElseThrow(this::missing));
    }

    @PostMapping("/members/{id}/add")
    synchronized void add(@PathVariable String groupId,@PathVariable String id){
        var user=accounts.require(request);
        var group=group(groupId,user);
        requireAdmin(group,user);
        if(!user.friends.contains(id))throw new ResponseStatusException(FORBIDDEN,"Only accepted friends can be added.");
        if(group.memberIds.size()>=31)throw new ResponseStatusException(CONFLICT,"This group is full.");
        db.updateFirst(query(where("_id").is(groupId).and("ownerId").is(user.id)),new Update().addToSet("memberIds",id),LocalGroup.class);
    }

    @PostMapping("/members/{id}/transfer")
    synchronized void transfer(@PathVariable String groupId,@PathVariable String id){
        var user=accounts.require(request);
        var group=group(groupId,user);
        requireAdmin(group,user);
        if(!group.memberIds.contains(id))throw missing();
        db.updateFirst(query(where("_id").is(groupId).and("ownerId").is(user.id).and("memberIds").is(id)),
            new Update().set("ownerId",id),LocalGroup.class);
    }

    @PostMapping("/members/{id}/remove")
    synchronized void remove(@PathVariable String groupId,@PathVariable String id){
        var user=accounts.require(request);
        var group=group(groupId,user);
        if(!user.id.equals(id))requireAdmin(group,user);
        if(group.ownerId.equals(id))throw new ResponseStatusException(CONFLICT,"Transfer admin rights before leaving, or delete the group.");
        if(!group.memberIds.contains(id))throw missing();
        db.updateFirst(query(where("_id").is(groupId).and("ownerId").ne(id)),new Update().pull("memberIds",id),LocalGroup.class);
    }

    @DeleteMapping
    synchronized void delete(@PathVariable String groupId){
        var user=accounts.require(request);
        requireAdmin(group(groupId,user),user);
        if(db.remove(query(where("_id").is(groupId).and("ownerId").is(user.id)),LocalGroup.class).getDeletedCount()==0)
            throw missing();
        var entries=query(where("groupId").is(groupId));
        entries.fields().include("media");
        var ids=db.find(entries,GroupEntry.class).stream().flatMap(e->e.media().stream()).map(Attachment::id).toList();
        db.remove(query(where("groupId").is(groupId)),GroupEntry.class);
        media.removeUnreferenced(ids);
    }
}
