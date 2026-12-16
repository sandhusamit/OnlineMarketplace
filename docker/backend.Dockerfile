# syntax=docker/dockerfile:1
#
# One image for the whole backend: the Eureka discovery server, marketplace-service
# (MS1) and marketplace-gateway (MS2) run side by side in a single container.
# Build from the repository root:  docker build -f docker/backend.Dockerfile .

# Each app builds in its own stage, so Docker builds them in parallel and only
# rebuilds the one whose sources changed. The Maven cache is shared between builds.
FROM eclipse-temurin:21-jdk AS discovery
WORKDIR /build
COPY discovery-server .
RUN --mount=type=cache,target=/root/.m2 sh mvnw -q -B package -DskipTests && cp target/*.jar /app.jar

FROM eclipse-temurin:21-jdk AS service
WORKDIR /build
COPY marketplace-service .
RUN --mount=type=cache,target=/root/.m2 sh mvnw -q -B package -DskipTests && cp target/*.jar /app.jar

FROM eclipse-temurin:21-jdk AS gateway
WORKDIR /build
COPY marketplace-gateway .
RUN --mount=type=cache,target=/root/.m2 sh mvnw -q -B package -DskipTests && cp target/*.jar /app.jar

FROM eclipse-temurin:21-jre
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=discovery /app.jar discovery-server.jar
COPY --from=service /app.jar marketplace-service.jar
COPY --from=gateway /app.jar marketplace-gateway.jar
COPY docker/start-backend.sh start-backend.sh
RUN chmod +x start-backend.sh

# Everything talks over localhost inside the container. Three JVMs share the
# container's memory, so each is capped at a quarter of it.
ENV EUREKA_DEFAULT_ZONE=http://localhost:8761/eureka/ \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=25"

# 8761 Eureka dashboard, 8081 marketplace-service (Thymeleaf pages, sign-in), 8080 API gateway
EXPOSE 8761 8081 8080

HEALTHCHECK --interval=5s --timeout=5s --start-period=60s --retries=20 \
    CMD curl -fs http://localhost:8080/api/health > /dev/null || exit 1

ENTRYPOINT ["/app/start-backend.sh"]
