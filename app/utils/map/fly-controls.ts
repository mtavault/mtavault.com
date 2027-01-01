import { MathUtils, Vector3, type PerspectiveCamera } from 'three';

/** Meters per second */
const SPEED = 45;
const FAST = 4;
const SLOW = 0.25;
/** Seconds until the camera has almost reached its speed or stands still */
const SMOOTHNESS = 0.12;
const MIN_SPEED = 0.05;
/** Meters for one step of the wheel */
const WHEEL_STEP = 12;
/** The same as in the map editor of the game */
const CAPTURE_KEY = 'KeyF';
const PINCH_SPEED = 0.25;

/** The whole height of the view turns the camera by this angle */
const LOOK_ANGLE = Math.PI / 2;
/** Radians for one pixel while the mouse is captured */
const MOUSE_SPEED = 0.0022;
/** Some browsers report a single huge movement now and then */
const MAX_MOUSE_STEP = 150;
const MAX_PITCH = Math.PI / 2 - 0.01;
/** A click can move this far in pixels */
const CLICK_DISTANCE = 5;

/** By the place on the keyboard, so it works with every layout */
const KEYS: Record<string, [right: number, up: number, forward: number]> = {
  KeyW: [0, 0, 1],
  ArrowUp: [0, 0, 1],
  KeyS: [0, 0, -1],
  ArrowDown: [0, 0, -1],
  KeyA: [-1, 0, 0],
  ArrowLeft: [-1, 0, 0],
  KeyD: [1, 0, 0],
  ArrowRight: [1, 0, 0],
  KeyE: [0, 1, 0],
  Space: [0, 1, 0],
  KeyQ: [0, -1, 0],
};

type Options = { onChange: () => void; /** At a point of the view, from 0 to 1 */ onClick: (x: number, y: number) => void; onCapture: (isCaptured: boolean) => void };

export type FlyControls = ReturnType<typeof createFlyControls>;

