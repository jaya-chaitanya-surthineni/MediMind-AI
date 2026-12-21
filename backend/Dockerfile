FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:17-jre
# Tesseract OCR for scanned documents and images
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng libtesseract-dev \
    && rm -rf /var/lib/apt/lists/*
ENV TESSDATA_PATH=/usr/share/tesseract-ocr/5/tessdata
WORKDIR /app
RUN useradd -r -u 1001 medimind && mkdir -p /data/uploads && chown -R medimind /data
COPY --from=build /app/target/medimind-backend-1.0.0.jar app.jar
USER medimind
ENV STORAGE_DIR=/data/uploads
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
