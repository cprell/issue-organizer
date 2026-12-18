package de.chrisp.backend.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.chrisp.backend.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

/**
 * springdoc builds the API description from the controllers at runtime. The whole app runs here
 * (with a Testcontainers Postgres), so the test sees what /swagger-ui.html shows.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class OpenApiDocsTest {

	@Autowired
	private MockMvc mvc;

	@Test
	void describesTheEndpointsOfEveryFeature() throws Exception {
		mvc.perform(get("/v3/api-docs"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.info.title").value("gamedev-organizer API"))
				.andExpect(jsonPath("$.paths['/api/boards/{boardId}/columns'].get").exists())
				.andExpect(jsonPath("$.paths['/api/tickets/{ticketId}'].patch").exists())
				.andExpect(jsonPath("$.paths['/api/images/{imageId}'].get").exists())
				// The upload is described as a multipart form with a file field.
				.andExpect(jsonPath("$.paths['/api/boards/{boardId}/images'].post.requestBody"
						+ ".content['multipart/form-data'].schema.properties.file.format")
						.value("binary"));
	}

	@Test
	void servesTheSwaggerUi() throws Exception {
		mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
	}
}
