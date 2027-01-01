import { ShaderChunk, type Material } from 'three';

/**
 * In the game, fog gets stronger evenly with the distance. The one of three.js starts and ends softly, which hides most of it.
 * Light that is added to the picture has to fade to black, it would glow in the color of the fog otherwise.
 */
ShaderChunk.fog_fragment = /* glsl */ `
  #ifdef USE_FOG
    float fogFactor = clamp((vFogDepth - fogNear) / (fogFar - fogNear), 0.0, 1.0);

    #ifdef IS_ADDED_LIGHT
      gl_FragColor.rgb *= 1.0 - fogFactor;
    #else
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
    #endif
  #endif
`;

/** For materials that are added to the picture */
export function fadeInFog(material: Material) {
  material.defines = { ...material.defines, IS_ADDED_LIGHT: '' };
}
