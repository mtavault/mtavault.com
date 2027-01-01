import { faCloudSun } from '@fortawesome/pro-solid-svg-icons/faCloudSun';
import { faFlag } from '@fortawesome/pro-solid-svg-icons/faFlag';
import { faAnglesRight } from '@fortawesome/pro-solid-svg-icons/faAnglesRight';
import { faHourglassHalf } from '@fortawesome/pro-solid-svg-icons/faHourglassHalf';
import { faPersonToPortal } from '@fortawesome/pro-solid-svg-icons/faPersonToPortal';
import {
  CanvasTexture,
  Color,
  Group,
  MathUtils,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type Intersection,
  type Material,
  type Object3D,
  type PerspectiveCamera,
  UniformsLib,
  UniformsUtils,
} from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { toView } from './places';
import { describeFactor, getExitProperties, getMarkerProperties, toKmh } from './properties';
import type { IconDefinition } from '@fortawesome/pro-solid-svg-icons';
import type { PickedObject, Position, ScriptMarker } from './types';

type Kind = keyof typeof KINDS;

/** The width compared to the height */
type Sign = { texture: CanvasTexture; ratio: number };

/** The same colors as on the rest of the website */
const BRAND = '#4864fc';
const BRAND_LIGHT = '#7f93ff';
/** An icon tile on a card */
const TILE = '#1e2544';

const KINDS = {
  teleport: { label: 'Teleport', icon: faPersonToPortal },
  boost: { label: 'Velocity', icon: faAnglesRight },
  look: { label: 'Weather change', icon: faCloudSun },
  gameSpeed: { label: 'Slow motion', icon: faHourglassHalf },
  exit: { label: 'Destination', icon: faFlag },
};

/** Meters. Larger ones would cover half of the map. */
const MIN_RADIUS = 1.5;
const MAX_RADIUS = 25;
const EXIT_RADIUS = 2;

/** Pixels, the same as the icon tiles in the headers of the cards */
const SIGN = { size: 40, radius: 12, icon: 20, gap: 6 };
const SIGN_BORDER = 2.5;
/** Drawn larger, so it is also sharp from close up */
const SIGN_SCALE = 6;
/** Share of the radius of a marker, and the limits in meters */
const SIGN_SHARE = 0.55;
const MIN_SIGN_HEIGHT = 1.2;
const MAX_SIGN_HEIGHT = 4;
const SIGN_MARGIN = 0.2;
/** The last part of the view distance is used to fade out */
const SIGN_FADE = 0.5;

/** Meters for 180 km/h, which is 1 in the game */
const ARROW_LENGTH = 5;
const MIN_ARROW_LENGTH = 3;
const MAX_ARROW_LENGTH = 12;
const ARROW_WIDTH = 0.2;
const ARROW_HEAD_SIZE = 1.5;
const ARROW_HEAD_PIXELS = 256;

/** Pixels */
const LINE_WIDTH = 2.5;
const SELECTED_LINE_WIDTH = 4;
const LINE_OPACITY = 0.55;

/** How much a selected marker glows, and the other end of its teleport */
const SELECTED_GLOW = 1;
const CONNECTED_GLOW = 0.5;

