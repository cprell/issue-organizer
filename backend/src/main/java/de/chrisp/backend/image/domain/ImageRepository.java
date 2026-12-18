package de.chrisp.backend.image.domain;

import org.springframework.data.jpa.repository.JpaRepository;

/** Saving and loading by id is all the image feature needs for now. */
public interface ImageRepository extends JpaRepository<Image, Long> {
}
