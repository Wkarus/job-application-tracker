# Estágio 1: compila o projeto (imagem com Maven e JDK 21)
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
# Copia só o pom primeiro e baixa as dependências: essa camada fica em cache
# e não é refeita se só o código mudar.
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
# Gera o .jar. Os testes já rodam no GitHub Actions, então aqui pulamos.
RUN mvn -q package -DskipTests

# Estágio 2: imagem final, só com o Java para rodar (sem Maven)
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Ajustes de memória da JVM para planos pequenos (512 MB)
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]