import { AdditiveBlending, FramebufferTexture, HalfFloatType, MathUtils, Vector2, Vector3, WebGLRenderTarget, type ShaderMaterial, type Texture, type WebGLRenderer } from 'three';
import { COLOR_STYLES, type ColorStyleName } from './color-styles';
import { createScreenMaterial, type Screen } from './screen';
import { VEHICLE_ALPHA } from './vehicle-light';

/** Pixels from top to bottom. The glow is soft, so nobody can see that it is smaller than the picture. */
const MAX_GLOW_HEIGHT = 400;
const MIN_GLOW_HEIGHT = 10;

const STRENGTH = 0.55;
/** How much darker the corners are */
const VIGNETTE = 0.6;
/** Everything is bright during the day, and would glow */
const DAY_SHARE = 0.15;

/** Four places between the pixels, so that thin lines don't flicker */
const SHRINK = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 pixel;
  varying vec2 vPlace;

  vec3 getColor(vec2 offset) {
    vec4 color = texture2D(source, vPlace + pixel * offset);
    #ifdef IS_PICTURE
      if (color.a < ${((1 + VEHICLE_ALPHA) / 2).toFixed(3)}) return vec3(0.0);
    #endif

    return color.rgb;
  }

  vec3 getAverage() {
    return 0.25 * (getColor(vec2(-1.0, -1.0)) + getColor(vec2(1.0, -1.0)) + getColor(vec2(-1.0, 1.0)) + getColor(vec2(1.0, 1.0)));
  }
`;

/** What glows: bright places, and more if they have a clear color. Vehicles are left out, they are recognized by their opacity. */
const BRIGHT_FRAGMENT = /* glsl */ `
  #define IS_PICTURE
  ${SHRINK}

  void main() {
    vec3 color = pow(getAverage(), vec3(2.2));
    float highest = max(color.r, max(color.g, color.b));
    float lowest = min(color.r, min(color.g, color.b));
    float clearness = (highest - lowest) / max(highest, 0.001);
    float brightness = dot(color, vec3(0.2126, 0.7152, 0.0722));

    gl_FragColor = vec4(color * smoothstep(0.1, 0.45, brightness) * mix(0.3, 1.0, clearness), 1.0);
  }
`;

const SHRINK_FRAGMENT = /* glsl */ `
  ${SHRINK}

  void main() {
    gl_FragColor = vec4(getAverage(), 1.0);
  }
`;

/** Soft, the pixels of the smaller picture would be visible otherwise */
const ENLARGE_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 pixel;
  varying vec2 vPlace;

  void main() {
    vec3 color = texture2D(source, vPlace).rgb * 4.0;

    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        if (i == 0 && j == 0) continue;

        float weight = i == 0 || j == 0 ? 2.0 : 1.0;
        color += texture2D(source, vPlace + pixel * vec2(float(i), float(j))).rgb * weight;
      }
    }

    gl_FragColor = vec4(color / 16.0, 1.0);
  }
`;

const FINAL_FRAGMENT = /* glsl */ `
  uniform sampler2D source;
  uniform sampler2D glow;
  uniform float strength;
  uniform float saturation;
  uniform float contrast;
  uniform vec3 shadows;
  uniform vec3 lights;
  uniform float vignette;
  varying vec2 vPlace;

  vec3 addStyle(vec3 color) {
    float brightness = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(vec3(brightness), color, saturation);
    color *= mix(shadows, lights, smoothstep(0.1, 0.7, brightness));
    // Most maps are dark, the usual middle would turn them black
    color = (color - 0.25) * contrast + 0.25;

    return clamp(color, 0.0, 1.0);
  }

  void main() {
    vec4 picture = texture2D(source, vPlace);
    vec3 light = texture2D(glow, vPlace).rgb * strength;
    vec3 color = pow(picture.rgb, vec3(2.2));
    // Never more than white, bright places would lose their color otherwise
    color += light * (1.0 - color);

    color = addStyle(pow(color, vec3(1.0 / 2.2)));
    color *= 1.0 - vignette * smoothstep(0.3, 0.8, distance(vPlace, vec2(0.5)));

    gl_FragColor = vec4(color, 1.0);
  }
`;

const createMaterial = (fragmentShader: string, isAdded = false) =>
  createScreenMaterial(fragmentShader, { source: { value: null }, pixel: { value: new Vector2() } }, isAdded ? AdditiveBlending : undefined);

