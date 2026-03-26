# AnnData React Viewer

## Project Purpose

A browser-based 3D visualization of AnnData (.h5ad) objects using Three.js (@react-three/fiber)
and h5wasm for in-browser HDF5 file loading.

## Design Reference Images

Two reference images informed the layout design (stored in the user's image cache and no longer
needed to be reloaded):

### Image 1: Sketchbook Drawing (hand-drawn, bottom of page)

A perspective/isometric 3D sketch showing the AnnData structure as physical 3D panels:

- **X**: Large flat horizontal panel at center, labeled "X" — the main expression matrix (n_obs rows × n_vars cols)
- **layers**: Cards stacked below X, each shifted slightly right and back to show depth — represent alternative matrices (same shape as X)
- **obs**: A tall vertical slab attached to the right side of X — represents per-cell metadata (n_obs rows × metadata cols)
- **var**: A flat shallow slab attached to the top of X — represents per-gene metadata (n_vars cols × metadata cols)
- **obsm** (left side): Narrow vertical panels stacked to the left of X, perpendicular to X — dimensionality reduction embeddings (e.g. PCA, UMAP). "PCA" is visible as a label on one panel.
- **embedding**: A tall thin column rising above the var slab — appears to represent a specific embedding tower
- Overall aesthetic: desk/table metaphor, layers like physical pages

### Image 2: Official AnnData Diagram (2D flat layout)

The canonical anndata.readthedocs.io component diagram showing spatial arrangement:

- **X** (green, center): n_obs × n_vars main matrix
- **obs** (gold/yellow, right): n_obs rows metadata table
- **var** (blue, top-center): n_vars columns metadata table (shown above X)
- **obsm** (orange, left of X): stacked panels, each n_obs × k (embedding matrices)
- **obsp** (red/salmon, far left): stacked n_obs × n_obs pairwise matrices
- **layers** (label below X): same shape as X, stacked under it
- **varm** (dark teal, below var): stacked n_vars × k variable embeddings
- **varp** (purple, below varm): stacked n_vars × n_vars variable pairwise matrices
- **uns** ({...}, lower left): unstructured dict — not visualized as a matrix

Axis labels: `obs_names` (horizontal yellow bar, left of obs), `var_names` (horizontal blue bar, top of X)

## 3D Scene Layout

The implemented 3D layout follows the sketch (bottom-page drawing):

```
                [var — wide shallow slab above X]
                     [varm — thin slabs stacked above var]
[obsm panels]   [        X matrix        ]  [obs slab]
                [layers — stacked below X]
```

**Coordinate system:** +X axis = right (n_vars direction), +Y axis = up (n_obs direction)

**Colors:**
- X: `#6aac35` (green)
- obs: `#f5a623` (gold)
- var: `#4a90d9` (blue)
- obsm: `#e8832a` (orange)
- varm: `#1a5276` (dark teal)
- layers: `#4a9c2b`, `#3d8a20`, `#327815`, `#27660a` (darkening greens)

**Camera:** position `[8, 6, 12]`, fov 45, with OrbitControls

## Key Implementation Notes

### h5wasm WASM loading
- `vite.config.ts` excludes h5wasm from Vite pre-bundling: `optimizeDeps: { exclude: ['h5wasm'] }`
- The WASM binary is fetched at runtime; `await h5wasm.ready` must complete before any File operations
- Files are written to the virtual FS at `/work/data.h5ad`, then closed and unlinked after reading

### Sparse vs dense X
- Dense X: `f.get('X')` returns a `Dataset` with `.shape` property
- Sparse X (CSR/CSC): `f.get('X')` returns a `Group`; read `f.get('X/shape').value` for `[n_obs, n_vars]`

### Demo mode
When no file is loaded, a placeholder with realistic PBMC 3k dimensions is shown with 50% opacity.

## File Structure

```
src/
  types/anndata.ts          — AnnDataMetadata, LoadingState TypeScript interfaces
  hooks/useH5AD.ts          — File loading hook using h5wasm
  components/
    DataPanel.tsx           — Reusable 3D labeled box component (@react-three/fiber)
    AnnDataScene.tsx        — Full scene with layout math and demo data
  App.tsx                   — Top-level layout: header with file upload + 3D canvas
```
