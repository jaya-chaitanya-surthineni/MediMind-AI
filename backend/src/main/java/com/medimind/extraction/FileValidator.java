package com.medimind.extraction;

import com.medimind.exception.ApiException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Set;

/** Validates uploads by size, extension AND file signature (magic bytes), not just the declared content type. */
public final class FileValidator {
    public static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final Set<String> EXT = Set.of("pdf", "jpg", "jpeg", "png");

    public record Checked(byte[] bytes, String ext, String contentType, String safeName) {}

    private FileValidator() {}

    public static Checked validate(MultipartFile f) throws IOException {
        if (f == null || f.isEmpty()) throw new ApiException.BadRequest("Please choose a file to upload.");
        if (f.getSize() > MAX_BYTES) throw new ApiException.BadRequest("File is larger than 10 MB.");
        String original = f.getOriginalFilename() == null ? "" : f.getOriginalFilename();
        int dot = original.lastIndexOf('.');
        String ext = dot < 0 ? "" : original.substring(dot + 1).toLowerCase();
        if (!EXT.contains(ext)) throw new ApiException.BadRequest("Only PDF, JPG, JPEG and PNG files are supported.");
        byte[] b = f.getBytes();
        boolean ok = switch (ext) {
            case "pdf" -> startsWith(b, '%', 'P', 'D', 'F');
            case "png" -> startsWith(b, 0x89, 'P', 'N', 'G');
            default -> startsWith(b, 0xFF, 0xD8, 0xFF);
        };
        if (!ok) throw new ApiException.BadRequest("The file content does not match its extension.");
        String type = ext.equals("pdf") ? "application/pdf" : ext.equals("png") ? "image/png" : "image/jpeg";
        String safe = original.replaceAll("[\\p{Cntrl}/\\\\]", "_");
        return new Checked(b, ext, type, safe.length() > 200 ? safe.substring(safe.length() - 200) : safe);
    }

    private static boolean startsWith(byte[] b, int... sig) {
        if (b.length < sig.length) return false;
        for (int i = 0; i < sig.length; i++) if ((b[i] & 0xFF) != sig[i]) return false;
        return true;
    }
}