/** Looks around with the captured mouse or by dragging, and flies with the keyboard, the wheel or two fingers */
export function createFlyControls(camera: PerspectiveCamera, canvas: HTMLCanvasElement, { onChange, onClick, onCapture }: Options) {
  const pressed = new Set<string>();
  const pointers = new Map<number, { x: number; y: number }>();
  const velocity = new Vector3();
  const wanted = new Vector3();
  let isFast = false;
  let isSlow = false;
  let isWheelEnabled = false;
  /** Set by the buttons for phones */
  let thrust = 0;
  let pinch = 0;
  let moved = 0;
  let yaw = 0;
  let pitch = 0;

  const isCaptured = () => document.pointerLockElement === canvas;

  const look = (turn: number, tilt: number) => {
    yaw += turn;
    pitch = MathUtils.clamp(pitch + tilt, -MAX_PITCH, MAX_PITCH);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    onChange();
  };

  const moveForward = (distance: number) => {
    camera.position.addScaledVector(camera.getWorldDirection(new Vector3()), distance);
    onChange();
  };

  const getPinch = () => {
    const [a, b] = [...pointers.values()];

    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  /** Like in a game, the mouse looks around until F or Escape is pressed */
  const capture = async () => {
    try {
      await canvas.requestPointerLock();
    } catch {
      // Browsers refuse it right after Escape, dragging still works
    }
  };

  const toggleCapture = () => {
    if (isCaptured()) document.exitPointerLock();
    else capture();
  };

  const onMouseMove = ({ movementX, movementY }: MouseEvent) => {
    if (!isCaptured() || Math.max(Math.abs(movementX), Math.abs(movementY)) > MAX_MOUSE_STEP) return;

    look(-movementX * MOUSE_SPEED, -movementY * MOUSE_SPEED);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (isCaptured()) {
      // The crosshair is in the center
      if (event.button === 0) onClick(0.5, 0.5);
      return;
    }

    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // Two fingers never are a click
    moved = pointers.size > 1 ? CLICK_DISTANCE + 1 : 0;
    pinch = getPinch();
  };

  const onPointerMove = (event: PointerEvent) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;

    const x = event.clientX - pointer.x;
    const y = event.clientY - pointer.y;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved += Math.abs(x) + Math.abs(y);

    if (pointers.size > 1) {
      const next = getPinch();
      moveForward((next - pinch) * PINCH_SPEED);
      pinch = next;
      return;
    }

    const angle = LOOK_ANGLE / canvas.clientHeight;
    look(x * angle, y * angle);
  };

  const onPointerEnd = (event: PointerEvent) => {
    const wasPressed = pointers.delete(event.pointerId);
    pinch = getPinch();
    if (!wasPressed || event.type !== 'pointerup' || event.button !== 0 || moved > CLICK_DISTANCE) return;

    if (event.pointerType === 'mouse') capture();
    else onClick(event.offsetX / canvas.clientWidth, event.offsetY / canvas.clientHeight);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    isFast = event.shiftKey;
    isSlow = event.altKey;
    if (event.ctrlKey || event.metaKey) return;
    if (event.code === CAPTURE_KEY && !event.repeat) toggleCapture();
    if (!KEYS[event.code]) return;

    // Would scroll the page or change the slide otherwise
    event.preventDefault();
    event.stopPropagation();
    pressed.add(event.code);
  };

  const onKeyUp = (event: KeyboardEvent) => {
    isFast = event.shiftKey;
    isSlow = event.altKey;
    pressed.delete(event.code);
  };

  /** Keys that are released somewhere else would never stop */
  const stop = () => {
    pressed.clear();
    isFast = isSlow = false;
    thrust = 0;
  };

  const onWheel = (event: WheelEvent) => {
    if (!isWheelEnabled) return;

    event.preventDefault();
    moveForward(-Math.sign(event.deltaY) * WHEEL_STEP * (event.shiftKey ? FAST : 1));
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener('pointerdown', onPointerDown, { signal });
  canvas.addEventListener('pointermove', onPointerMove, { signal });
  canvas.addEventListener('pointerup', onPointerEnd, { signal });
  canvas.addEventListener('pointercancel', onPointerEnd, { signal });
  canvas.addEventListener('mousemove', onMouseMove, { signal });
  document.addEventListener('pointerlockchange', () => onCapture(isCaptured()), { signal });
  canvas.addEventListener('keydown', onKeyDown, { signal });
  canvas.addEventListener('keyup', onKeyUp, { signal });
  canvas.addEventListener('blur', stop, { signal });
  // Also reaches the buttons on top of the view
  canvas.parentElement?.addEventListener('wheel', onWheel, { signal, passive: false });

  return {
    setView(position: Vector3, target: Vector3) {
      const direction = target.clone().sub(position).normalize();
      velocity.set(0, 0, 0);
      camera.position.copy(position);
      yaw = Math.atan2(-direction.x, -direction.z);
      pitch = Math.asin(MathUtils.clamp(direction.y, -1, 1));
      look(0, 0);
    },

    /** For `setView`, to come back later */
    getView() {
      const position = camera.position.clone();

      return { position, target: position.clone().add(camera.getWorldDirection(new Vector3())) };
    },

    setWheel(isEnabled: boolean) {
      isWheelEnabled = isEnabled;
    },

    /** 1 is forward and -1 is back, until it is set to 0 */
    setThrust(value: number) {
      thrust = value;
    },

    update(seconds: number) {
      wanted.set(0, 0, -thrust);
      let height = 0;

      for (const key of pressed) {
        const [right, up, forward] = KEYS[key]!;
        wanted.x += right;
        wanted.z -= forward;
        height += up;
      }

      wanted.applyQuaternion(camera.quaternion);
      // Always straight up, no matter where the camera is looking
      wanted.y += height;
      wanted.normalize().multiplyScalar(SPEED * (isFast ? FAST : isSlow ? SLOW : 1));

      velocity.lerp(wanted, 1 - Math.exp(-seconds / SMOOTHNESS));
      if (velocity.length() < MIN_SPEED) {
        velocity.set(0, 0, 0);
        return;
      }

      camera.position.addScaledVector(velocity, seconds);
      onChange();
    },

    dispose() {
      listeners.abort();
      if (isCaptured()) document.exitPointerLock();
    },
  };
}
