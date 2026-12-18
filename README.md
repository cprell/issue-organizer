# issue-organizer

Built with Claude in two days to get some more experience with agentic workflows. 
I setup the respository manually. After that, everything else was done via Claude. Most of the work was done with the feature-step skill, which gave me a lot of control in how and what should be built. 

## Requirements

- e.g Docker Desktop
- Java
- Node

## Getting started

```sh
docker compose up -d                      # Postgres (user/password/db: tickets)
cd backend && ./mvnw spring-boot:run      # API on :8080, Swagger UI at /swagger-ui.html
cd frontend && npm install && npm start   # UI on http://localhost:4200
```

## Screenshots

![alt text](image.png)

![alt text](image-1.png)

![alt text](image-2.png)