package com.medimind.extraction;

import com.medimind.config.AppProperties;
import com.medimind.exception.ApiException;
import net.sourceforge.tess4j.ITesseract;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** PDFBox for text PDFs; Tesseract OCR for images and scanned PDFs (no text layer). */
@Service
public class TextExtractionService {
    private static final int MIN_TEXT_CHARS = 30;
    private final AppProperties props;

    public TextExtractionService(AppProperties props) {
        this.props = props;
    }

    public record ExtractionResult(List<String> pages, String method) {}

    public ExtractionResult extract(byte[] data, String ext) throws IOException, TesseractException {
        if (ext.equals("pdf")) return extractPdf(data);
        BufferedImage img = ImageIO.read(new ByteArrayInputStream(data));
        if (img == null) throw new ApiException.BadRequest("The image could not be read.");
        return finish(List.of(ocr(img)), "OCR");
    }

    private ExtractionResult extractPdf(byte[] data) throws IOException, TesseractException {
        try (PDDocument doc = Loader.loadPDF(data)) {
            int n = doc.getNumberOfPages();
            List<String> pages = new ArrayList<>();
            PDFTextStripper stripper = new PDFTextStripper();
            int total = 0;
            for (int i = 1; i <= n; i++) {
                stripper.setStartPage(i);
                stripper.setEndPage(i);
                String t = stripper.getText(doc);
                pages.add(t);
                total += t.strip().length();
            }
            if (total >= MIN_TEXT_CHARS) return finish(pages, "PDF_TEXT");
            // scanned PDF: render each page and OCR it
            PDFRenderer renderer = new PDFRenderer(doc);
            List<String> ocrPages = new ArrayList<>();
            for (int i = 0; i < n; i++) ocrPages.add(ocr(renderer.renderImageWithDPI(i, 200)));
            return finish(ocrPages, "OCR");
        }
    }

    private String ocr(BufferedImage img) throws TesseractException {
        ITesseract t = new Tesseract();
        if (props.getTesseract().getDataPath() != null && !props.getTesseract().getDataPath().isBlank()) t.setDatapath(props.getTesseract().getDataPath());
        t.setLanguage(props.getTesseract().getLanguage());
        return t.doOCR(img);
    }

    private ExtractionResult finish(List<String> pages, String method) {
        int total = pages.stream().mapToInt(p -> p.strip().length()).sum();
        if (total < 5) throw new ApiException.BadRequest("No readable text was found in this document. Try a clearer scan or a text-based PDF.");
        return new ExtractionResult(pages, method);
    }
}
