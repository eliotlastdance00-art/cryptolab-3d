import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, type CanvasTexture, type Points } from 'three';
import { createGlyphMaterial, glyphUniforms, seeded, STORY_COLORS } from './glyphs';

/** Distant hex digits all around: the "data world" the story happens in. */
export function Starfield({
  atlas,
  count,
  motion,
}: {
  atlas: CanvasTexture;
  count: number;
  motion: boolean;
}) {
  const geometry = useMemo(() => {
    const rand = seeded(1231006505);
    const positions = new Float32Array(count * 3);
    const glyphs = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // Uniform on a thick spherical shell, radius 14–34.
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const r = 14 + rand() * 20;
      const s = Math.sqrt(1 - u * u);
      positions.set([r * s * Math.cos(phi), r * u * 0.6 + 2, r * s * Math.sin(phi)], i * 3);
      glyphs.set([Math.floor(rand() * 16)], i);
      seeds.set([rand()], i);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(positions, 3));
    g.setAttribute('glyph', new BufferAttribute(glyphs, 1));
    g.setAttribute('seed', new BufferAttribute(seeds, 1));
    return g;
  }, [count]);
  const material = useMemo(() => {
    const m = createGlyphMaterial(atlas, STORY_COLORS.structure, 70);
    glyphUniforms(m).uOpacity.value = 0.45;
    return m;
  }, [atlas]);
  const points = useRef<Points>(null);
  useEffect(() => () => (geometry.dispose(), material.dispose()), [geometry, material]);
  useFrame((state) => {
    if (!points.current) return;
    const u = glyphUniforms(points.current.material);
    u.uTime.value = motion ? state.clock.elapsedTime * 0.3 : 0;
    u.uMotion.value = motion ? 1 : 0;
  });
  return <points ref={points} geometry={geometry} material={material} />;
}
