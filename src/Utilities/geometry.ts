import type { Dimensions2D, Point2D } from "@/Models/domain";

export const polygonArea = (points: Point2D[]) => {
  if (points.length < 3) {
    return 0;
  }

  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    area += current.x * next.y - next.x * current.y;
  }

  return Math.abs(area / 2);
};

export const polygonBounds = (points: Point2D[]) => {
  if (!points.length) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
};

export const deriveRoomDimensions = (points: Point2D[]): Dimensions2D => {
  const bounds = polygonBounds(points);
  const area = polygonArea(points);

  return {
    width: Number((bounds.width / 40).toFixed(1)),
    length: Number((bounds.height / 40).toFixed(1)),
    area: Number((area / 1600).toFixed(1)),
  };
};

export const duplicatePolygon = (points: Point2D[]) =>
  points.map((point) => ({
    x: point.x + 20,
    y: point.y + 20,
  }));

export const polygonCenter = (points: Point2D[]) => {
  const bounds = polygonBounds(points);

  return {
    x: bounds.minX + bounds.width / 2,
    y: bounds.minY + bounds.height / 2,
  };
};

export const midpoint = (start: Point2D, end: Point2D) => ({
  x: Number(((start.x + end.x) / 2).toFixed(2)),
  y: Number(((start.y + end.y) / 2).toFixed(2)),
});

export const distanceBetweenPoints = (start: Point2D, end: Point2D) =>
  Math.hypot(end.x - start.x, end.y - start.y);

export const edgeAngleDegrees = (start: Point2D, end: Point2D) => {
  const radians = Math.atan2(end.y - start.y, end.x - start.x);
  const normalized = (radians * 180) / Math.PI;

  return Number((normalized >= 0 ? normalized : normalized + 360).toFixed(1));
};

export const interiorAngleDegrees = (
  previous: Point2D,
  vertex: Point2D,
  next: Point2D,
) => {
  const vectorA = {
    x: previous.x - vertex.x,
    y: previous.y - vertex.y,
  };
  const vectorB = {
    x: next.x - vertex.x,
    y: next.y - vertex.y,
  };
  const magnitudeA = Math.hypot(vectorA.x, vectorA.y) || 1;
  const magnitudeB = Math.hypot(vectorB.x, vectorB.y) || 1;
  const cosine = Math.min(
    1,
    Math.max(
      -1,
      (vectorA.x * vectorB.x + vectorA.y * vectorB.y) / (magnitudeA * magnitudeB),
    ),
  );

  return Number((((Math.acos(cosine) * 180) / Math.PI) || 0).toFixed(1));
};

export const translatePolygon = (points: Point2D[], deltaX: number, deltaY: number) =>
  points.map((point) => ({
    x: Number((point.x + deltaX).toFixed(2)),
    y: Number((point.y + deltaY).toFixed(2)),
  }));

export const scalePolygon = (points: Point2D[], factor: number) => {
  const center = polygonCenter(points);

  return points.map((point) => ({
    x: Number((center.x + (point.x - center.x) * factor).toFixed(2)),
    y: Number((center.y + (point.y - center.y) * factor).toFixed(2)),
  }));
};

