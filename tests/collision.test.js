/**
 * Collision System Tests
 * Tests pure collision detection functions
 */

import { describe, it, expect } from 'vitest';
import {
  clamp,
  circleCircle,
  circleRect,
  rectRect,
  pointCircle,
  lineCircle,
  pointRect
} from '../src/game/collision.js';

describe('Collision Utilities', () => {
  describe('clamp', () => {
    it('should clamp value between min and max', () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(-5, 0, 10)).toBe(0);
      expect(clamp(15, 0, 10)).toBe(10);
    });
  });

  describe('circleCircle', () => {
    it('should return true for overlapping circles', () => {
      expect(circleCircle(0, 0, 5, 8, 0, 5)).toBe(true);
    });

    it('should return true for touching circles', () => {
      expect(circleCircle(0, 0, 5, 10, 0, 5)).toBe(true);
    });

    it('should return false for separate circles', () => {
      expect(circleCircle(0, 0, 5, 11, 0, 5)).toBe(false);
    });

    it('should return true for one circle inside another', () => {
      expect(circleCircle(0, 0, 10, 2, 0, 3)).toBe(true);
    });
  });

  describe('circleRect', () => {
    it('should return true for circle overlapping rectangle', () => {
      expect(circleRect(5, 5, 3, 0, 0, 10, 10)).toBe(true);
    });

    it('should return true for circle touching rectangle edge', () => {
      expect(circleRect(10, 5, 3, 0, 0, 10, 10)).toBe(true);
    });

    it('should return false for circle far from rectangle', () => {
      expect(circleRect(20, 20, 3, 0, 0, 10, 10)).toBe(false);
    });

    it('should return true for circle inside rectangle', () => {
      expect(circleRect(5, 5, 2, 0, 0, 10, 10)).toBe(true);
    });
  });

  describe('rectRect', () => {
    it('should return true for overlapping rectangles', () => {
      expect(rectRect(0, 0, 10, 10, 5, 5, 10, 10)).toBe(true);
    });

    it('should return true for touching rectangles', () => {
      expect(rectRect(0, 0, 10, 10, 10, 0, 10, 10)).toBe(true);
    });

    it('should return false for separate rectangles', () => {
      expect(rectRect(0, 0, 10, 10, 20, 20, 10, 10)).toBe(false);
    });

    it('should return true for one rectangle inside another', () => {
      expect(rectRect(0, 0, 20, 20, 5, 5, 5, 5)).toBe(true);
    });
  });

  describe('pointCircle', () => {
    it('should return true for point inside circle', () => {
      expect(pointCircle(3, 4, 0, 0, 5)).toBe(true);
    });

    it('should return true for point on circle edge', () => {
      expect(pointCircle(5, 0, 0, 0, 5)).toBe(true);
    });

    it('should return false for point outside circle', () => {
      expect(pointCircle(6, 0, 0, 0, 5)).toBe(false);
    });
  });

  describe('lineCircle', () => {
    it('should return true for line intersecting circle', () => {
      expect(lineCircle(0, 0, 10, 0, 5, 0, 3)).toBe(true);
    });

    it('should return true for line tangent to circle', () => {
      expect(lineCircle(0, 3, 10, 3, 5, 0, 3)).toBe(true);
    });

    it('should return false for line far from circle', () => {
      expect(lineCircle(0, 10, 10, 10, 5, 0, 3)).toBe(false);
    });

    it('should return true for line endpoint inside circle', () => {
      expect(lineCircle(0, 0, 3, 0, 5, 0, 5)).toBe(true);
    });
  });

  describe('pointRect', () => {
    it('should return true for point inside rectangle', () => {
      expect(pointRect(5, 5, 0, 0, 10, 10)).toBe(true);
    });

    it('should return true for point on rectangle edge', () => {
      expect(pointRect(0, 5, 0, 0, 10, 10)).toBe(true);
    });

    it('should return false for point outside rectangle', () => {
      expect(pointRect(-1, 5, 0, 0, 10, 10)).toBe(false);
    });
  });
});