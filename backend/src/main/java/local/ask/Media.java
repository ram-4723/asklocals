package local.ask;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.Function;
import javax.imageio.ImageIO;

import com.mongodb.client.gridfs.*;
import com.mongodb.client.gridfs.model.GridFSUploadOptions;
import org.bson.types.ObjectId;
import org.springframework.core.io.AbstractResource;
import org.springframework.core.io.Resource;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.HttpServletRequest;
import static org.springframework.http.HttpStatus.*;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

record Attachment(String id, String type, long size) {}

@RestController
class Media {
    private final MongoTemplate db;
    private final GridFSBucket bucket;
    private final Accounts accounts;
    private final HttpServletRequest request;
    private static final long MB = 1024L * 1024;

    Media(MongoTemplate db,Accounts accounts,HttpServletRequest request) {
        this.db=db;this.accounts=accounts;this.request=request;
        bucket=GridFSBuckets.create(db.getDb(),"media");
    }

    private static ResponseStatusException invalid(){
        return new ResponseStatusException(UNSUPPORTED_MEDIA_TYPE,"Use a JPEG or PNG photo, or an MP4 or WebM video.");
    }

    private static String detect(MultipartFile file) throws IOException {
        byte[] header;
        try (var in=file.getInputStream()) {header=in.readNBytes(4096);}
        if(header.length<16) throw invalid();
        String bytes=new String(header,StandardCharsets.ISO_8859_1);
        if(bytes.startsWith("ftyp",4) && Set.of("isom","iso2","iso4","iso5","iso6","mp41","mp42","avc1","M4V ","MSNV","dash").contains(bytes.substring(8,12)))
            return "video/mp4";
        if(bytes.startsWith("\u001aE\u00df\u00a3") && bytes.contains("webm")) return "video/webm";
        if(file.getSize()>10*MB) throw new ResponseStatusException(PAYLOAD_TOO_LARGE,"Photos must be 10 MB or smaller.");
        try(var in=file.getInputStream(); var stream=ImageIO.createImageInputStream(in)) {
            var readers=ImageIO.getImageReaders(stream);
            if(!readers.hasNext()) throw invalid();
            var reader=readers.next();
            try {
                String format=reader.getFormatName().toLowerCase(Locale.ROOT);
                if(!Set.of("jpeg","png").contains(format)) throw invalid();
                reader.setInput(stream);
                if((long)reader.getWidth(0)*reader.getHeight(0)>40000000)
                    throw new ResponseStatusException(BAD_REQUEST,"Choose a photo under 40 megapixels.");
                reader.read(0);
                return "image/"+format;
            } finally {reader.dispose();}
        } catch(IOException e){throw invalid();}
    }

    <T> T attach(List<MultipartFile> files, Function<List<Attachment>,T> persist) {
        if(files.size()>4 || files.stream().mapToLong(MultipartFile::getSize).sum()>60*MB)
            throw new ResponseStatusException(PAYLOAD_TOO_LARGE,"Choose up to four files totalling at most 60 MB.");
        List<Attachment> saved=new ArrayList<>();
        try {
            for(var file:files) {
                if(file.getSize()>50*MB) throw new ResponseStatusException(PAYLOAD_TOO_LARGE,"Maximum file size is 50 MB.");
                String type=detect(file);
                try(var stream=file.getInputStream()){
                    var id=bucket.uploadFromStream(UUID.randomUUID().toString(),stream);
                    saved.add(new Attachment(id.toHexString(),type,file.getSize()));
                }
            }
            return persist.apply(saved);
        } catch(IOException | RuntimeException failure) {
            for(var item:saved) {
                try {bucket.delete(new ObjectId(item.id()));}
                catch(RuntimeException cleanup){failure.addSuppressed(cleanup);}
            }
            if(failure instanceof RuntimeException ex) throw ex;
            throw new ResponseStatusException(BAD_REQUEST,"Could not read the selected file.",failure);
        }
    }

    @GetMapping("/api/media/{questionId}/{id}")
    ResponseEntity<Resource> get(@PathVariable String questionId,@PathVariable String id) {
        var missing=new ResponseStatusException(NOT_FOUND,"Attachment unavailable.");
        var q=db.findOne(query(where("_id").is(questionId).and("status").is("OPEN")),Question.class);
        if(q==null) throw missing;
        var item=java.util.stream.Stream.concat(q.media.stream(),q.answers.stream().flatMap(a->a.media.stream()))
            .filter(m->m.id().equals(id)).findFirst().orElseThrow(()->missing);
        return serve(item);
    }

    ResponseEntity<Resource> serve(Attachment item) {
        String id=item.id();
        // Spring handles browser byte-range requests against this repeatable resource.
        Resource resource=new AbstractResource(){
            public String getDescription(){return "Attachment "+id;}
            public long contentLength(){return item.size();}
            public InputStream getInputStream(){return bucket.openDownloadStream(new ObjectId(id));}
        };
        return ResponseEntity.ok().header("Cross-Origin-Resource-Policy","same-origin")
            .header("Content-Security-Policy","default-src 'none'; sandbox")
            .header("Cache-Control","private, no-store")
            .contentType(MediaType.parseMediaType(item.type())).body(resource);
    }

