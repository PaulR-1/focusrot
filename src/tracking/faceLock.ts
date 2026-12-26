/** Nose position and face size, in fractions of the image width, so a jump can be compared. */
export type FaceSpot = { x: number; y: number; size: number };

/** Center and side of the square, in unmirrored video coordinates. `size` is a fraction of the image width. */
export type FaceBox = { x: number; y: number; size: number };

export type Point = { x: number; y: number };

/** How far the nose may move, in face sizes, and still be the same person. */
export const FACE_JUMP = 1.25;

/** A face this much smaller or larger than the followed one is someone else. */
export const SIZE_MATCH = 0.6;

/** How long the followed face must be gone before it may be found somewhere else in the frame. */
export const RETURN_SECONDS = 1;

/** How far shoulders may sit from the locked nose, in face sizes. They sit below the face. */
export const BODY_REACH = 2.5;

/** The last face square grows by this much before a wrist or index finger counts as covering it. */
export const HAND_BOX_SCALE = 1.5;

const NOSE_TIP = 1;
const FOREHEAD = 10;
const CHIN = 152;
const CHEEK_LEFT = 234;
const CHEEK_RIGHT = 454;

/**
 * `aspect` is video height divided by video width, so a tall face and a wide face share one size.
 * The spot's y is in that same width-fraction space. The box stays in raw image coordinates for drawing.
 */
export function measureFace(points: Point[], aspect: number): { spot: FaceSpot; box: FaceBox } | null {
  const nose = points[NOSE_TIP];
  const forehead = points[FOREHEAD];
  const chin = points[CHIN];
  const left = points[CHEEK_LEFT];
  const right = points[CHEEK_RIGHT];
  if (!nose || !forehead || !chin || !left || !right || !(aspect > 0)) return null;
  const width = Math.abs(right.x - left.x);
  const height = Math.abs(chin.y - forehead.y) * aspect;
  const size = Math.max(width, height);
  if (!(size > 0)) return null;
  return {
    spot: { x: nose.x, y: nose.y * aspect, size },
    box: { x: (left.x + right.x) / 2, y: (forehead.y + chin.y) / 2, size },
  };
}

/** Which face is being followed. `homeSize` is null until calibration picks a person. */
export type FaceLock = { spot: FaceSpot | null; homeSize: number | null; lostSeconds: number };

export const NO_LOCK: FaceLock = { spot: null, homeSize: null, lostSeconds: 0 };

function largestFace(faces: FaceSpot[]): FaceSpot | null {
  return faces.reduce<FaceSpot | null>((best, face) => (!best || face.size > best.size ? face : best), null);
}

/** Someone sitting further back looks much smaller, so a very different size is a different person. */
function sameSize(face: FaceSpot, size: number): boolean {
  return face.size >= size * SIZE_MATCH && face.size <= size / SIZE_MATCH;
}

/** The closest face to where the followed person last was. */
function nearestFace(faces: FaceSpot[], spot: FaceSpot): FaceSpot | null {
  let best: FaceSpot | null = null;
  let bestDist = spot.size * FACE_JUMP;
  for (const face of faces) {
    const dist = Math.hypot(face.x - spot.x, face.y - spot.y);
    if (dist <= bestDist) {
      best = face;
      bestDist = dist;
    }
  }
  return best;
}

/**
 * Follows one person for one frame lasting `seconds`. `chosen` is null when that person is not in view.
 * `pick` starts over with the largest face and remembers its size. Before the first pick, the largest face is used.
 * Someone lost for `RETURN_SECONDS` can be found again anywhere in the frame, if the face is about the remembered size.
 */
export function stepLock(
  lock: FaceLock,
  faces: FaceSpot[],
  seconds: number,
  pick = false,
): { lock: FaceLock; chosen: FaceSpot | null } {
  if (pick || !lock.spot || lock.homeSize === null) {
    const chosen = largestFace(faces);
    if (!chosen) return { lock, chosen: null };
    return { lock: { spot: chosen, homeSize: pick ? chosen.size : null, lostSeconds: 0 }, chosen };
  }
  const { spot, homeSize } = lock;
  let chosen = nearestFace(faces.filter((face) => sameSize(face, spot.size)), spot);
  const lostSeconds = chosen ? 0 : lock.lostSeconds + seconds;
  if (!chosen && lostSeconds >= RETURN_SECONDS) chosen = largestFace(faces.filter((face) => sameSize(face, homeSize)));
  if (!chosen) return { lock: { ...lock, lostSeconds }, chosen: null };
  return { lock: { spot: chosen, homeSize, lostSeconds: 0 }, chosen };
}

/** Shoulders count only when they belong under the locked face. `mid` uses the same space as a face spot. */
export function shouldersNearLock(mid: Point, lock: FaceSpot): boolean {
  return Math.hypot(mid.x - lock.x, mid.y - lock.y) <= lock.size * BODY_REACH;
}

/**
 * A wrist or index finger over the last face square. Both positions are raw image coordinates.
 * `aspect` is frame height divided by width, so the square stays square in the same space as the shoulder check.
 */
export function handInFaceBox(hand: Point, box: FaceBox, aspect: number): boolean {
  if (!(aspect > 0) || !(box.size > 0)) return false;
  const half = (box.size * HAND_BOX_SCALE) / 2;
  const dx = hand.x - box.x;
  const dy = (hand.y - box.y) * aspect;
  return Math.abs(dx) <= half && Math.abs(dy) <= half;
}
