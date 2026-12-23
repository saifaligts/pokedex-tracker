package dev.dex.tracker;

import java.util.Locale;

/** Conservative heuristics for a three-column grid with labels below the sprites. */
final class ScanRules {
    enum State { CAUGHT, SEEN_ONLY, UNSEEN, UNKNOWN }

    static int number(String text) {
        if (!text.matches("#?[0-9]{3,4}")) return 0;
        return Integer.parseInt(text.replace("#", ""));
    }

    static boolean adjacent(int id, int x, int y, int other, int ox, int oy, int pitch) {
        return Math.abs(other - id) == 1 && Math.abs(oy - y) < pitch / 8
                && Math.abs((ox - x) - (other - id) * pitch) < pitch / 4;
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
        private boolean conflict;

        void observe(State next, long ms) {
            if (count == 0) first = ms;
            if (state != State.UNKNOWN && next != State.UNKNOWN && state != next) conflict = true;
            if (next != State.UNKNOWN) state = next;
            count++;
        }

        String summary(int id) {
            String label = conflict ? "conflict" : state.name().toLowerCase(Locale.ROOT).replace('_',' ');
            return String.format(Locale.ROOT, "#%04d  %s · %d %s · %.1fs",
                    id, label, count, count == 1 ? "sample" : "samples", first / 1000.0);
        }
    }
}
