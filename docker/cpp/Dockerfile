# # LogicLoop Judge - C++ Execution Environment
# FROM gcc:12-alpine

# # Set working directory
# WORKDIR /sandbox

# # Create non-root user for security
# RUN adduser -D -u 1000 runner

# # Switch to non-root user
# USER runner

# # Default command (overridden at runtime)
# CMD ["sh", "-c", "g++ -O2 -std=c++17 solution.cpp -o solution && ./solution"]
FROM gcc:12

RUN useradd -m runner
USER runner

WORKDIR /sandbox