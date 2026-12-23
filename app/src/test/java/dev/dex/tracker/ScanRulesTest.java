package dev.dex.tracker;

import java.util.Arrays;
import org.junit.Test;
import static org.junit.Assert.*;
import static dev.dex.tracker.ScanRules.State.*;

public class ScanRulesTest {
    @Test public void requiresAlignedConsecutiveNumbers() {
        assertEquals(387, ScanRules.number("#0387"));
        assertEquals(0, ScanRules.number("000"));
        assertEquals(0, ScanRules.number("12:34"));
        assertEquals(0, ScanRules.number("00I"));
        assertTrue(ScanRules.adjacent(387,100,200,388,302,202,200));
        assertFalse(ScanRules.adjacent(387,100,200,389,302,202,200));
        assertFalse(ScanRules.adjacent(387,100,200,388,302,290,200));
    }

    @Test public void nearDuplicatesIgnoreSmallNoiseButDetectScroll() {
        int[] frame = new int[1000], other = new int[1000];
        assertFalse(ScanRules.duplicate(null, frame));
        Arrays.fill(other, 5);
        assertTrue(ScanRules.duplicate(frame, other));
        Arrays.fill(other, 0, 15, 150);
        assertFalse(ScanRules.duplicate(frame, other));
    }

    @Test public void estimatesStatesOnlyOnLightTiles() {
        int[] pixels = new int[100];
        assertEquals(UNKNOWN, ScanRules.classify(pixels));
        Arrays.fill(pixels, 0xffffff);
        assertEquals(UNSEEN, ScanRules.classify(pixels));
        Arrays.fill(pixels, 0, 30, 0x303030);
        assertEquals(SEEN_ONLY, ScanRules.classify(pixels));
        Arrays.fill(pixels, 0, 30, 0xff1133);
        assertEquals(CAUGHT, ScanRules.classify(pixels));
        Arrays.fill(pixels, 0, 30, 0x989898);
        assertEquals(UNKNOWN, ScanRules.classify(pixels));
    }

    @Test public void keepsDisagreementVisible() {
        ScanRules.Evidence evidence = new ScanRules.Evidence();
        evidence.observe(CAUGHT, 500);
        evidence.observe(UNKNOWN, 700);
        assertTrue(evidence.summary(2).contains("caught"));
        evidence.observe(UNSEEN, 900);
        evidence.observe(CAUGHT, 1100);
        assertTrue(evidence.summary(2).contains("conflict"));
        assertTrue(evidence.summary(2).contains("0.5s"));
    }
}