    @PostMapping(value="/api/profile/media/{slot:avatar|cover}",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    Attachment saveProfileImage(@PathVariable String slot,@RequestPart("file") MultipartFile file) {
        Account owner=accounts.require(request);
        if(file.isEmpty()) throw new ResponseStatusException(BAD_REQUEST,"Choose a photo first.");
        if(file.getSize()>5*MB) throw new ResponseStatusException(PAYLOAD_TOO_LARGE,"Profile photos must be 5 MB or smaller.");
        String type;
        try { type=detect(file); }
        catch(IOException error){ throw new ResponseStatusException(BAD_REQUEST,"Could not read the selected photo.",error); }
        if(!type.startsWith("image/")) throw invalid();
        ObjectId id;
        try(var stream=file.getInputStream()) {
            id=bucket.uploadFromStream(UUID.randomUUID().toString(),stream,
                new GridFSUploadOptions().metadata(new org.bson.Document("contentType",type)));
        }
        catch(IOException error){ throw new ResponseStatusException(BAD_REQUEST,"Could not save the selected photo.",error); }
        String previous="avatar".equals(slot)?owner.avatarMediaId:owner.coverMediaId;
        if("avatar".equals(slot)) owner.avatarMediaId=id.toHexString(); else owner.coverMediaId=id.toHexString();
        try { db.save(owner); }
        catch(RuntimeException failure){bucket.delete(id);throw failure;}
        removeIfUnused(previous);
        return new Attachment(id.toHexString(),type,file.getSize());
    }

    @DeleteMapping("/api/profile/media/{slot:avatar|cover}")
    void removeProfileImage(@PathVariable String slot) {
        Account owner=accounts.require(request);
        String previous="avatar".equals(slot)?owner.avatarMediaId:owner.coverMediaId;
        if("avatar".equals(slot)) owner.avatarMediaId=null; else owner.coverMediaId=null;
        db.save(owner);
        removeIfUnused(previous);
    }

    @GetMapping("/api/profile/media/{id}")
    ResponseEntity<Resource> getProfileImage(@PathVariable String id) {
        var criteria=new org.springframework.data.mongodb.core.query.Criteria().orOperator(
            where("avatarMediaId").is(id),where("coverMediaId").is(id));
        Account account=db.findOne(query(criteria),Account.class);
        if(account==null) throw new ResponseStatusException(NOT_FOUND,"Profile image unavailable.");
        Account viewer=accounts.current(request);
        boolean owner=viewer!=null&&viewer.id.equals(account.id);
        ProfileDetails details=account.profileDetails==null?new ProfileDetails():account.profileDetails;
        boolean cover=Objects.equals(account.coverMediaId,id);
        if(!owner&&(!account.isProfilePublic()||cover&&!details.isVisible("coverImage",true)))
            throw new ResponseStatusException(NOT_FOUND,"Profile image unavailable.");
        if(!ObjectId.isValid(id)) throw new ResponseStatusException(NOT_FOUND,"Profile image unavailable.");
        var missing=new ResponseStatusException(NOT_FOUND,"Profile image unavailable.");
        var grid=bucket.find(new org.bson.Document("_id",new ObjectId(id))).first();
        if(grid==null) throw missing;
        var item=new Attachment(id,grid.getMetadata()==null?MediaType.APPLICATION_OCTET_STREAM_VALUE:
            grid.getMetadata().getString("contentType"),grid.getLength());
        Resource resource=new AbstractResource(){
            public String getDescription(){return "Profile image "+id;}
            public long contentLength(){return item.size();}
            public InputStream getInputStream(){return bucket.openDownloadStream(new ObjectId(id));}
        };
        return ResponseEntity.ok().header("Cross-Origin-Resource-Policy","same-origin")
            .header("Content-Security-Policy","default-src 'none'; sandbox")
            .header("Cache-Control","private, no-store")
            .contentType(MediaType.parseMediaType(item.type())).body(resource);
    }

    private void removeIfUnused(String id){
        removeUnreferenced(id==null?List.of():List.of(id));
    }

    void removeUnreferenced(Collection<String> ids){
        for(String id:new LinkedHashSet<>(ids)) {
            if(id==null||!ObjectId.isValid(id)) continue;
            var referenced=new org.springframework.data.mongodb.core.query.Criteria().orOperator(
                where("avatarMediaId").is(id),where("coverMediaId").is(id),
                where("media.id").is(id),where("answers.media.id").is(id));
            if(!db.exists(query(referenced),Account.class)&&!db.exists(query(referenced),Question.class)
                    &&!db.exists(query(where("media.id").is(id)),GroupEntry.class))
                bucket.delete(new ObjectId(id));
        }
    }
}