export const rotatePolygon = (points: Point2D[], angleInDegrees: number) => {
  const center = polygonCenter(points);
  const radians = (angleInDegrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  return points.map((point) => {
    const translatedX = point.x - center.x;
    const translatedY = point.y - center.y;

    return {
      x: Number((center.x + translatedX * cos - translatedY * sin).toFixed(2)),
      y: Number((center.y + translatedX * sin + translatedY * cos).toFixed(2)),
    };
  });
};

export const snapScalar = (
  rawValue: number,
  candidates: number[],
  step = 20,
  threshold = 12,
) => {
  const nearestGridValue = Math.round(rawValue / step) * step;
  let snappedValue = rawValue;
  let snapped = false;
  let mode: "grid" | "alignment" | undefined;

  if (Math.abs(nearestGridValue - rawValue) <= threshold) {
    snappedValue = nearestGridValue;
    snapped = true;
    mode = "grid";
  }

  for (const candidate of candidates) {
    if (Math.abs(candidate - rawValue) <= threshold) {
      if (!snapped || Math.abs(candidate - rawValue) < Math.abs(snappedValue - rawValue)) {
        snappedValue = candidate;
        snapped = true;
        mode = "alignment";
      }
    }
  }

  return {
    value: Number(snappedValue.toFixed(2)),
    snapped,
    mode,
  };
};

export const projectPointOntoSegment = (
  point: Point2D,
  start: Point2D,
  end: Point2D,
) => {
  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;

  if (segmentLengthSquared === 0) {
    return {
      point: start,
      distance: distanceBetweenPoints(point, start),
      t: 0,
    };
  }

  const t = Math.min(
    1,
    Math.max(
      0,
      ((point.x - start.x) * segmentX + (point.y - start.y) * segmentY) / segmentLengthSquared,
    ),
  );

  const projectedPoint = {
    x: Number((start.x + segmentX * t).toFixed(2)),
    y: Number((start.y + segmentY * t).toFixed(2)),
  };

  return {
    point: projectedPoint,
    distance: distanceBetweenPoints(point, projectedPoint),
    t: Number(t.toFixed(4)),
  };
};

export const findNearestEdge = (
  points: Point2D[],
  target: Point2D,
  maxDistance = 24,
) => {
  let bestMatch:
    | {
        edgeIndex: number;
        projectedPoint: Point2D;
        distance: number;
      }
    | undefined;

  points.forEach((point, index) => {
    const nextPoint = points[(index + 1) % points.length];
    const projection = projectPointOntoSegment(target, point, nextPoint);

    if (projection.distance > maxDistance) {
      return;
    }

    if (!bestMatch || projection.distance < bestMatch.distance) {
      bestMatch = {
        edgeIndex: index,
        projectedPoint: projection.point,
        distance: projection.distance,
      };
    }
  });

  return bestMatch;
};

export const setEdgeLength = (
  points: Point2D[],
  edgeIndex: number,
  targetLength: number,
) => {
  const nextIndex = (edgeIndex + 1) % points.length;
  const start = points[edgeIndex];
  const end = points[nextIndex];
  const currentLength = distanceBetweenPoints(start, end) || 1;
  const halfLength = targetLength / 2;
  const center = midpoint(start, end);
  const unitX = (end.x - start.x) / currentLength;
  const unitY = (end.y - start.y) / currentLength;

  const nextStart = {
    x: Number((center.x - unitX * halfLength).toFixed(2)),
    y: Number((center.y - unitY * halfLength).toFixed(2)),
  };
  const nextEnd = {
    x: Number((center.x + unitX * halfLength).toFixed(2)),
    y: Number((center.y + unitY * halfLength).toFixed(2)),
  };

  return points.map((point, index) => {
    if (index === edgeIndex) {
      return nextStart;
    }

    if (index === nextIndex) {
      return nextEnd;
    }

    return point;
  });
};

export const offsetEdgeParallel = (
  points: Point2D[],
  edgeIndex: number,
  deltaX: number,
  deltaY: number,
) => {
  const nextIndex = (edgeIndex + 1) % points.length;
  const start = points[edgeIndex];
  const end = points[nextIndex];
  const edgeX = end.x - start.x;
  const edgeY = end.y - start.y;
  const length = Math.hypot(edgeX, edgeY) || 1;

  let offsetX = 0;
  let offsetY = 0;

  if (Math.abs(edgeX) > Math.abs(edgeY) * 1.35) {
    offsetY = deltaY;
  } else if (Math.abs(edgeY) > Math.abs(edgeX) * 1.35) {
    offsetX = deltaX;
  } else {
    const normalX = -edgeY / length;
    const normalY = edgeX / length;
    const projectedDistance = deltaX * normalX + deltaY * normalY;
    offsetX = normalX * projectedDistance;
    offsetY = normalY * projectedDistance;
  }

  return points.map((point, index) =>
    index === edgeIndex || index === nextIndex
      ? {
          x: Number((point.x + offsetX).toFixed(2)),
          y: Number((point.y + offsetY).toFixed(2)),
        }
      : point,
  );
};

export const scenePointFromCanvas = (
  point: Point2D,
  bounds: ReturnType<typeof polygonBounds>,
) => ({
  x: (point.x - bounds.minX - bounds.width / 2) / 40,
  z: (point.y - bounds.minY - bounds.height / 2) / 40,
});