/** Only the edge glows, so what is inside can still be seen */
const GLOW_VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vNormal;
  varying vec3 vToCamera;

  void main() {
    vec4 place = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vToCamera = -place.xyz;
    gl_Position = projectionMatrix * place;
    #ifdef USE_FOG
      vFogDepth = -place.z;
    #endif
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 color;
  uniform float glow;
  varying vec3 vNormal;
  varying vec3 vToCamera;

  void main() {
    float edge = 1.0 - abs(dot(normalize(vNormal), normalize(vToCamera)));
    float opacity = 0.05 + 0.45 * pow(edge, 3.0) + glow * (0.08 + 0.5 * pow(edge, 2.0));
    gl_FragColor = vec4(mix(color, vec3(1.0), glow * 0.3), min(opacity, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** Shows what the scripts of a map do, and where. In the game, most of these places are invisible. */
export function createScriptMarkers(markers: ScriptMarker[], origin: Vector3) {
  const group = new Group();
  const sphere = new SphereGeometry(1, 48, 32);
  const signs = new Map<string, Sign>();
  const arrowHead = drawArrowHead();
  const arrows: ReturnType<typeof createArrow>[] = [];
  const places: { picked: PickedObject; kinds: Kind[]; ball: Mesh<SphereGeometry, ShaderMaterial>; sprite: Sprite }[] = [];
  const lines = new Map<ScriptMarker, Line2>();

  const getSign = (kinds: Kind[], isSelected = false) => {
    const key = `${kinds.join()}/${isSelected}`;
    const sign =
      signs.get(key) ??
      drawSign(
        kinds.map((kind) => KINDS[kind].icon),
        isSelected,
      );
    signs.set(key, sign);

    return sign;
  };

  /** Returns how far lines have to stay away, they would go through the sign otherwise */
  const addPlace = (kinds: Kind[], position: Position, radius: number, picked: PickedObject) => {
    const ball = new Mesh(
      sphere,
      new ShaderMaterial({
        uniforms: UniformsUtils.merge([UniformsLib.fog, { color: { value: new Color(BRAND) }, glow: { value: 0 } }]),
        vertexShader: GLOW_VERTEX,
        fragmentShader: GLOW_FRAGMENT,
        transparent: true,
        depthWrite: false,
        fog: true,
      }),
    );
    ball.scale.setScalar(radius);

    // Floats in the middle and always faces the camera, but is hidden by what is in front of it like any other object
    const { texture, ratio } = getSign(kinds);
    // Fog and brightness would change its colors, so it fades out instead
    const sprite = new Sprite(new SpriteMaterial({ map: texture, alphaTest: 0.01, depthWrite: true, fog: false, toneMapped: false }));
    const height = MathUtils.clamp(radius * SIGN_SHARE, MIN_SIGN_HEIGHT, MAX_SIGN_HEIGHT);
    sprite.scale.set(height * ratio, height, 1);

    places.push({ picked, kinds, ball, sprite });

    for (const object of [ball, sprite]) {
      object.position.copy(toView(position, origin));
      object.userData.picked = picked;
      group.add(object);
    }

    return (height * ratio) / 2 + SIGN_MARGIN;
  };

  const addArrow = (position: Position, velocity: Position | undefined, gap: number) => {
    if (!velocity) return;

    const arrow = createArrow(toView(position, origin), velocity, gap, arrowHead);
    arrows.push(arrow);
    group.add(...arrow.objects);
  };

  for (const marker of markers) {
    const radius = MathUtils.clamp(marker.size, MIN_RADIUS, MAX_RADIUS);
    const gap = addPlace(getKinds(marker), marker.position, radius, describeScriptMarker(marker));
    addArrow(marker.position, marker.boost?.velocity, gap);

    if (marker.teleport) {
      const { position, velocity } = marker.teleport;
      const exitGap = addPlace(getExitKinds(marker), position, EXIT_RADIUS, describeExit(marker));
      addArrow(position, velocity, exitGap);
      const line = createLine(toView(marker.position, origin), toView(position, origin), gap, exitGap);
      lines.set(marker, line);
      group.add(line);
    }
  }

  return {
    group,
    isEmpty: !markers.length,

    update(camera: PerspectiveCamera, maxDistance: number) {
      for (const arrow of arrows) arrow.update(camera, maxDistance);

      for (const object of group.children) {
        // The lines of teleports are far longer than what can be seen
        if (!object.userData.picked) continue;

        const distance = object.position.distanceTo(camera.position);
        object.visible = distance < maxDistance;
        if (object instanceof Sprite) object.material.opacity = MathUtils.clamp((1 - distance / maxDistance) / SIGN_FADE, 0, 1);
      }
    },

    /** Both ends of a teleport and the line between them belong together */
    select(selected?: PickedObject) {
      for (const { picked, kinds, ball, sprite } of places) {
        const isConnected = !!selected?.script && picked.script === selected.script;
        const isSelected = isConnected && !picked.isExit === !selected.isExit;

        ball.material.uniforms.glow!.value = isSelected ? SELECTED_GLOW : isConnected ? CONNECTED_GLOW : 0;
        sprite.material.map = getSign(kinds, isSelected).texture;
      }

      for (const [marker, { material }] of lines) {
        const isSelected = marker === selected?.script;
        material.opacity = isSelected ? 1 : LINE_OPACITY;
        material.linewidth = isSelected ? SELECTED_LINE_WIDTH : LINE_WIDTH;
      }
    },

    /** Everything that can be clicked */
    getTargets: (): Object3D[] => (group.visible ? group.children.filter(({ visible, userData }) => visible && userData.picked) : []),

    describe: ({ object }: Intersection): PickedObject | undefined => object.userData.picked,

    dispose() {
      arrowHead.dispose();
      for (const { texture } of signs.values()) texture.dispose();
      group.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose();
        if (object instanceof Mesh || object instanceof Sprite) (object.material as Material).dispose();
      });
    },
  };
}

/** The most important one comes first */
const getKinds = (marker: ScriptMarker) => (['teleport', 'boost', 'look', 'gameSpeed'] as const).filter((kind) => marker[kind] !== undefined || (kind === 'boost' && marker.teleport?.velocity));

const getExitKinds = ({ teleport }: ScriptMarker): Kind[] => (teleport?.velocity ? ['exit', 'boost'] : ['exit']);

const getName = (kinds: Kind[]) => kinds.map((kind) => KINDS[kind].label).join(' / ');

const describePush = (velocity?: Position) => velocity && `Pushes the vehicle at ${toKmh(velocity)} km/h`;

function describeBoost({ boost }: ScriptMarker) {
  if (boost?.factor) return `Speed: ${describeFactor(boost.factor).toLowerCase()}`;

  return describePush(boost?.velocity);
}

export function describeScriptMarker(marker: ScriptMarker): PickedObject {
  const exitPush = describePush(marker.teleport?.velocity);
  const details = [
    describeBoost(marker),
    marker.gameSpeed !== undefined && `Game speed ${round(marker.gameSpeed)}×`,
    marker.teleport && `${formatDistance(marker)} away`,
    exitPush && `${exitPush} at the destination`,
  ];

  return {
    name: getName(getKinds(marker)),
    detail: details.filter(Boolean).join(' · ') || 'Changes the sky and the fog',
    properties: getMarkerProperties(marker),
    script: marker,
  };
}

export function describeExit(marker: ScriptMarker): PickedObject {
  return { name: getName(getExitKinds(marker)), detail: describePush(marker.teleport?.velocity) ?? 'Teleport', properties: getExitProperties(marker), script: marker, isExit: true };
}

const round = (value: number) => Number(value.toFixed(2));

function formatDistance({ position, teleport }: ScriptMarker) {
  const meters = Math.hypot(...position.map((value, axis) => value - teleport!.position[axis]!));

  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

/** Points to where the car is pushed, and is longer for a higher speed */
function createArrow(position: Vector3, velocity: Position, gap: number, headTexture: CanvasTexture) {
  const direction = toView(velocity, new Vector3());
  const length = MathUtils.clamp(direction.length() * ARROW_LENGTH, MIN_ARROW_LENGTH, MAX_ARROW_LENGTH);
  direction.normalize();
  const start = position.clone().addScaledVector(direction, gap);
  const tip = start.clone().addScaledVector(direction, length);

  const shaft = new Line2(
    new LineGeometry().setPositions([...start.toArray(), ...tip.toArray()]),
    new LineMaterial({ color: BRAND_LIGHT, worldUnits: true, linewidth: ARROW_WIDTH, fog: true, toneMapped: false }),
  );
  const head = new Sprite(new SpriteMaterial({ map: headTexture, alphaTest: 0.01, toneMapped: false }));
  head.position.copy(tip);
  head.scale.setScalar(ARROW_HEAD_SIZE);
  // The tip is the end of the shaft, and what the head turns around
  head.center.set(1 - ARROW_WIDTH / ARROW_HEAD_SIZE, 0.5);

  return {
    objects: [shaft, head],

    update(camera: PerspectiveCamera, maxDistance: number) {
      shaft.visible = head.visible = tip.distanceTo(camera.position) < maxDistance;

      // Flat on the screen, so it can be recognized from every side
      const from = tip.clone().addScaledVector(direction, -ARROW_HEAD_SIZE).project(camera);
      const to = tip.clone().project(camera);
      head.material.rotation = Math.atan2(to.y - from.y, (to.x - from.x) * camera.aspect);
    },
  };
}

/** Pointing to the right, with the same width as the shaft */
function drawArrowHead() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ARROW_HEAD_PIXELS;
  const context = canvas.getContext('2d')!;
  const width = (ARROW_WIDTH / ARROW_HEAD_SIZE) * ARROW_HEAD_PIXELS;
  const tip = ARROW_HEAD_PIXELS - width;

  context.lineWidth = width;
  context.lineCap = context.lineJoin = 'round';
  context.strokeStyle = BRAND_LIGHT;
  context.moveTo(tip * 0.55, ARROW_HEAD_PIXELS / 2 - tip * 0.42);
  context.lineTo(tip, ARROW_HEAD_PIXELS / 2);
  context.lineTo(tip * 0.55, ARROW_HEAD_PIXELS / 2 + tip * 0.42);
  context.stroke();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;

  return texture;
}

function createLine(from: Vector3, to: Vector3, startGap: number, endGap: number) {
  const direction = to.clone().sub(from).normalize();
  from.addScaledVector(direction, startGap);
  to.addScaledVector(direction, -endGap);

  const geometry = new LineGeometry().setPositions([...from.toArray(), ...to.toArray()]);
  const line = new Line2(geometry, new LineMaterial({ color: BRAND_LIGHT, linewidth: LINE_WIDTH, transparent: true, opacity: LINE_OPACITY, depthWrite: false, fog: true }));
  // Its middle can be out of sight while the rest is not
  line.frustumCulled = false;

  return line;
}

/** One tile for everything that happens */
function drawSign(icons: IconDefinition[], isSelected: boolean): Sign {
  const width = icons.length * SIGN.size + (icons.length - 1) * SIGN.gap;
  const canvas = document.createElement('canvas');
  canvas.width = width * SIGN_SCALE;
  canvas.height = SIGN.size * SIGN_SCALE;
  const context = canvas.getContext('2d')!;
  context.scale(SIGN_SCALE, SIGN_SCALE);

  for (const { icon } of icons) {
    drawTile(context, icon, isSelected);
    context.translate(SIGN.size + SIGN.gap, 0);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  return { texture, ratio: width / SIGN.size };
}

function drawTile(context: CanvasRenderingContext2D, [width, height, , , path]: IconDefinition['icon'], isSelected: boolean) {
  context.beginPath();
  context.roundRect(0, 0, SIGN.size, SIGN.size, SIGN.radius);
  context.fillStyle = TILE;
  context.fill();
  if (isSelected) drawBorder(context);

  const scale = SIGN.icon / Math.max(width, height);
  context.save();
  context.translate((SIGN.size - width * scale) / 2, (SIGN.size - height * scale) / 2);
  context.scale(scale, scale);
  context.fillStyle = BRAND_LIGHT;
  context.fill(new Path2D([path].flat().join(' ')));
  context.restore();
}

/** Inside of the tile, so it keeps its size */
function drawBorder(context: CanvasRenderingContext2D) {
  const inset = SIGN_BORDER / 2;
  context.beginPath();
  context.roundRect(inset, inset, SIGN.size - SIGN_BORDER, SIGN.size - SIGN_BORDER, SIGN.radius - inset);
  context.lineWidth = SIGN_BORDER;
  context.strokeStyle = '#ffffff';
  context.stroke();
}
