package dev.dex.tracker;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.graphics.BitmapFactory;
import java.io.InputStream;
import org.json.JSONArray;
import org.json.JSONObject;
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

    JSONObject run(Context context, Uri uri, Consumer<String> progress) throws Exception {
        String type = context.getContentResolver().getType(uri);
        if (type != null && type.startsWith("image/")) {
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inJustDecodeBounds = true;
            opts.inSampleSize = 1;
            try (InputStream in = context.getContentResolver().openInputStream(uri)) {
                BitmapFactory.decodeStream(in, null, opts);
            }
            if (opts.outWidth <= 0 || opts.outHeight <= 0) throw new IllegalArgumentException();
            while ((long)(opts.outWidth / opts.inSampleSize) * (opts.outHeight / opts.inSampleSize) > 9000000)
                opts.inSampleSize *= 2;
            opts.inJustDecodeBounds = false;
            try (InputStream in = context.getContentResolver().openInputStream(uri);
                 TextRecognizer reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)) {
                Bitmap frame = BitmapFactory.decodeStream(in, null, opts);
                if (frame == null) throw new IllegalArgumentException();
                try { analyze(frame, reader, 0); } finally { frame.recycle(); }
            }
            return report(1, 0, 0, false);
        }
        MediaMetadataRetriever decoder = new MediaMetadataRetriever();
        int samples = 0, duplicates = 0, skipped = 0, attempts = 0, extra = 0;
        long previousMs = -1;
        int[] previous = null;
        try (TextRecognizer reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)) {
            decoder.setDataSource(context, uri);
            long duration = Long.parseLong(decoder.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));
            int width = Integer.parseInt(decoder.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH));
            int height = Integer.parseInt(decoder.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT));
            if (duration <= 0 || width <= 0 || height <= 0 || (long)width * height > 9000000)
                throw new IllegalArgumentException();
            long step = ScanRules.stepMs(duration);
            for (long tick = 0; tick < duration - 1 + step && !cancelled; tick += step) {
                // Always inspect the final position, even on a short flick.
                long ms = Math.min(tick, duration - 1);
                progress.accept("Scanning " + (ms * 100 / duration) + "% · " + results.size() + " IDs");
                Bitmap frame = decode(decoder, ms * 1000, width, height);
                if (frame == null) { skipped++; continue; }
                try {
                    int[] current = signature(frame);
                    boolean duplicate = ScanRules.duplicate(previous, current);
                    if (duplicate) {
                        duplicates++;
                    } else {
                        analyze(frame, reader, ms);
                        samples++;
                        if (!cancelled && ScanRules.retryBetween(previousMs, ms, step, attempts,
                                weakAt(previousMs, ms), previous, current)) {
                            attempts++;
                            long midpoint = previousMs + (ms - previousMs) / 2;
                            Bitmap middle = decode(decoder, midpoint * 1000, width, height);
                            if (middle == null) skipped++;
                            else try {
                                if (ScanRules.distinctMidpoint(previous, signature(middle), current)) {
                                    analyze(middle, reader, midpoint);
                                    samples++;
                                    extra++;
                                } else duplicates++;
                            } finally {
                                middle.recycle();
                            }
                        }
                        previous = current;
                    }
                    previousMs = ms;
                } finally {
                    frame.recycle();
                }
            }
        } finally {
            decoder.release();
        }
        return report(samples, duplicates, skipped, true).put("extra", extra);
    }

    private boolean weakAt(long previous, long current) {
        for (ScanRules.Evidence evidence : results.values()) {
            if (evidence.clearSamples() < 2 &&
                    (evidence.firstMs() == previous || evidence.firstMs() == current)) return true;
        }
        return false;
    }

    private void analyze(Bitmap frame, TextRecognizer reader, long ms) throws Exception {
        if (isAquaGrid(frame)) inspectAqua(frame, reader, ms);
        else inspect(frame, Tasks.await(reader.process(InputImage.fromBitmap(frame, 0))), ms);
    }

    private JSONObject report(int analyzed, int duplicates, int skipped, boolean video) throws org.json.JSONException {
        JSONArray entries = new JSONArray();
        for (Map.Entry<Integer, ScanRules.Evidence> item : results.entrySet()) {
            ScanRules.Evidence e = item.getValue();
            entries.put(new JSONObject().put("dex_id",item.getKey()).put("status",e.status())
                    .put("clear",e.clearSamples()).put("review",e.needsReview(video))
                    .put("samples",e.samples()).put("ms",e.firstMs()));
        }
        return new JSONObject().put("entries", entries).put("analyzed", analyzed)
                .put("duplicates", duplicates).put("skipped", skipped);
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

    private static final class Label {
        final int id, column, y, center;

        Label(int id, int column, int y, int center) {
            this.id = id;
            this.column = column;
            this.y = y;
            this.center = center;
        }
    }

    private static boolean isAquaGrid(Bitmap frame) {
        int background = 0;
        for (int y = 2; y < 8; y++)
            for (int x = 1; x < 10; x++)
                if (ScanRules.aqua(frame.getPixel(frame.getWidth()*x/10, frame.getHeight()*y/10))) background++;
        return background > 22;
    }

    // Isolate dark teal digits so artwork and buttons do not merge with the OCR labels.
    private static Bitmap digitMask(Bitmap frame) {
        int w = frame.getWidth(), h = frame.getHeight();
        Bitmap mask = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        int[] row = new int[w];
        for (int y = 0; y < h; y++) {
            frame.getPixels(row, 0, w, 0, y, w, 1);
            for (int x = 0; x < w; x++) {
                int r = row[x] >> 16 & 255, g = row[x] >> 8 & 255, b = row[x] & 255;
                row[x] = g < 171 && g > 85 && g - r > 37 && Math.abs(b-g) < 32 ? 0xff000000 : 0xffffffff;
            }
            mask.setPixels(row, 0, w, 0, y, w, 1);
        }
        return mask;
    }

    private void inspectAqua(Bitmap frame, TextRecognizer reader, long ms) throws Exception {
        int w = frame.getWidth(), h = frame.getHeight(), pitch = Math.round(w * .233f);
        if (pitch < 60 || h <= w) return;
        Bitmap mask = digitMask(frame);
        Text text;
        try {
            text = Tasks.await(reader.process(InputImage.fromBitmap(mask, 0)));
        } finally {
            mask.recycle();
        }
        ArrayList<Label> labels = new ArrayList<>();
        for (Text.TextBlock block : text.getTextBlocks())
            for (Text.Line line : block.getLines())
                for (Text.Element word : line.getElements()) {
                    Rect box = word.getBoundingBox();
                    int id = ScanRules.number(word.getText());
                    if (box == null || id == 0 || box.width() > .62*pitch) continue;
                    int column = box.centerX() * 4 / w;
                    int center = (w - 3*pitch)/2 + column*pitch;
                    if (column >= 0 && column < 4 && Math.abs(box.centerX() - center) < .11*pitch)
                        labels.add(new Label(id, column, box.centerY(), center));
                }
        int side = (int)(pitch * .78);
        int[] pixels = new int[side*side];
        for (Label a : labels) {
            int y = a.y;
            boolean paired = false, raised = false;
            for (Label b : labels) {
                if (!ScanRules.rowMate(a.id,a.column,y,b.id,b.column,b.y,pitch)) continue;
                paired = true;
                if (b.y - y > pitch * .3) raised = true;
            }
            // Exclude the region header and bottom view controls.
            if (!paired || y > h * .82 || y - pitch < h * .10) continue;
            int x = a.center - side/2;
            ScanRules.State state;
            if (raised) {
                state = ScanRules.State.UNSEEN;
            } else {
                frame.getPixels(pixels,0,side,x,y-side-pitch/7,side,side);
                state = ScanRules.aquaSprite(pixels);
            }
            results.computeIfAbsent(a.id,k -> new ScanRules.Evidence()).observe(state, ms);
        }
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
