package local.ask;

import com.fasterxml.jackson.databind.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import jakarta.servlet.http.Cookie;
import org.springframework.test.web.servlet.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import java.util.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties="spring.data.mongodb.uri=mongodb://127.0.0.1:${TEST_MONGO_PORT}/asklocals_test_${random.uuid}")
@EnabledIfEnvironmentVariable(named="TEST_MONGO_PORT",matches="[0-9]+")
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class CommunityTest {
    @Autowired MockMvc mvc;
    @Autowired MongoTemplate db;
    @Autowired ObjectMapper json;

    @Test void healthChecksDatabase() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }

    @AfterAll void clean(){
        if(db.getDb().getName().startsWith("asklocals_test_")) db.getDb().drop();
    }

    private int client;
    private String address;
    @BeforeEach void newClient(){ address = "127.0.0." + (++client); }

    ResultActions send(Cookie session,String path,Object body) throws Exception {
        return mvc.perform(post("/api/"+path).with(req->{req.setRemoteAddr(address);return req;}).cookie(session).header("X-AskLocals","1")
            .contentType("application/json").content(json.writeValueAsString(body)));
    }
    ResultActions put(Cookie session,String path,Object body) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/"+path).cookie(session).header("X-AskLocals","1")
            .contentType("application/json").content(json.writeValueAsString(body)));
    }
    JsonNode result(ResultActions action) throws Exception {
        return json.readTree(action.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
    }
    private static final Cookie GUEST = new Cookie("guest","1");

    Cookie register(String name) throws Exception {
        var response=send(GUEST,"auth/register",Map.of("password",UUID.randomUUID().toString(),
            "email",name+"@example.org","name",name,"home","vashi")).andExpect(status().isOk()).andReturn().getResponse();
        return response.getCookie("SESSION");
    }

    String uid(Cookie session) throws Exception {
        return result(mvc.perform(get("/api/state").cookie(session))).at("/user/id").asText();
    }

    Cookie guestSession() throws Exception {
        return send(GUEST,"auth/guest",Map.of("name","Visitor","home","nerul","age",30,"gender","woman"))
            .andExpect(status().isOk()).andReturn().getResponse().getCookie("SESSION");
    }

    @Test void guestCanBrowseWithoutAnAccount() throws Exception {
        var account=register("neighbour");
        var post=result(send(account,"questions",Map.of("title","Where do you get local news?",
            "placeSlug","vashi","tags",List.of())));
        var before=result(mvc.perform(get("/api/state")));
        assertTrue(before.path("people").isEmpty());
        assertTrue(before.path("questions").isEmpty());
        assertTrue(before.path("places").size()>0);
        var visitor=guestSession();
        var state=result(mvc.perform(get("/api/state").cookie(visitor)));
        assertEquals("Visitor",state.path("guestName").asText());
        assertEquals("nerul",state.path("home").asText());
        assertTrue(state.path("user").isNull());
        assertFalse(state.path("questions").isEmpty());
        assertTrue(state.findValues("age").isEmpty());
        assertTrue(state.findValues("gender").isEmpty());
        send(visitor,"questions/"+post.path("id").asText()+"/bookmark",Map.of()).andExpect(status().isUnauthorized());
        send(visitor,"auth/home",Map.of("home","vashi")).andExpect(status().isOk());
        assertEquals("vashi",result(mvc.perform(get("/api/state").cookie(visitor))).path("home").asText());
        send(visitor,"auth/logout",Map.of()).andExpect(status().isOk());
        assertTrue(result(mvc.perform(get("/api/state").cookie(visitor))).path("questions").isEmpty());
    }

    @Test void mediaVisibilityAndRanges() throws Exception {
        long filesBefore=db.getCollection("media.files").countDocuments();
        var u=register("photo");
        var body=json.writeValueAsBytes(Map.of("title","Where is this coffee shop?","tags",List.of(),"placeSlug","mg-road"));
        var image=new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(3,3,1),"png",image);
        var part=new org.springframework.mock.web.MockMultipartFile("post","post.json","application/json",body);
        var photo=new org.springframework.mock.web.MockMultipartFile("files","photo.png","image/png",image.toByteArray());
        var fake=new org.springframework.mock.web.MockMultipartFile("files","bad.png","image/png",body);
        mvc.perform(multipart("/api/questions").file(part).file(photo).file(fake).cookie(u).header("X-AskLocals","1"))
            .andExpect(status().isUnsupportedMediaType());
        assertEquals(filesBefore,db.getCollection("media.files").countDocuments());
        var q=result(mvc.perform(multipart("/api/questions").file(part).file(photo).cookie(u).header("X-AskLocals","1")));
        String id=q.get("id").asText();
        String path="/api/media/"+id+"/"+q.at("/media/0/id").asText();
        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        mvc.perform(get(path).cookie(guestSession())).andExpect(status().isOk()).andExpect(content().bytes(image.toByteArray()));
        mvc.perform(get(path).cookie(u).header("Range","bytes=2-7")).andExpect(status().isPartialContent())
            .andExpect(content().bytes(Arrays.copyOfRange(image.toByteArray(),2,8)));
        var hidden=db.getCollection("questions").find(new org.bson.Document("_id",id)).first();
        hidden.put("status","HIDDEN");
        db.getCollection("questions").replaceOne(new org.bson.Document("_id",id),hidden);
        mvc.perform(get(path).cookie(u)).andExpect(status().isNotFound());
    }

    @Test void homeIsValidatedAndDemographicsArePrivate() throws Exception {
        var input=new HashMap<String,Object>();
        input.put("name","New member");
        input.put("email","new@example.org");
        input.put("password",UUID.randomUUID().toString());
        input.put("age",26);
        input.put("gender","woman");
        input.put("home","unknown");
        send(GUEST,"auth/register",input).andExpect(status().isBadRequest());
        input.put("home","vashi");
        var session=send(GUEST,"auth/register",input)
            .andExpect(status().isOk()).andReturn().getResponse().getCookie("SESSION");
        var state=result(mvc.perform(get("/api/state").cookie(session)));
        assertEquals("vashi",state.get("home").asText());
        assertEquals("Navi Mumbai",state.at("/user/area").asText());
        assertTrue(state.findValues("age").isEmpty());
        assertTrue(state.findValues("gender").isEmpty());
        send(session,"auth/home",Map.of("home","indiranagar")).andExpect(status().isOk());
        assertEquals("indiranagar",result(mvc.perform(get("/api/state").cookie(session))).get("home").asText());
        assertEquals("kopar-khairane",result(mvc.perform(get("/api/state"))).get("home").asText());
    }

    @Test void signInAgain() throws Exception {
        var credentials=Map.of("name","Me","home","vashi","email","member@example.org","password",UUID.randomUUID().toString());
        var member=result(send(GUEST,"auth/register",credentials));
        send(GUEST,"auth/register",credentials).andExpect(status().isConflict());
        var wrong=new HashMap<>(credentials);
        wrong.put("password",UUID.randomUUID().toString());
        send(GUEST,"auth/login",wrong).andExpect(status().isUnauthorized());
        var login=send(GUEST,"auth/login",credentials);
        assertEquals(member,result(login));
        var session=login.andReturn().getResponse().getCookie("SESSION");
        assertTrue(session.isHttpOnly());
        assertEquals(28800,session.getMaxAge());
        assertEquals(member.get("id").asText(),uid(session));
        assertTrue(db.getCollection("sessions").countDocuments()>0);
        send(session,"auth/logout",Map.of()).andExpect(status().isOk());
        mvc.perform(get("/api/profile/me").cookie(session)).andExpect(status().isUnauthorized());
    }

    @Test void sharedConversation() throws Exception {
        var owner=register("owner");
        var other=register("other");
        var guest=GUEST;
        var input=Map.of("title","Where can I get good coffee?","body","Looking for a cafe open at seven.","placeSlug","indiranagar","tags",List.of("coffee"));
        mvc.perform(post("/api/questions")).andExpect(status().isForbidden());
        send(guest,"questions",input).andExpect(status().isUnauthorized());
        var id=result(send(owner,"questions",input)).get("id").asText();
        String path="questions/"+id+"/";
        send(guest,"follow/place/vashi",Map.of()).andExpect(status().isUnauthorized());
        send(other,"follow/place/vashi",Map.of()).andExpect(status().isOk());
        var mine=result(mvc.perform(get("/api/state").cookie(other)));
        assertEquals("place:vashi",mine.at("/following/0").asText());
        assertTrue(mine.at("/residents/vashi").asInt()>=2);
        send(other,"follow/place/vashi",Map.of()).andExpect(status().isOk());
        send(other,"follow/person/"+uid(owner),Map.of()).andExpect(status().isOk());
        send(other,path+"view",Map.of()).andExpect(status().isOk());
        var answer=result(send(other,path+"answers",Map.of("body","Try the one near the park."))).get("id").asText();
        send(other,path+"accept/"+answer,Map.of()).andExpect(status().isForbidden());
        send(owner,path+"accept/"+answer,Map.of()).andExpect(status().isOk());
        send(owner,path+"comments/"+answer,Map.of("body","Thanks for the tip!")).andExpect(status().isOk());
        send(other,path+"bookmark",Map.of()).andExpect(status().isOk());
        send(other,path+"vote/"+id+"/1",Map.of()).andExpect(status().isOk());
        send(other,path+"reports",Map.of("body","Example reason")).andExpect(status().isOk());
        send(other,"reports/fake/RESOLVED",Map.of()).andExpect(status().isForbidden());
        var state=result(mvc.perform(get("/api/state").cookie(owner)));
        assertTrue(state.get("bookmarks").isEmpty());
        assertTrue(state.get("reports").isEmpty());
        assertFalse(state.toString().contains("@example.org"));
        assertFalse(state.toString().contains("passwordHash"));
        var q=state.path("questions").findParents("title").stream().filter(item->id.equals(item.path("id").asText())).findFirst().orElseThrow();
        assertEquals(1,q.get("score").asInt());
        assertEquals(1,q.get("viewCount").asInt());
        assertTrue(state.get("following").isEmpty());
        assertFalse(q.has("votes"));
        assertTrue(q.at("/answers/0/accepted").asBoolean());
        assertEquals(1,q.at("/answers/0/comments").size());
        assertEquals(id,result(mvc.perform(get("/api/state").cookie(other))).at("/bookmarks/0").asText());
        send(other,"auth/logout",Map.of()).andExpect(status().isOk());
        mvc.perform(get("/api/profile/me").cookie(other)).andExpect(status().isUnauthorized());
    }

    @Test void friendRequestsAndPrivateGroups() throws Exception {
        var alice=register("alice-social");
        var bob=register("bob-social");
        var eve=register("eve-social");
        String aliceId=uid(alice);
        String bobId=uid(bob);
        String eveId=uid(eve);

        send(alice,"friends/requests/"+bobId,Map.of()).andExpect(status().isOk());
        send(alice,"friends/requests/"+bobId,Map.of()).andExpect(status().isConflict());
        var bobState=result(mvc.perform(get("/api/state").cookie(bob)));
        assertEquals(aliceId,bobState.at("/friendRequests/0/person/id").asText());
        assertEquals(bobId,result(mvc.perform(get("/api/state").cookie(alice))).at("/sentFriendRequests/0").asText());
        send(alice,"friends/requests/"+bobState.at("/friendRequests/0/id").asText()+"/accept",Map.of())
            .andExpect(status().isNotFound());
        send(bob,"friends/requests/"+bobState.at("/friendRequests/0/id").asText()+"/accept",Map.of())
            .andExpect(status().isOk());
        assertEquals(bobId,result(mvc.perform(get("/api/state").cookie(alice))).at("/friends/0/id").asText());

        var group=result(send(alice,"groups",Map.of("name","Weekend food spots","description","Places to try together.","members",List.of(bobId))));
        assertEquals(2,group.at("/members").size());
        assertEquals(1,result(mvc.perform(get("/api/state").cookie(bob))).get("groups").size());
        assertEquals(0,result(mvc.perform(get("/api/state").cookie(eve))).get("groups").size());
        send(alice,"groups",Map.of("name","Not a friend group","members",List.of(eveId)))
            .andExpect(status().isForbidden());

        send(alice,"friends/"+bobId+"/remove",Map.of()).andExpect(status().isOk());
        assertTrue(result(mvc.perform(get("/api/state").cookie(bob))).get("friends").isEmpty());
        send(alice,"friends/requests/"+eveId,Map.of()).andExpect(status().isOk());
        send(alice,"friends/requests/"+eveId+"/cancel",Map.of()).andExpect(status().isOk());
        assertTrue(result(mvc.perform(get("/api/state").cookie(eve))).get("friendRequests").isEmpty());
    }

    @Test void profileEditingAndPrivacyAreEnforcedByApi() throws Exception {
        var owner=register("profile-owner");
        var guest=guestSession();
        mvc.perform(get("/api/profile/me").cookie(guest)).andExpect(status().isUnauthorized());
        Map<String,Object> update=new HashMap<>();
        update.put("displayName","Profile Owner");update.put("username","profile-owner-test");update.put("homeLocationId","vashi");
        update.put("headline","Local food and transit tips");update.put("bio","I like helping people find the good places nearby.");
        update.put("favouriteFoods",List.of("Biryani"));update.put("favouriteFoodPlaces",List.of(Map.of("name","Harbour Cafe","area","Vashi")));
        update.put("hobbies",List.of("Photography"));update.put("interests",List.of("Food"));update.put("favouriteLocalPlaces",List.of("Central Park"));
        update.put("languages",List.of("English","Marathi"));update.put("localKnowledge",List.of("Public transport"));
        update.put("occupationOrStudy","Teacher");update.put("websiteUrl","");update.put("socialLinks",Map.of());
        update.put("visibility",Map.of("bio",false,"favouriteFoods",true,"residentialLocality",false));
        update.put("profilePublic",true);
        var own=result(put(owner,"profile/me",update));
        assertEquals("vashi",own.get("homeLocationId").asText());
        assertEquals("I like helping people find the good places nearby.",own.get("bio").asText());
        var publicView=result(mvc.perform(get("/api/profile/profile-owner-test").cookie(guest)));
        assertEquals("",publicView.get("bio").asText());
        assertEquals(1,publicView.get("favouriteFoods").size());
        assertEquals("",publicView.get("homeLocationId").asText());
        assertEquals("",publicView.get("primaryCommunity").asText());
        assertEquals("Navi Mumbai",publicView.get("city").asText());
        assertFalse(publicView.get("owner").asBoolean());

        update.put("profilePublic",false);
        put(owner,"profile/me",update).andExpect(status().isOk());
        mvc.perform(get("/api/profile/profile-owner-test").cookie(guest)).andExpect(status().isNotFound());
        assertFalse(result(mvc.perform(get("/api/profile/me").cookie(owner))).get("profilePublic").asBoolean());
    }

    @Test void questionMapPinsAndOwnerOnlyEditDelete() throws Exception {
        var owner=register("post-owner");
        var other=register("post-other");
        Map<String,Object> input=new HashMap<>();
        input.put("title","Where can I find an evening food market?");
        input.put("body","I am looking for a place with several local food stalls.");
        input.put("tags",List.of("food"));input.put("placeSlug","vashi");
        input.put("location",Map.of("latitude",19.075,"longitude",72.998,"label","Vashi market"));
        var created=result(send(owner,"questions",input));
        String id=created.get("id").asText();
        assertEquals("Vashi market",created.at("/location/label").asText());
        send(owner,"questions/"+id+"/answers",Map.of("body","I am the author of this question."))
            .andExpect(status().isForbidden());
        send(other,"questions/"+id+"/answers",Map.of("body","x".repeat(10000))).andExpect(status().isOk());
        send(other,"questions/"+id+"/answers",Map.of("body","x".repeat(10001))).andExpect(status().isBadRequest());
        send(other,"questions/"+id+"/answers",Map.of("body","I know the market and can share some details."))
            .andExpect(status().isOk());

        Map<String,Object> changed=new HashMap<>(input);
        changed.put("title","Where can I find an evening food market nearby?");
        changed.put("body","I am looking for local stalls with vegetarian choices and clear timings.");
        changed.put("tags",List.of("food","markets"));changed.put("placeSlug","sanpada");changed.put("location",null);
        changed.put("keepMediaIds",List.of());
        put(other,"questions/"+id,changed).andExpect(status().isForbidden());
        var edited=result(put(owner,"questions/"+id,changed));
        assertEquals("sanpada",edited.get("placeSlug").asText());
        assertTrue(edited.get("location").isNull());
        assertEquals(2,edited.get("tags").size());
        mvc.perform(delete("/api/questions/"+id).cookie(other).header("X-AskLocals","1"))
            .andExpect(status().isForbidden());
        mvc.perform(delete("/api/questions/"+id).cookie(owner).header("X-AskLocals","1"))
            .andExpect(status().isOk());
        assertEquals("HIDDEN",db.getCollection("questions").find(new org.bson.Document("_id",id)).first().getString("status"));
    }

    @Test void answerAuthorCanDeleteOnlyTheirOwnAnswer() throws Exception {
        var questionOwner=register("delete-answer-question-owner");
        var answerAuthor=register("delete-answer-author");
        var other=register("delete-answer-other");
        var created=result(send(questionOwner,"questions",Map.of("title","Where can I find a quiet place to study?",
            "body","I am looking for a quiet public place with seating and reliable opening hours.",
            "tags",List.of("study"),"placeSlug","vashi")));
        String questionId=created.get("id").asText();
        var answer=result(send(answerAuthor,"questions/"+questionId+"/answers",Map.of("body","The library near the station has quiet seating and evening hours.")));
        String answerId=answer.get("id").asText();
        send(questionOwner,"questions/"+questionId+"/accept/"+answerId,Map.of()).andExpect(status().isOk());

        mvc.perform(delete("/api/questions/"+questionId+"/answers/"+answerId).cookie(other).header("X-AskLocals","1"))
            .andExpect(status().isForbidden());
        mvc.perform(delete("/api/questions/"+questionId+"/answers/"+answerId).cookie(questionOwner).header("X-AskLocals","1"))
            .andExpect(status().isForbidden());
        mvc.perform(delete("/api/questions/"+questionId+"/answers/"+answerId).cookie(answerAuthor).header("X-AskLocals","1"))
            .andExpect(status().isOk());

        Question saved=db.findById(questionId,Question.class);
        assertNotNull(saved);
        assertTrue(saved.answers.isEmpty());
        assertNull(saved.acceptedAnswerId);
    }

    @Test void questionContextIsOptional() throws Exception {
        var owner=register("context");
        Map<String,Object> input=new HashMap<>();
        input.put("title","Where can I get fresh bread?");
        input.put("placeSlug","vashi");
        input.put("tags",List.of());
        var created=result(send(owner,"questions",input));
        assertEquals("",created.get("body").asText());
        String path="questions/"+created.get("id").asText();
        input.put("keepMediaIds",List.of());
        input.put("body","Today");
        assertEquals("Today",result(put(owner,path,input)).get("body").asText());
        input.put("body","   ");
        assertEquals("",result(put(owner,path,input)).get("body").asText());
        input.put("body","x".repeat(10001));
        put(owner,path,input).andExpect(status().isBadRequest());
    }

    @Test void legacyVotesAndLikes() throws Exception {
        var user=register("likes");
        var q=new Question();
        var a=new Answer();
        q.answers.add(a);
        q.votes.put(uid(user),-1);
        a.votes.put("legacy",-1);
        assertEquals(0,q.getScore());
        assertEquals(0,a.getScore());
        db.save(q);
        var path="questions/"+q.id+"/vote/";
        send(user,path+q.id+"/1",Map.of()).andExpect(status().isOk());
        assertEquals(1,db.findById(q.id,Question.class).getScore());
        send(user,path+q.id+"/1",Map.of()).andExpect(status().isOk());
        assertEquals(0,db.findById(q.id,Question.class).getScore());
        send(user,path+a.id+"/1",Map.of()).andExpect(status().isOk());
        assertEquals(1,db.findById(q.id,Question.class).answer(a.id).getScore());
        send(user,path+a.id+"/-1",Map.of()).andExpect(status().isOk());
        assertFalse(db.findById(q.id,Question.class).answer(a.id).votes.containsKey(uid(user)));
        send(user,path+a.id+"/2",Map.of()).andExpect(status().isBadRequest());
        db.remove(q);
    }

    @Test void privateRoomPermissionsAndHistory() throws Exception {
        var owner=register("room-owner");
        var friend=register("room-friend");
        var outsider=register("room-other");
        String friendId=uid(friend);
        String ownerId=uid(owner);
        send(owner,"friends/requests/"+friendId,Map.of()).andExpect(status().isOk());
        var pending=result(mvc.perform(get("/api/state").cookie(friend))).at("/friendRequests/0/id").asText();
        send(friend,"friends/requests/"+pending+"/accept",Map.of()).andExpect(status().isOk());
        var group=result(send(owner,"groups",Map.of("name","Private room","members",List.of(friendId))));
        String path="groups/"+group.get("id").asText();
        String url="/api/"+path;
        mvc.perform(get(url+"/chat").cookie(guestSession())).andExpect(status().isUnauthorized());
        mvc.perform(get(url+"/chat").cookie(outsider)).andExpect(status().isNotFound());
        send(outsider,path+"/posts",Map.of("body","hidden")).andExpect(status().isNotFound());
        send(owner,path+"/chat",Map.of("body"," ")).andExpect(status().isBadRequest());
        String msg=result(send(owner,path+"/chat",Map.of("body","Private chat!"))).path("id").asText();
        var image=new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(4,4,1),"png",image);
        var part=new org.springframework.mock.web.MockMultipartFile("post","post.json","application/json","{}".getBytes());
        var photo=new org.springframework.mock.web.MockMultipartFile("files","photo.png","image/png",image.toByteArray());
        var entry=result(mvc.perform(multipart(url+"/chat").file(part).file(photo).cookie(friend).header("X-AskLocals","1")));
        String photoId=entry.path("id").asText();
        String mediaPath=url+"/media/"+photoId+"/"+entry.at("/media/0/id").asText();
        mvc.perform(get(mediaPath).cookie(outsider)).andExpect(status().isNotFound());
        mvc.perform(get(mediaPath).cookie(owner).header("Range","bytes=1-3")).andExpect(status().isPartialContent())
            .andExpect(header().string("Cache-Control","no-store"));
        assertEquals(photoId,result(mvc.perform(get(url+"/chat").cookie(owner))).at("/entries/0/id").asText());
        assertEquals(msg,result(mvc.perform(get(url+"/chat").param("before",photoId).cookie(friend))).at("/entries/0/id").asText());
        String post=result(send(friend,path+"/posts",Map.of("body","Our plan"))).path("id").asText();
        send(outsider,path+"/posts/"+post+"/comments",Map.of("body","No")).andExpect(status().isNotFound());
        send(owner,path+"/posts/"+msg+"/comments",Map.of("body","No")).andExpect(status().isNotFound());
        send(owner,path+"/posts/"+post+"/comments",Map.of("body","Yes")).andExpect(status().isOk());
        assertEquals("Yes",result(mvc.perform(get(url+"/posts/"+post).cookie(friend))).at("/comments/0/body").asText());
        var state=result(mvc.perform(get("/api/state").cookie(friend)));
        assertEquals("comment",state.at("/groups/0/lastPost/kind").asText());
        assertFalse(state.toString().contains("Private chat!"));
        assertTrue(result(mvc.perform(get("/api/state").cookie(outsider))).get("groups").isEmpty());
        mvc.perform(delete(url).cookie(friend).header("X-AskLocals","1")).andExpect(status().isForbidden());
        send(friend,path+"/members/"+ownerId+"/remove",Map.of()).andExpect(status().isForbidden());
        send(owner,path+"/members/"+ownerId+"/remove",Map.of()).andExpect(status().isConflict());
        send(owner,path+"/members/"+friendId+"/remove",Map.of()).andExpect(status().isOk());
        mvc.perform(get(mediaPath).cookie(friend)).andExpect(status().isNotFound());
        mvc.perform(get(url+"/posts/"+post).cookie(friend)).andExpect(status().isNotFound());
        send(owner,path+"/members/"+uid(outsider)+"/add",Map.of()).andExpect(status().isForbidden());
        send(owner,path+"/members/"+friendId+"/add",Map.of()).andExpect(status().isOk());
        send(owner,path+"/members/"+friendId+"/transfer",Map.of()).andExpect(status().isOk());
        send(owner,path+"/members/"+ownerId+"/remove",Map.of()).andExpect(status().isOk());
        mvc.perform(get(url+"/chat").cookie(owner)).andExpect(status().isNotFound());
        mvc.perform(delete(url).cookie(friend).header("X-AskLocals","1")).andExpect(status().isOk());
        mvc.perform(get(mediaPath).cookie(friend)).andExpect(status().isNotFound());
        assertNull(db.findById(msg,GroupEntry.class));
        assertNull(db.getCollection("media.files").find(new org.bson.Document("_id",
            new org.bson.types.ObjectId(entry.at("/media/0/id").asText()))).first());
    }
}
