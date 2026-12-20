FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml ./
COPY src ./src
RUN mvn -B -ntp package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=build /build/target/asklocals.jar app.jar
USER 10001:10001
ENV SPRING_PROFILES_ACTIVE=hosted
EXPOSE 10000
ENTRYPOINT ["java","-XX:MaxRAMPercentage=52","-XX:+ExitOnOutOfMemoryError","-jar","app.jar"]
