package dev.dex.tracker;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import java.util.ArrayList;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Consumer;

final class VideoScan {
    private final Map<Integer, ScanRules.Evidence> results = new TreeMap<>();
    volatile boolean cancelled;

    String run(Context context, Uri uri, Consumer<String> progress) throws Exception {
        MediaMetadataRetriever decoder = new MediaMetadataRetriever();
        int samples = 0, duplicates = 0, skipped = 0;
        int[] previous = null;
        try (TextRecognizer reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)) {
            decoder.setDataSource(context, uri);
            long duration = Long.parseLong(decoder.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));
            int width = Integer.parseInt(decoder.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH));
            int height = Integer.parseInt(decoder.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT));
            if (duration <= 0 || width <= 0 || height <= 0 || (long)width * height > 9000000)
                return "Choose a video up to 9 megapixels per frame.";
            long step = Math.max(500, (duration + 599) / 600);
            for (long ms = 0; ms < duration && !cancelled; ms += step) {
                progress.accept("Scanning " + (ms * 100 / duration) + "% · " + results.size() + " IDs");
                Bitmap frame = decode(decoder, ms * 1000, width, height);
                if (frame == null) { skipped++; continue; }
                try {
                    int[] current = signature(frame);
                    if (ScanRules.duplicate(previous, current)) { duplicates++; continue; }
                    previous = current;
                    Text text = Tasks.await(reader.process(InputImage.fromBitmap(frame, 0)));
                    inspect(frame, text, ms);
                    samples++;
                } finally {
                    frame.recycle();
                }
            }
        } finally {
            decoder.release();
        }
        StringBuilder report = new StringBuilder("Estimates only. Nothing saved.\n")
                .append(samples).append(" analyzed · ").append(duplicates).append(" duplicates · ")
                .append(skipped).append(" unreadable\n\n");
        if (results.isEmpty()) report.append("No matching rows. Try a slower recording with three columns and numbers below sprites.");
        results.forEach((id, evidence) -> report.append(evidence.summary(id)).append('\n'));
        return report.toString();
    }

    private static Bitmap decode(MediaMetadataRetriever decoder, long us, int w, int h) {
        if (Build.VERSION.SDK_INT >= 27) {
            float scale = Math.min(1f, 1080f / Math.min(w,h));
            return decoder.getScaledFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST,
                    Math.max(1,Math.round(w*scale)), Math.max(1,Math.round(h*scale)));
        }
        return decoder.getFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST);
    }

    private static int[] signature(Bitmap frame) {
        Bitmap small = Bitmap.createScaledBitmap(frame, 48, 80, true);
        int[] values = new int[48 * 80];
        small.getPixels(values,0,48,0,0,48,80);
        if (small != frame) small.recycle();
        for (int i = 0; i < values.length; i++) {
            int p = values[i];
            values[i] = ((p >> 16 & 255) + 2 * (p >> 8 & 255) + (p & 255)) / 4;
        }
        return values;
    }

    private void inspect(Bitmap frame, Text text, long ms) {
        int pitch = frame.getWidth() / 3;
        if (pitch < 60 || frame.getHeight() <= frame.getWidth()) return;
        ArrayList<int[]> labels = new ArrayList<>();
        for (Text.TextBlock block : text.getTextBlocks())
            for (Text.Line line : block.getLines())
                for (Text.Element word : line.getElements()) {
                    Rect box = word.getBoundingBox();
                    int id = ScanRules.number(word.getText());
                    if (id > 0 && box != null && box.width() < pitch * .8)
                        labels.add(new int[]{id, box.centerX(), box.centerY()});
                }
        int side = pitch * 3 / 4;
        int[] pixels = new int[side * side];
        Map<Integer,ScanRules.State> observations = new TreeMap<>();
        for (int[] a : labels) {
            boolean paired = false;
            for (int[] b : labels)
                if (ScanRules.adjacent(a[0],a[1],a[2],b[0],b[1],b[2],pitch)) { paired = true; break; }
            int x = a[1] - side / 2, y = a[2] - pitch / 7 - side;
            if (!paired || x < 0 || y < 0 || x + side > frame.getWidth() || y + side > frame.getHeight()) continue;
            frame.getPixels(pixels,0,side,x,y,side,side);
            observations.merge(a[0], ScanRules.classify(pixels), (old, next) -> ScanRules.State.UNKNOWN);
        }
        observations.forEach((id,state) -> results.computeIfAbsent(id,k -> new ScanRules.Evidence()).observe(state, ms));
    }
}
