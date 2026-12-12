# Compila con Maven y corre solo el JAR en una imagen ligera (Java 21).
FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src src
RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd -r -u 1001 sincruce
COPY --from=build /app/target/*.jar app.jar
USER sincruce
# Poca memoria: los planes gratuitos dan ~512 MB
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k"
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
