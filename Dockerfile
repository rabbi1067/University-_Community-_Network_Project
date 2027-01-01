# Root Dockerfile for Render (when Root Directory is left blank / repo root)
# Stage 1: Build Spring Boot backend with Java 25 LTS
FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /app

COPY backend/pom.xml .
COPY backend/src ./src

# Install Maven in build stage if mvnw is not yet generated
RUN apk add --no-cache maven && mvn -B -DskipTests clean package

# Stage 2: Minimal non-root runtime image
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app

RUN addgroup -S ucn && adduser -S ucn -G ucn
USER ucn

COPY --from=build /app/target/*.jar app.jar

ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["java", "-Xms64m", "-Xmx220m", "-XX:MaxMetaspaceSize=160m", "-XX:ReservedCodeCacheSize=32m", "-XX:MaxDirectMemorySize=16m", "-Xss256k", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-XX:+ExitOnOutOfMemoryError", "-Djava.security.egd=file:/dev/./urandom", "-jar", "/app/app.jar"]
