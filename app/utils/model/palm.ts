import { BufferGeometry, CylinderGeometry, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FRONDS = 11;
const FROND = { length: 2.7, width: 1.1 };
const TRUNK = { bottom: 0.19, top: 0.11 };
/** How far the top of the trunk leans to the side, in meters */
const LEAN = 0.5;

/** The parts of a palm tree, the leaves get their shape from the shader */
export function createPalm(height: number, rotation: number) {
  const fronds = Array.from({ length: FRONDS }, (_, index) => {
    // Every second one hangs lower
    const frond = createFrond(index % 2 ? 0.25 : 0.95);

    return frond.rotateY(rotation + (index / FRONDS) * Math.PI * 2).translate(LEAN, height, 0);
  });
  const leaves = mergeGeometries(fronds);
  fronds.forEach((frond) => frond.dispose());

  return { trunk: createTrunk(height), leaves };
}

function createTrunk(height: number): BufferGeometry {
  const trunk = new CylinderGeometry(TRUNK.top, TRUNK.bottom, height, 8, 6, true).translate(0, height / 2, 0);
  const position = trunk.attributes.position!;

  for (let i = 0; i < position.count; i++) {
    position.setX(i, position.getX(i) + LEAN * (position.getY(i) / height) ** 2);
  }

  return trunk;
}

/** Starts at the trunk, rises and then hangs down. The middle is higher than both sides. */
function createFrond(rise: number): BufferGeometry {
  const frond = new PlaneGeometry(FROND.width, 1, 2, 7);
  const position = frond.attributes.position!;

  for (let i = 0; i < position.count; i++) {
    const side = position.getX(i);
    const along = position.getY(i) + 0.5;

    position.setXYZ(i, FROND.length * along * (1 - along * 0.2), rise * along - 1.9 * along ** 2 - Math.abs(side) * 0.5, side);
  }

  frond.computeVertexNormals();

  return frond;
}
