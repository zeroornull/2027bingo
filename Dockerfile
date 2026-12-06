FROM node:22-alpine AS ui
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM maven:3.9.9-eclipse-temurin-21 AS jar
WORKDIR /src
COPY pom.xml ./
COPY src/main/java ./src/main/java
RUN mvn -q -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
ENV PORT=2027
ENV BINGO_DATA=/data/cards.json
ENV BINGO_STATIC=/app/dist
COPY --from=ui /src/dist ./dist
COPY --from=jar /src/target/2027-bingo.jar ./2027-bingo.jar
EXPOSE 2027
CMD ["java", "-jar", "/app/2027-bingo.jar"]
