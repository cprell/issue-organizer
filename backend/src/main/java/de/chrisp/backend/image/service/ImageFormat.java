package de.chrisp.backend.image.service;

import java.util.Arrays;
import java.util.Optional;

/**
 * The image formats a ticket may contain, recognised by the file's first bytes ("magic numbers").
 * The file name and the content type the browser sends are not trusted: both are chosen by the
 * client. SVG is left out on purpose, since it can carry scripts.
 */
public enum ImageFormat {

	PNG("image/png") {
		@Override
		boolean matches(byte[] data) {
			return startsWith(data, 0, 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n');
		}
	},
	JPEG("image/jpeg") {
		@Override
		boolean matches(byte[] data) {
			return startsWith(data, 0, 0xFF, 0xD8, 0xFF);
		}
	},
	GIF("image/gif") {
		@Override
		boolean matches(byte[] data) {
			return startsWith(data, 0, 'G', 'I', 'F', '8', '7', 'a')
					|| startsWith(data, 0, 'G', 'I', 'F', '8', '9', 'a');
		}
	},
	WEBP("image/webp") {
		/** "RIFF", four bytes of length, then "WEBP". */
		@Override
		boolean matches(byte[] data) {
			return startsWith(data, 0, 'R', 'I', 'F', 'F') && startsWith(data, 8, 'W', 'E', 'B', 'P');
		}
	};

	private final String mimeType;

	ImageFormat(String mimeType) {
		this.mimeType = mimeType;
	}

	/** The MIME type the image is stored and served with, e.g. {@code image/png}. */
	public String mimeType() {
		return mimeType;
	}

	abstract boolean matches(byte[] data);

	/** The format of the bytes, or empty if they are none of the allowed formats. */
	public static Optional<ImageFormat> detect(byte[] data) {
		return Arrays.stream(values()).filter(format -> format.matches(data)).findFirst();
	}

	/**
	 * Whether {@code data} holds the given bytes from {@code offset} on. Takes ints, so values
	 * above 0x7F can be written as they appear in format specs (Java's byte is signed).
	 */
	private static boolean startsWith(byte[] data, int offset, int... expected) {
		if (data.length < offset + expected.length) {
			return false;
		}
		for (int i = 0; i < expected.length; i++) {
			if ((data[offset + i] & 0xFF) != expected[i]) {
				return false;
			}
		}
		return true;
	}
}
