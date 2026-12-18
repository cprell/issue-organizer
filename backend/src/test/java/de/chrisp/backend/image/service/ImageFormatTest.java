package de.chrisp.backend.image.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class ImageFormatTest {

	static final byte[] PNG = bytes(0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 0, 0);
	static final byte[] JPEG = bytes(0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10);
	static final byte[] GIF = "GIF89a....".getBytes(StandardCharsets.US_ASCII);
	static final byte[] WEBP = "RIFF\0\0\0\0WEBPVP8 ".getBytes(StandardCharsets.US_ASCII);

	@Test
	void recognisesTheAllowedFormatsByTheirFirstBytes() {
		assertThat(ImageFormat.detect(PNG)).contains(ImageFormat.PNG);
		assertThat(ImageFormat.detect(JPEG)).contains(ImageFormat.JPEG);
		assertThat(ImageFormat.detect(GIF)).contains(ImageFormat.GIF);
		assertThat(ImageFormat.detect("GIF87a".getBytes(StandardCharsets.US_ASCII)))
				.contains(ImageFormat.GIF);
		assertThat(ImageFormat.detect(WEBP)).contains(ImageFormat.WEBP);
	}

	@Test
	void givesTheMimeTypeToServeTheImageWith() {
		assertThat(ImageFormat.PNG.mimeType()).isEqualTo("image/png");
		assertThat(ImageFormat.WEBP.mimeType()).isEqualTo("image/webp");
	}

	@Test
	void refusesOtherFilesEvenWhenTheyLookLikeImages() {
		// SVG is text and can carry scripts; a RIFF file can also be a WAV sound.
		assertThat(ImageFormat.detect("<svg xmlns=\"http://www.w3.org/2000/svg\">"
				.getBytes(StandardCharsets.UTF_8))).isEmpty();
		assertThat(ImageFormat.detect("RIFF\0\0\0\0WAVEfmt ".getBytes(StandardCharsets.US_ASCII)))
				.isEmpty();
		assertThat(ImageFormat.detect("%PDF-1.7".getBytes(StandardCharsets.US_ASCII))).isEmpty();
	}

	@Test
	void refusesFilesTooShortToTell() {
		assertThat(ImageFormat.detect(new byte[0])).isEmpty();
		assertThat(ImageFormat.detect(bytes(0x89, 'P', 'N'))).isEmpty();
		assertThat(ImageFormat.detect("RIFF".getBytes(StandardCharsets.US_ASCII))).isEmpty();
	}

	/** Writes bytes as ints, so values above 0x7F need no cast. */
	static byte[] bytes(int... values) {
		byte[] result = new byte[values.length];
		for (int i = 0; i < values.length; i++) {
			result[i] = (byte) values[i];
		}
		return result;
	}
}
