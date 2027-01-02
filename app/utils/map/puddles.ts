/**
 * How wet a road is at a place in meters, from damp to a puddle.
 * Needs a function getNoise, which the materials already have.
 */
export const PUDDLES_FRAGMENT = /* glsl */ `
  float getWetness(vec2 place) {
    // Puddles would be round without this
    vec2 bent = place + (vec2(getNoise(place * 0.5 + 17.0), getNoise(place * 0.5 + 43.0)) - 0.5) * 2.5;
    float depth = getNoise(bent * 0.22) * 0.6 + getNoise(bent * 0.6) * 0.28 + getNoise(place * 2.3) * 0.12;
    // Softer in the distance, the borders would flicker otherwise
    float border = 0.03 + fwidth(depth);

    return mix(0.12, 1.0, smoothstep(0.5 - border, 0.5 + border, depth));
  }
`;
