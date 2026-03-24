# # LogicLoop Judge - Java Execution Environment
# FROM openjdk:17-alpine

# # Set working directory
# WORKDIR /sandbox

# # Create non-root user for security
# RUN adduser -D -u 1000 runner

# # Switch to non-root user
# USER runner

# # Default command (overridden at runtime)
# CMD ["sh", "-c", "javac Main.java && java Main"]
FROM eclipse-temurin:17

RUN useradd -m runner
USER runner

WORKDIR /sandbox