# LogicLoop Judge - Python Execution Environment
FROM python:3.11-alpine

# Set working directory
WORKDIR /sandbox

# Create non-root user for security
RUN adduser -D -u 1000 runner

# Switch to non-root user
USER runner

# Default command (overridden at runtime)
CMD ["python3", "solution.py"]
