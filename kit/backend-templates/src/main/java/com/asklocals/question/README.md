# Sample module layout (question)
```
question/
  api/          QuestionController.java, dto/CreateQuestionRequest.java, dto/QuestionSummaryResponse.java
  application/  QuestionService.java (use cases, ownership checks, publishes QuestionCreatedEvent)
  domain/       Question.java (@Document("questions"), GeoJsonPoint location, @Version), QuestionStatus.java
  infra/        QuestionRepository.java, QuestionFeedQuery.java (MongoTemplate $geoNear + cursor)
```
DTO example:
```java
public record CreateQuestionRequest(
  @NotBlank @Size(min = 15, max = 150) String title,
  @NotBlank @Size(min = 20, max = 10000) String body,
  @Size(max = 5) List<@Pattern(regexp = "[a-z0-9-]{2,24}") String> tags,
  @NotNull @Valid GeoPoint location) {}

public record GeoPoint(@DecimalMin("-90") @DecimalMax("90") double lat,
                       @DecimalMin("-180") @DecimalMax("180") double lng) {}
```
Controller example:
```java
@RestController @RequestMapping("/api/v1/questions")
class QuestionController {
  private final QuestionService service;
  QuestionController(QuestionService service) { this.service = service; }

  @PostMapping
  ResponseEntity<QuestionSummaryResponse> create(@Valid @RequestBody CreateQuestionRequest req, @AuthenticationPrincipal Jwt jwt) {
    var q = service.create(jwt.getSubject(), req);
    return ResponseEntity.created(URI.create("/api/v1/questions/" + q.id())).body(q);
  }
}
```
