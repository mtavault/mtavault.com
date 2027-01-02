import { HalfFloatType, Matrix4, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Texture } from 'three';
import { createScreenMaterial, type Screen } from './screen';
import type { Surfaces } from './surfaces';

/** Pixels from top to bottom. Reflections on a road are soft, so nobody can see that they are smaller than the picture. */
const MAX_HEIGHT = 720;
/** How much of the light a wet road reflects */
const STRENGTH = 0.25;
/** The same for puddles, which only cover a part of the road */
const PUDDLE_STRENGTH = 0.6;
/** Meters */
const MAX_DISTANCE = 400;
const STEPS = 48;

/** Follows the light back to where it comes from. Only finds what is visible in the picture. */
const REFLECT_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform sampler2D surface;
  uniform sampler2D depth;
  uniform mat4 projection;
  uniform mat4 inverseProjection;
  uniform float near;
  varying vec2 vPlace;

  vec3 getView(vec2 place, float value) {
    vec4 view = inverseProjection * vec4(vec3(place, value) * 2.0 - 1.0, 1.0);

    return view.xyz / view.w;
  }

  float getSpace(vec2 place) {
    return -getView(place, textureLod(depth, place, 0.0).r).z;
  }

  vec3 getLight(vec2 place) {
    return pow(texture2D(source, place).rgb, vec3(2.2));
  }

  void main() {
    vec4 ground = texture2D(surface, vPlace);
    gl_FragColor = vec4(0.0);
    if (ground.a < 0.01) return;

    // Roads without a reflection also count, they would get the one next to them otherwise
    gl_FragColor.a = 1.0;
    vec3 start = getView(vPlace, texture2D(depth, vPlace).r);
    vec3 view = normalize(start);
    vec3 normal = normalize(ground.rgb);
    vec3 way = reflect(view, normal);
    start += normal * (0.02 - start.z * 0.002);

    float reach = ${MAX_DISTANCE.toFixed(1)};
    if (start.z + way.z * reach > -near) reach = (-near - start.z) / way.z;
    vec4 from = projection * vec4(start, 1.0);
    vec4 to = projection * vec4(start + way * reach, 1.0);
    vec2 fromPlace = from.xy / from.w * 0.5 + 0.5;
    vec2 line = to.xy / to.w * 0.5 + 0.5 - fromPlace;
    // Ends at the edge of the picture
    vec2 edges = (step(0.0, line) - fromPlace) / (abs(line) + 0.00001) * sign(line + 0.000001);
    float end = clamp(min(edges.x, edges.y), 0.0, 1.0);

    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float last = 0.0;
    float lastSpace = from.w;
    float found = -1.0;

    for (int i = 0; i < ${STEPS}; i++) {
      float share = end * (float(i) + 0.3 + 0.7 * noise) / ${STEPS.toFixed(1)};
      float space = 1.0 / mix(1.0 / from.w, 1.0 / to.w, share);
      float behind = space - getSpace(fromPlace + line * share);

      if (behind > 0.0 && behind < max(1.0, abs(space - lastSpace) * 1.5)) {
        found = share;
        break;
      }

      last = share;
      lastSpace = space;
    }

    if (found >= 0.0) {
      for (int i = 0; i < 5; i++) {
        float middle = (last + found) * 0.5;
        float space = 1.0 / mix(1.0 / from.w, 1.0 / to.w, middle);
        if (space > getSpace(fromPlace + line * middle)) found = middle;
        else last = middle;
      }
    } else {
      // Nothing is in the way, so it comes from the sky
      if (texture2D(depth, fromPlace + line * end * 0.999).r < 1.0) return;
      found = end * 0.999;
    }

    vec2 place = fromPlace + line * found;
    vec2 border = smoothstep(0.0, 0.12, min(place, 1.0 - place));
    float angle = 0.2 + 0.8 * pow(1.0 - max(dot(-view, normal), 0.0), 3.0);
    gl_FragColor.rgb = getLight(place) * border.x * border.y * angle;
  }
