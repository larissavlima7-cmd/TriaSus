# --- Build ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q -DskipTests package

# --- Runtime ---
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Datas gravadas no horário de Brasília (o servidor usa UTC por padrão).
ENV TZ=America/Sao_Paulo

# Variáveis esperadas no servidor:
#   JWT_SECRET            (obrigatória, mínimo 32 caracteres)
#   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
#   APP_CORS_ALLOWED_ORIGIN  (URL do painel web, ex.: https://triasus.vercel.app)
#   PORT                  (a hospedagem define; padrão 8081)
EXPOSE 8081
ENTRYPOINT ["sh", "-c", "exec java -jar app.jar \
  --server.port=${PORT:-8081} \
  --spring.datasource.url=jdbc:postgresql://${DB_HOST}:${DB_PORT:-5432}/${DB_NAME} \
  --spring.datasource.username=${DB_USER} \
  --spring.datasource.password=${DB_PASSWORD}"]
