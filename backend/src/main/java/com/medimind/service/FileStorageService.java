package com.medimind.service;

import com.medimind.config.AppProperties;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.FileSystemUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

/** Stores uploads outside the web root under <root>/<userId>/<random-uuid>.<ext>. File names never come from the user. */
@Service
public class FileStorageService {
    private final Path root;

    public FileStorageService(AppProperties props) {
        this.root = Path.of(props.getStorageDir()).toAbsolutePath().normalize();
    }

    public String save(Long userId, byte[] data, String ext) throws IOException {
        Path dir = userDir(userId);
        Files.createDirectories(dir);
        String name = UUID.randomUUID() + "." + ext;
        Files.write(dir.resolve(name), data);
        return name;
    }

    public Resource load(Long userId, String storedName) {
        Path p = userDir(userId).resolve(storedName).normalize();
        if (!p.startsWith(userDir(userId)) || !Files.isRegularFile(p)) return null;
        return new FileSystemResource(p);
    }

    public void delete(Long userId, String storedName) {
        if (storedName == null) return;
        try {
            Path p = userDir(userId).resolve(storedName).normalize();
            if (p.startsWith(userDir(userId))) Files.deleteIfExists(p);
        } catch (IOException ignored) { /* best effort */ }
    }

    public void deleteAll(Long userId) {
        try { FileSystemUtils.deleteRecursively(userDir(userId)); } catch (IOException ignored) { /* best effort */ }
    }

    private Path userDir(Long userId) { return root.resolve(String.valueOf(userId)).normalize(); }
}
