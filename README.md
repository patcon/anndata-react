# anndata-react

An interactive 3D visualization of [AnnData](https://anndata.readthedocs.io/) objects in the browser. Upload any `.h5ad` file and explore its structure as a live 3D scene.

## What it shows

Each component of the AnnData object is rendered as a labeled 3D panel:

| Component | Description | Position in scene |
|-----------|-------------|-------------------|
| **X** | Main expression matrix (n_obs × n_vars) | Center |
| **obs** | Cell/observation metadata | Right slab |
| **var** | Gene/variable metadata | Top slab |
| **obsm** | Embeddings (PCA, UMAP, …) | Left stack, one panel per key |
| **varm** | Variable embeddings | Above var, one panel per key |
| **layers** | Alternative matrices (counts, normalized, …) | Stacked below X |

Panels scale proportionally to actual data dimensions once a file is loaded. Before loading, a demo scene uses realistic PBMC 3k proportions (2,638 obs × 1,838 vars).

## Usage

```bash
npm install
npm run dev
```

Open `http://localhost:5173`, then click **Open .h5ad file** to load any AnnData file.

- Drag to rotate
- Scroll to zoom
- Right-click drag to pan
- Hover over a panel to see its dimensions

## How it works

- **[h5wasm](https://github.com/usnistgov/h5wasm)** reads `.h5ad` files entirely in the browser via WebAssembly — no server needed. Only metadata (shapes and key names) is loaded, not the full expression matrix.
- **[@react-three/fiber](https://docs.pmnd.rs/react-three-fiber)** renders the Three.js scene declaratively in React.
- **[@react-three/drei](https://github.com/pmndrs/drei)** provides OrbitControls, Text labels, and HTML tooltips.

## Tech stack

- React 19 + TypeScript + Vite
- Three.js via @react-three/fiber + @react-three/drei
- h5wasm (HDF5 in WebAssembly)
