import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Euler,
  Matrix4,
  Mesh,
  type Points,
  Quaternion,
  SphereGeometry,
  Vector3,
  type CanvasTexture,
} from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { createGlyphMaterial, glyphUniforms, seeded, STORY_COLORS } from './glyphs';

/** Position, forward tilt and scale of one body part, seated at the desk, facing −z. */
const place = (pos: [number, number, number], tiltX: number, scale: [number, number, number]) =>
  new Matrix4().compose(
    new Vector3(...pos),
    new Quaternion().setFromEuler(new Euler(tiltX, 0, 0)),
    new Vector3(...scale),
  );

/**
 * A faceless, hooded figure: only surfaces, no features. Who Satoshi is is
 * unknown, so the figure is deliberately nobody: a shape made of hex digits.
 */
const PARTS = [
  {
    geometry: new SphereGeometry(0.3, 24, 18),
    matrix: place([0, 1.62, 0.95], 0.25, [1, 1.18, 1.05]),
    points: 520,
  },
  {
    geometry: new CapsuleGeometry(0.36, 0.62, 6, 18),
    matrix: place([0, 1.02, 1.0], 0.12, [1.32, 1, 0.78]),
    points: 1250,
  },
  {
    geometry: new CapsuleGeometry(0.1, 0.62, 4, 10),
    matrix: place([-0.46, 1.04, 0.62], -1.15, [1, 1, 1]),
    points: 240,
  },
  {
    geometry: new CapsuleGeometry(0.1, 0.62, 4, 10),
    matrix: place([0.46, 1.04, 0.62], -1.15, [1, 1, 1]),
    points: 240,
  },
];

function sampleFigure(): BufferGeometry {
  const total = PARTS.reduce((n, p) => n + p.points, 0);
  const positions = new Float32Array(total * 3);
  const glyphs = new Float32Array(total);
  const seeds = new Float32Array(total);
  const rand = seeded(2009);
  const v = new Vector3();
  let i = 0;
  for (const part of PARTS) {
    const geometry = part.geometry.clone().applyMatrix4(part.matrix);
    const sampler = new MeshSurfaceSampler(new Mesh(geometry)).build();
    for (let k = 0; k < part.points; k++, i++) {
      sampler.sample(v);
      positions.set([v.x, v.y, v.z], i * 3);
      glyphs.set([Math.floor(rand() * 16)], i);
      seeds.set([rand()], i);
    }
    geometry.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('glyph', new BufferAttribute(glyphs, 1));
  g.setAttribute('seed', new BufferAttribute(seeds, 1));
  return g;
}

interface Props {
  readonly atlas: CanvasTexture;
  /** 0 → present; rises to 1 over the dissolve once the block is found. */
  readonly leaving: boolean;
  readonly motion: boolean;
}

export function SatoshiFigure({ atlas, leaving, motion }: Props) {
  const geometry = useMemo(() => sampleFigure(), []);
  const points = useRef<Points>(null);
  const material = useMemo(() => createGlyphMaterial(atlas, STORY_COLORS.data, 34), [atlas]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    if (!points.current) return;
    const u = glyphUniforms(points.current.material);
    u.uTime.value = state.clock.elapsedTime;
    u.uMotion.value = motion ? 1 : 0;
    const target = leaving ? 1 : 0;
    const d = u.uDissolve.value;
    // A slow, even leave (≈3 s); without motion it simply fades out.
    u.uDissolve.value = motion
      ? d + Math.sign(target - d) * Math.min(Math.abs(target - d), delta / 3)
      : target;
    u.uOpacity.value = motion ? 1 : 1 - u.uDissolve.value;
  });

  return <points ref={points} geometry={geometry} material={material} />;
}
