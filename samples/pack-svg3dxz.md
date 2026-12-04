# Rebuild `.svg3dxz` sample packages

Packages are produced by **svg3dx-core** (not a second zip implementation):

```bash
cargo run -p svg3dx-core --example pack_svg3dxz -- --samples-dir path/to/svg3dx/samples
# or a single draft folder:
cargo run -p svg3dx-core --example pack_svg3dxz -- --samples-dir path/to/svg3dx/samples/draft-0.2
```

Loose samples and packages both use document/package-relative `assets/…`. Each draft folder keeps its own `assets/` sidecars next to the `.svg3dx` files.

This writes under each draft folder that has matching loose samples:

- `{draft}-gltf.svg3dxz` — `main.svg3dx` from `{draft}-gltf.svg3dx` + `assets/bunny.glb`
- `{draft}-gltf-if.svg3dxz` — `main.svg3dx` from `{draft}-gltf-if.svg3dx` + `bunny.glb` / `bunny-lod0.glb`
- `{draft}-materials-maps.svg3dxz` — from `{draft}-materials-maps.svg3dx` + `assets/metal-plates-*.jpg`
