package de.chrisp.backend;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Starts a throwaway Postgres in Docker for tests that {@code @Import} this class.
 * {@code @ServiceConnection} points Spring's datasource at it, replacing the URL from
 * application.yaml. Flyway then migrates the empty database, as in production.
 */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

	@Bean
	@ServiceConnection
	PostgreSQLContainer postgresContainer() {
		// Same version as compose.yaml, so tests run against what the app uses.
		return new PostgreSQLContainer("postgres:17");
	}
}
