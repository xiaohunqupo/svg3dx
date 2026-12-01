# Rebuild `.svg3dxz` sample packages

Packages are produced by **svg3dx-core** (not a second zip implementation):

```bash
cargo run -p svg3dx-core --example pack_svg3dxz -- --samples-dir path/to/svg3dx/samples
# or a single draft folder:
cargo run -p svg3dx-core --example pack_svg3dxz -- --samples-dir path/to/svg3dx/samples/draft-0.2
```

Loose samples and packages both use document/package-relative `assets/…` (sidecars live under `samples/draft-0.2/assets/`). When packing an older draft folder that has no local `assets/`, the tool falls back to `draft-0.2/assets/`.

This writes under each draft folder that has glTF samples:

- `{draft}-gltf.svg3dxz` — `main.svg3dx` from `{draft}-gltf.svg3dx` + `assets/bunny.glb`
- `{draft}-gltf-if.svg3dxz` — `main.svg3dx` from `{draft}-gltf-if.svg3dx` + `bunny.glb` / `bunny-lod0.glb`
