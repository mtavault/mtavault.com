import { HalfFloatType, NormalBlending, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Texture } from 'three';
import { createScreenMaterial, type Screen } from './screen';
import type { Surfaces } from './surfaces';

/** Pixels from top to bottom, what is blurred doesn't need all of them */
const MAX_HEIGHT = 900;
/** How open the lens is */
const APERTURE = 0.05;
/** The largest blur, compared to the height of the picture */
const MAX_BLUR = 0.008;
const SAMPLES = 72;
/** Around the distance of the focus, a vehicle would only be sharp in one place otherwise */
const SHARP_RANGE = 0.3;
/** Meters, the blur is made for things of this size */
const USUAL_SIZE = 5;

/** Milliseconds until the view is sharp again */
const FOCUS_DURATION = 900;
/** How fast it gets there, per second */
const FOCUS_SPEED = 7;
/** Seconds, a view that stood still would jump otherwise */
const MAX_STEP = 0.05;

/** A single object that stays sharp, no matter where it is in the picture */
export type Subject = { /** Distances in meters */ nearest: number; farthest: number; size: number };

/** Meters are turned around, so that differences far away don't matter */
const CLOSENESS = /* glsl */ `
  uniform sampler2D depth;
  uniform float near;
  uniform float far;

  float getCloseness(vec2 place) {
    return mix(1.0 / near, 1.0 / far, texture2D(depth, place).r);
  }
`;

/** What is in the middle, and rather something close than what is behind it */
const FOCUS_FRAGMENT = /* glsl */ `
  ${CLOSENESS}
  uniform float speed;

  void main() {
    float total = 0.0;
    float weights = 0.0;

    for (int i = -4; i <= 4; i++) {
      for (int j = -4; j <= 4; j++) {
        float closeness = getCloseness(vec2(0.5) + vec2(float(i) * 0.015, float(j) * 0.03));
        total += closeness * closeness * closeness;
        weights += closeness * closeness;
      }
    }

    gl_FragColor = vec4(vec3(total / max(weights, 0.000001)), speed);
  }
`;

const BLUR_FRAGMENT = /* glsl */ `
  ${CLOSENESS}
  uniform sampler2D source;
  uniform sampler2D focus;
  uniform float ratio;
  uniform float pixels;
  uniform float aperture;
  /** Between the first and the second everything is sharp, missing if the focus decides */
  uniform vec2 subject;
  varying vec2 vPlace;

  float getBlur(float closeness, vec2 sharp) {
    return min(max(max(sharp.x - closeness, closeness - sharp.y), 0.0) * aperture, ${MAX_BLUR});
  }

  void main() {
    vec2 sharp = subject.y > 0.0 ? subject : texture2D(focus, vec2(0.5)).r * vec2(${1 - SHARP_RANGE}, ${1 + SHARP_RANGE});
    float closeness = getCloseness(vPlace);
    float blur = getBlur(closeness, sharp);
    vec3 color = pow(texture2D(source, vPlace).rgb, vec3(2.2));
    float total = 1.0;
    float covered = 0.0;

    for (int i = 1; i <= ${SAMPLES}; i++) {
      float radius = ${MAX_BLUR} * sqrt(float(i) / ${SAMPLES.toFixed(1)});
      float angle = float(i) * 2.39996323;
      vec2 place = vPlace + vec2(cos(angle) / ratio, sin(angle)) * radius;
      float otherCloseness = getCloseness(place);
      float otherBlur = getBlur(otherCloseness, sharp);
      // What is behind something sharp must not reach into it
      if (otherCloseness < closeness) otherBlur = min(otherBlur, blur * 2.0);

      float weight = smoothstep(radius - 0.5 / pixels, radius + 0.5 / pixels, otherBlur);
      vec3 other = pow(texture2D(source, place).rgb, vec3(2.2));
      color += mix(color / total, other, weight);
      total += 1.0;
      if (otherCloseness > closeness * 1.1) covered += weight;
    }

    // How much of it is used instead of the sharp picture
    float amount = max(smoothstep(0.4, 1.6, blur * pixels), min(covered / ${SAMPLES.toFixed(1)} * 2.0, 1.0));
    gl_FragColor = vec4(color / total, amount);
  }
`;

const MIX_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform sampler2D blurred;
  varying vec2 vPlace;

  void main() {
    vec4 picture = texture2D(source, vPlace);
    vec4 soft = texture2D(blurred, vPlace);

    gl_FragColor = vec4(mix(picture.rgb, pow(soft.rgb, vec3(1.0 / 2.2)), soft.a), picture.a);
  }
`;

/** Like the lens of a camera, which is only sharp at one distance. It focuses on what is in the middle. */
export function createDepthOfField(screen: Screen) {
  const space = { depth: { value: null as Texture | null }, near: { value: 0 }, far: { value: 0 } };
  /** A single pixel, so the graphics card never has to send it back */
  const focused = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const small = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  // Blending moves the focus slowly
  const focus = createScreenMaterial(FOCUS_FRAGMENT, { ...space, speed: { value: 1 } }, NormalBlending);
  const blur = createScreenMaterial(BLUR_FRAGMENT, {
    ...space,
    source: { value: null },
    focus: { value: focused.texture },
    ratio: { value: 1 },
    pixels: { value: 1 },
    aperture: { value: APERTURE },
    subject: { value: new Vector2() },
  });
  const mix = createScreenMaterial(MIX_FRAGMENT, { source: { value: null }, blurred: { value: small.texture } });
  let lastTime: number | undefined;

  return {
    /** Without a time, the focus stays where it is. It is not needed for a subject. */
    draw(source: Texture, { depth }: Surfaces, camera: PerspectiveCamera, target: WebGLRenderTarget, { time, subject }: { time?: number; subject?: Subject }) {
      const height = Math.min(MAX_HEIGHT, target.height);
      small.setSize(Math.round((target.width / target.height) * height), height);
      space.depth.value = depth;
      space.near.value = camera.near;
      space.far.value = camera.far;

      if (subject) {
        blur.uniforms.subject!.value.set(1 / subject.farthest, 1 / subject.nearest);
        // Small models would be blurred much more otherwise, as the camera is closer
        blur.uniforms.aperture!.value = (APERTURE * subject.size) / USUAL_SIZE;
      } else if (time !== undefined) {
        // Starts with a sharp view
        const step = lastTime === undefined ? Infinity : Math.min((time - lastTime) / 1000, MAX_STEP);
        lastTime = time;
        focus.uniforms.speed!.value = 1 - Math.exp(-step * FOCUS_SPEED);
        screen.draw(focus, focused);
      }

      blur.uniforms.source!.value = mix.uniforms.source!.value = source;
      blur.uniforms.ratio!.value = target.width / target.height;
      blur.uniforms.pixels!.value = height;
      screen.draw(blur, small);
      screen.draw(mix, target);
    },

    dispose() {
      [focused, small].forEach((target) => target.dispose());
      [focus, blur, mix].forEach((material) => material.dispose());
    },
  };
}

/** If the focus can still move after the last change of the view */
export const isFocusing = (duration: number) => duration < FOCUS_DURATION;