`;

/** Roads are rough, only puddles are a clear mirror. It also hides the single steps. */
const BLUR_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 offset;
  varying vec2 vPlace;

  void main() {
    vec4 color = vec4(0.0);
    for (int i = -4; i <= 4; i++) {
      float weight = exp(-float(i * i) / 8.0);
      color += texture2D(source, vPlace + offset * float(i)) * weight;
    }

    gl_FragColor = color.a > 0.0 ? vec4(color.rgb / color.a, 1.0) : vec4(0.0);
  }
`;

const ADD_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform sampler2D surface;
  uniform sampler2D reflections;
  uniform sampler2D clearReflections;
  uniform vec2 pixel;
  varying vec2 vPlace;

  /** Only as soft as needed to hide the single steps */
  vec3 getClearReflection() {
    vec4 color = vec4(0.0);
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) color += texture2D(clearReflections, vPlace + vec2(x, y) * pixel);
    }

    return color.rgb / max(color.a, 0.001);
  }

  void main() {
    vec4 picture = texture2D(source, vPlace);
    vec3 color = pow(picture.rgb, vec3(2.2));
    float wetness = texture2D(surface, vPlace).a;
    float puddle = smoothstep(0.3, 1.0, wetness);
    vec3 reflection = mix(texture2D(reflections, vPlace).rgb, getClearReflection(), puddle);
    // A wet road is darker
    color *= 1.0 - 0.35 * wetness;
    color += min(reflection * wetness * mix(${STRENGTH}, ${PUDDLE_STRENGTH}, puddle), 1.0) * (1.0 - color);

    gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)), picture.a);
  }
`;

/** Lets roads look like after rain. Works with the finished picture. */
export function createReflectiveRoads(screen: Screen) {
  const reflect = createScreenMaterial(REFLECT_FRAGMENT, {
    source: { value: null },
    surface: { value: null },
    depth: { value: null },
    projection: { value: new Matrix4() },
    inverseProjection: { value: new Matrix4() },
    near: { value: 0 },
  });
  const blur = createScreenMaterial(BLUR_FRAGMENT, { source: { value: null }, offset: { value: new Vector2() } });
  const add = createScreenMaterial(ADD_FRAGMENT, {
    source: { value: null },
    surface: { value: null },
    reflections: { value: null },
    clearReflections: { value: null },
    pixel: { value: new Vector2() },
  });
  const createTarget = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const targets = [createTarget(), createTarget(), createTarget()] as const;

  return {
    draw(source: Texture, { surface, depth }: Surfaces, camera: PerspectiveCamera, target: WebGLRenderTarget) {
      const height = Math.min(MAX_HEIGHT, target.height);
      const width = Math.round((target.width / target.height) * height);
      const [clear, half, soft] = targets;
      targets.forEach((small) => small.setSize(width, height));

      reflect.uniforms.source!.value = add.uniforms.source!.value = source;
      reflect.uniforms.surface!.value = add.uniforms.surface!.value = surface;
      reflect.uniforms.depth!.value = depth;
      reflect.uniforms.projection!.value.copy(camera.projectionMatrix);
      reflect.uniforms.inverseProjection!.value.copy(camera.projectionMatrixInverse);
      reflect.uniforms.near!.value = camera.near;
      screen.draw(reflect, clear);

      blur.uniforms.source!.value = clear.texture;
      blur.uniforms.offset!.value.set(1.8 / width, 0);
      screen.draw(blur, half);
      blur.uniforms.source!.value = half.texture;
      // Light on a wet road is mostly stretched towards the camera
      blur.uniforms.offset!.value.set(0, 2.2 / height);
      screen.draw(blur, soft);

      add.uniforms.reflections!.value = soft.texture;
      add.uniforms.clearReflections!.value = clear.texture;
      add.uniforms.pixel!.value.set(1 / width, 1 / height);
      screen.draw(add, target);
    },

    dispose() {
      targets.forEach((target) => target.dispose());
      [reflect, blur, add].forEach((material) => material.dispose());
    },
  };
}
