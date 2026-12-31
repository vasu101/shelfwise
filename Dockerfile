FROM node:26-alpine AS web-build
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-25 AS backend-build
WORKDIR /app
COPY backend/pom.xml ./
COPY backend/.mvn/ .mvn/
COPY backend/mvnw ./mvnw
RUN ./mvnw -q -DskipTests dependency:go-offline
COPY backend/src/ src/
COPY --from=web-build /web/dist/ src/main/resources/static/
RUN ./mvnw -q -DskipTests package

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --no-create-home shelfwise
COPY --from=backend-build /app/target/shelfwise-*.jar app.jar
USER shelfwise
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
