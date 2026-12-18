package de.chrisp.backend.web;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * The title of the API description; springdoc finds the endpoints by itself. Browse them at
 * http://localhost:8080/swagger-ui.html, the raw OpenAPI JSON is at /v3/api-docs.
 */
@Configuration
public class OpenApiConfig {

	@Bean
	OpenAPI apiInfo() {
		return new OpenAPI().info(new Info()
				.title("gamedev-organizer API")
				.description("Board, columns, ticket types, tickets and images. Errors are RFC 9457"
						+ " problem details (application/problem+json).")
				.version("v1"));
	}
}
