
# Stage 1: Build Spring Boot application
FROM maven:3.9.9-eclipse-temurin-17 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN mvn -B -DskipTests package

# Stage 2: Run application
FROM eclipse-temurin:17-jre

WORKDIR /app

COPY --from=build /app/target /app/target

RUN set -eux; \
    JAR=$(find /app/target -maxdepth 1 -type f -name '*.jar' ! -name '*.original' | head -n 1); \
    test -n "$JAR"; \
    cp "$JAR" /app/app.jar

EXPOSE 8080

CMD ["java", "-jar", "/app/app.jar"]
