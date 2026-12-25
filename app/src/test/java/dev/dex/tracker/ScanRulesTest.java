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

    @Test public void fourColumnRowsAllowCenteredNumbersAndMissingOcr() {
        assertTrue(ScanRules.rowMate(10, 0, 200, 13, 3, 201, 100));
        assertTrue(ScanRules.rowMate(10, 0, 200, 11, 1, 157, 100));
        assertFalse(ScanRules.rowMate(10, 0, 200, 10, 0, 200, 100));
        assertFalse(ScanRules.rowMate(10, 0, 200, 12, 1, 200, 100));
        assertFalse(ScanRules.rowMate(10, 0, 200, 11, 1, 330, 100));
    }

    @Test public void aquaGridSeparatesPaleSpritesAndTintedShadows() {
        int[] pixels = new int[10000];
        assertTrue(ScanRules.aqua(0xa7e4ed));
        assertFalse(ScanRules.aqua(0xffffff));
        Arrays.fill(pixels, 0xa7e4ed);
        // Blank space alone cannot establish a centered number.
        assertEquals(UNKNOWN, ScanRules.aquaSprite(pixels));
        Arrays.fill(pixels, 0, 500, 0x70bed1);
        assertEquals(SEEN_ONLY, ScanRules.aquaSprite(pixels));
        Arrays.fill(pixels, 0, 110, 0xe1eef6);
        assertEquals(CAUGHT, ScanRules.aquaSprite(pixels));
        Arrays.fill(pixels, 0, 500, 0x994812);
        assertEquals(CAUGHT, ScanRules.aquaSprite(pixels));
    }

    @Test public void keepsDisagreementVisible() {
        ScanRules.Evidence evidence = new ScanRules.Evidence();
        evidence.observe(CAUGHT, 500);
        evidence.observe(UNKNOWN, 700);
        assertEquals("caught", evidence.status());
        evidence.observe(UNSEEN, 900);
        evidence.observe(CAUGHT, 1100);
        assertEquals("conflict", evidence.status());
        assertEquals(500, evidence.firstMs());
        assertEquals(4, evidence.samples());
    }

    @Test public void scrollSamplingAndLabelsAreBounded() {
        assertEquals(200, ScanRules.stepMs(10000));
        assertEquals(1000, ScanRules.stepMs(1200000));
        assertEquals(0, ScanRules.number("9999"));
        assertTrue(ScanRules.adjacent(1,100,200,3,500,200,200));
        assertFalse(ScanRules.adjacent(1,100,200,3,300,200,200));
    }

    @Test public void requiresDistinctClearFramesForVideo() {
        ScanRules.Evidence evidence = new ScanRules.Evidence();
        evidence.observe(UNKNOWN, 0);
        evidence.observe(CAUGHT, 200);
        evidence.observe(CAUGHT, 200);
        assertEquals(200, evidence.firstMs());
        assertEquals(1, evidence.clearSamples());
        assertTrue(evidence.needsReview(true));
        assertFalse(evidence.needsReview(false));
        evidence.observe(CAUGHT, 400);
        assertFalse(evidence.needsReview(true));
        evidence.observe(SEEN_ONLY, 600);
        assertTrue(evidence.needsReview(true));
    }

    @Test public void rechecksOnlyWeakAdjacentFramesWithinBudget() {
        int[] left = {10,10}, right = {90,90};
        assertTrue(ScanRules.retryBetween(0,200,200,0,true,left,right));
        assertFalse(ScanRules.retryBetween(0,200,200,0,false,left,right));
        assertFalse(ScanRules.retryBetween(0,200,200,120,true,left,right));
        assertFalse(ScanRules.retryBetween(0,400,200,0,true,left,right));
        assertFalse(ScanRules.retryBetween(0,200,200,0,true,left,left));
        assertFalse(ScanRules.distinctMidpoint(left,left,right));
        assertFalse(ScanRules.distinctMidpoint(left,right,right));
        assertTrue(ScanRules.distinctMidpoint(left,new int[]{50,50},right));
    }

    @Test public void earlierRetryPreservesTimeAndFlagsDisagreement() {
        ScanRules.Evidence evidence = new ScanRules.Evidence();
        evidence.observe(CAUGHT, 200);
        evidence.observe(SEEN_ONLY, 100);
        assertEquals(100, evidence.firstMs());
        assertTrue(evidence.needsReview(true));
    }
}
