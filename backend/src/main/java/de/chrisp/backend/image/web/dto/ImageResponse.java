package de.chrisp.backend.image.web.dto;

import de.chrisp.backend.image.domain.Image;

/** An uploaded image as the API returns it: its id and the URL to put into the Markdown. */
public record ImageResponse(long id, String url) {

	public static ImageResponse from(Image image) {
		return new ImageResponse(image.getId(), urlOf(image.getId()));
	}

	/** Relative, so it works behind the dev proxy and on any host. */
	public static String urlOf(long imageId) {
		return "/api/images/" + imageId;
	}
}