/** Adds something to the picture before its light and colors are changed */
type ChangePicture = (picture: Texture) => Texture;

/** Lets lights and neon shine on what is around them, and changes the colors. Works with the finished picture, so nothing else looks different. */
export function createGlow(renderer: WebGLRenderer, screen: Screen) {
  const bright = createMaterial(BRIGHT_FRAGMENT);
  const shrink = createMaterial(SHRINK_FRAGMENT);
  const enlarge = createMaterial(ENLARGE_FRAGMENT, true);
  const final = createMaterial(FINAL_FRAGMENT);
  Object.assign(final.uniforms, {
    glow: { value: null },
    strength: { value: STRENGTH },
    saturation: { value: 1 },
    contrast: { value: 1 },
    shadows: { value: new Vector3(1, 1, 1) },
    lights: { value: new Vector3(1, 1, 1) },
    vignette: { value: 0 },
  });
  const size = new Vector2();
  let strength = 1;
  let hasStyle = false;
  let hasVignette = false;
  let picture: FramebufferTexture | undefined;
  /** Each one has half the size of the one before */
  let targets: WebGLRenderTarget[] = [];

  const clear = () => {
    picture?.dispose();
    targets.forEach((target) => target.dispose());
    picture = undefined;
    targets = [];
  };

  const resize = () => {
    renderer.getDrawingBufferSize(size);
    if (picture?.image.width === size.x && picture.image.height === size.y) return;

    clear();
    picture = new FramebufferTexture(size.x, size.y);

    for (let { x, y } = size; y / 2 >= MIN_GLOW_HEIGHT;) {
      [x, y] = [Math.max(1, Math.round(x / 2)), Math.round(y / 2)];
      targets.push(new WebGLRenderTarget(x, y, { type: HalfFloatType, depthBuffer: false }));
    }
  };

  const draw = (material: ShaderMaterial, source: Texture, target: WebGLRenderTarget | null) => {
    const { width, height } = source.image as { width: number; height: number };
    material.uniforms.source!.value = source;
    material.uniforms.pixel!.value.set(1 / width, 1 / height);
    screen.draw(material, target);
  };

  const drawGlow = (source: Texture) => {
    targets.forEach((target, index) => (index ? draw(shrink, targets[index - 1]!.texture, target) : draw(bright, source, target)));

    const first = Math.max(
      targets.findIndex(({ height }) => height <= MAX_GLOW_HEIGHT),
      0,
    );
    for (let index = targets.length - 1; index > first; index--) draw(enlarge, targets[index]!.texture, targets[index - 1]!);

    final.uniforms.glow!.value = targets[first]!.texture;
  };

  /** Draws the picture again, together with everything that is added to it */
  const drawFinal = (source: Texture, darkness: number, hasGlow: boolean) => {
    if (hasGlow) drawGlow(source);
    final.uniforms.strength!.value = hasGlow ? STRENGTH * strength * MathUtils.lerp(DAY_SHARE, 1, darkness) : 0;
    draw(final, source, null);
  };

  return {
    /** 1 is the usual strength */
    setStrength(value: number) {
      strength = value;
    },

    setStyle(name: ColorStyleName) {
      const { saturation, contrast, shadows, lights } = COLOR_STYLES[name];
      hasStyle = name !== 'none';
      final.uniforms.saturation!.value = saturation;
      final.uniforms.contrast!.value = contrast;
      final.uniforms.shadows!.value.set(...shadows);
      final.uniforms.lights!.value.set(...lights);
    },

    setVignette(isOn: boolean) {
      hasVignette = isOn;
      final.uniforms.vignette!.value = isOn ? VIGNETTE : 0;
    },

    /** If the picture has to be drawn again even without the glow */
    hasColors: () => hasStyle || hasVignette,

    /** Changes what was just drawn */
    render(darkness: number, hasGlow: boolean, change: ChangePicture) {
      resize();
      if (!picture || !targets.length) return;

      // Smooth edges are only there in the finished picture
      renderer.copyFramebufferToTexture(picture);
      drawFinal(change(picture), darkness, hasGlow);
    },

    /** The same for a picture that was put together from several parts. It needs the size of the canvas. */
    renderPicture(source: Texture, darkness: number, hasGlow: boolean, change: ChangePicture) {
      resize();
      if (targets.length) drawFinal(change(source), darkness, hasGlow);
    },

    dispose() {
      clear();
      [bright, shrink, enlarge, final].forEach((material) => material.dispose());
    },
  };
}
