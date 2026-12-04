# Sample asset attribution

## Stanford Bunny (`bunny.glb`, `bunny-lod0.glb`)

Original Stanford Bunny scan © Stanford University Computer Graphics Laboratory.
Source binary used for regeneration: <https://github.com/N8python/goodGodRays> (`bunny.glb`).
`bunny-lod0.glb` is a grid-clustered low-poly LOD for svg3dx `s3dx:if` demos.

Rebuild:

```bash
node scripts/gen-gltf-samples.mjs
```

## ambientCG MetalPlates006 (`metal-plates-*.jpg`)

PBR maps from [ambientCG MetalPlates006](https://ambientcg.com/a/MetalPlates006) (CC0 1.0).
Sample sidecars are 512² JPEGs derived from the official 1K-JPG pack:

- `metal-plates-color.jpg` ← Color
- `metal-plates-normal.jpg` ← NormalGL
- `metal-plates-orm.jpg` ← packed ORM (R=1, G=Roughness, B=Metalness; pack has no AO)

Used by `draft-0.2-materials-maps.svg3dx` / `.svg3dxz`.
