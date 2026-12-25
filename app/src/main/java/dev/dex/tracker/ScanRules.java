package dev.dex.tracker;

import java.util.Locale;

/** Separate rules for light three-column and aqua four-column grids. */
final class ScanRules {
    enum State { CAUGHT, SEEN_ONLY, UNSEEN, UNKNOWN }

    static int number(String text) {
        if (!text.matches("#?[0-9]{3,4}")) return 0;
        int id = Integer.parseInt(text.replace("#", ""));
        return id <= 1025 ? id : 0;
    }

    // Bound OCR work on long recordings while sampling short scrolls at 5 fps.
    static long stepMs(long duration) {
        return Math.max(200, (duration + 1199) / 1200);
    }

    // Only retry between neighboring samples. A duplicate endpoint adds no evidence.
    static boolean retryBetween(long previous, long current, long step, int attempts,
                                boolean weak, int[] left, int[] right) {
        long gap = current - previous;
        return weak && previous >= 0 && gap >= 100 && gap <= step && attempts < 120
                && !duplicate(left, right);
    }

    static boolean distinctMidpoint(int[] left, int[] middle, int[] right) {
        return !duplicate(left, middle) && !duplicate(right, middle);
    }

    static boolean adjacent(int id, int x, int y, int other, int ox, int oy, int pitch) {
        return (Math.abs(other - id) == 1 || Math.abs(other - id) == 2) && Math.abs(oy - y) < pitch / 8
                && Math.abs((ox - x) - (other - id) * pitch) < pitch / 4;
    }

    static boolean aqua(int pixel) {
        int r = pixel >> 16 & 255, g = pixel >> 8 & 255, b = pixel & 255;
        return g > 195 && b > 210 && b - r > 24 && Math.abs(g - b) < 40;
    }

    // IDs in one row must advance with the column. Empty cards have a raised label.
    static boolean rowMate(int id, int column, int y, int other, int col, int oy, int pitch) {
        if (col == column || other - id != col - column) return false;
        int diff = Math.abs(oy - y);
        return diff < pitch / 10 || Math.abs(diff - pitch * .43) < pitch * .08;
    }

    static State aquaSprite(int[] pixels) {
        int sprite = 0, shadow = 0;
        for (int pixel : pixels) {
            int r = pixel >> 16 & 255, g = pixel >> 8 & 255, b = pixel & 255;
            // Pale sprites can blend into aqua. Count near-white highlights too.
            boolean highlight = r > 205 && g - r < 23;
            if (highlight || g < 160 || b < 175 || r > g + 12 || b - g > 50) sprite++;
            else if (g < 202 && b - r > 70 && b - g < 36) shadow++;
        }
        if (sprite > pixels.length * .006) return State.CAUGHT;
        if (shadow > pixels.length * .025) return State.SEEN_ONLY;
        return State.UNKNOWN;
    }

    static boolean duplicate(int[] previous, int[] current) {
        if (previous == null || previous.length != current.length) return false;
        int changed = 0;
        for (int i = 0; i < current.length; i++)
            if (Math.abs(previous[i] - current[i]) > 16) changed++;
        return changed * 200 < current.length;
    }

    static State classify(int[] pixels) {
        int colored = 0, dark = 0, light = 0;
        for (int pixel : pixels) {
            int r = pixel >> 16 & 255, g = pixel >> 8 & 255, b = pixel & 255;
            int hi = Math.max(r, Math.max(g,b)), lo = Math.min(r, Math.min(g,b));
            if (hi - lo > 55 && hi > 125) colored++;
            if (hi < 105) dark++;
            if (lo > 190 && hi - lo < 40) light++;
        }
        int n = pixels.length;
        if (light < n * .22) return State.UNKNOWN;
        if (colored > n * .07) return State.CAUGHT;
        if (dark > n * .12 && colored < n * .01) return State.SEEN_ONLY;
        if (light > n * .99) return State.UNSEEN;
        return State.UNKNOWN;
    }

    static final class Evidence {
        private State state = State.UNKNOWN;
        private int count;
        private long first;
        private long lastClear = -1;
        private int clear;
        private boolean conflict;

        void observe(State next, long ms) {
            if (count == 0) first = ms;
            if (state != State.UNKNOWN && next != State.UNKNOWN && state != next) conflict = true;
            if (next != State.UNKNOWN) {
                if (clear == 0 || ms < first) first = ms;
                if (lastClear != ms) clear++;
                lastClear = ms;
                state = next;
            }
            count++;
        }

        String status() {
            return conflict ? "conflict" : state.name().toLowerCase(Locale.ROOT);
        }

        int clearSamples() { return clear; }
        boolean needsReview(boolean video) {
            return conflict || clear == 0 || (video && clear < 2);
        }
        int samples() { return count; }
        long firstMs() { return first; }

    }
}
