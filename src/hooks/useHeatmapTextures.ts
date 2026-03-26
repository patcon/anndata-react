import { useState, useEffect, useRef } from 'react'
import h5wasm from 'h5wasm'
import { CanvasTexture, NearestFilter } from 'three'
import { paintHeatmapCanvas } from '../utils/heatmap'
import type { AnnDataMetadata, HeatmapSample, HeatmapTextureMap } from '../types/anndata'

const MAX_SAMPLE = 256

function computeStride(dim: number, maxSamples = MAX_SAMPLE): number {
  return Math.max(1, Math.floor(dim / maxSamples))
}

function sampledSize(dim: number, stride: number): number {
  return Math.ceil(dim / stride)
}

async function readDenseMatrix(
  f: InstanceType<typeof h5wasm.File>,
  path: string,
  n_obs: number,
  n_vars: number,
  maxRowSamples = MAX_SAMPLE,
): Promise<HeatmapSample> {
  const rowStride = computeStride(n_obs, maxRowSamples)
  const colStride = computeStride(n_vars)
  const outRows = sampledSize(n_obs, rowStride)
  const outCols = sampledSize(n_vars, colStride)
  const data = new Float32Array(outRows * outCols)

  const ds = f.get(path) as InstanceType<typeof h5wasm.Dataset>

  let outRow = 0
  for (let r = 0; r < n_obs; r += rowStride) {
    const rowData = ds.slice([[r, r + 1], [0, n_vars]]) as Float32Array | Int32Array | number[]
    let outCol = 0
    for (let c = 0; c < n_vars; c += colStride) {
      data[outRow * outCols + outCol] = Number(rowData[c])
      outCol++
    }
    outRow++
  }

  return { data, rows: outRows, cols: outCols }
}

async function readSparseCSRMatrix(
  f: InstanceType<typeof h5wasm.File>,
  path: string,
  n_obs: number,
  n_vars: number,
  maxRowSamples = MAX_SAMPLE,
): Promise<HeatmapSample> {
  const rowStride = computeStride(n_obs, maxRowSamples)
  const colStride = computeStride(n_vars)
  const outRows = sampledSize(n_obs, rowStride)
  const outCols = sampledSize(n_vars, colStride)
  const data = new Float32Array(outRows * outCols)  // all zeros = sparse default

  const indptrDs = f.get(`${path}/indptr`) as InstanceType<typeof h5wasm.Dataset>
  const indptr = indptrDs.value as Int32Array | BigInt64Array

  const dataDs = f.get(`${path}/data`) as InstanceType<typeof h5wasm.Dataset>
  const indicesDs = f.get(`${path}/indices`) as InstanceType<typeof h5wasm.Dataset>

  let outRow = 0
  for (let r = 0; r < n_obs; r += rowStride) {
    const start = Number(indptr[r])
    const end = Number(indptr[r + 1])
    if (end > start) {
      const rowVals = dataDs.slice([[start, end]]) as Float32Array | Int32Array
      const rowIdxs = indicesDs.slice([[start, end]]) as Int32Array | Uint32Array

      // Build sparse row sampled by colStride
      let outCol = 0
      for (let c = 0; c < n_vars; c += colStride) {
        // Find if column c has a non-zero value in this row
        // (linear scan within row — acceptable since rows are typically sparse)
        let val = 0
        for (let k = 0; k < rowIdxs.length; k++) {
          if (Number(rowIdxs[k]) === c) {
            val = Number(rowVals[k])
            break
          }
        }
        data[outRow * outCols + outCol] = val
        outCol++
      }
    }
    outRow++
  }

  return { data, rows: outRows, cols: outCols }
}

async function readMatrix(
  f: InstanceType<typeof h5wasm.File>,
  path: string,
  n_obs: number,
  n_vars: number,
  maxRowSamples = MAX_SAMPLE,
): Promise<HeatmapSample | null> {
  try {
    const item = f.get(path)
    if (item instanceof h5wasm.Dataset) {
      return await readDenseMatrix(f, path, n_obs, n_vars, maxRowSamples)
    } else if (item instanceof h5wasm.Group) {
      // Check encoding type — only CSR supported
      const encType = (item as InstanceType<typeof h5wasm.Group>).attrs?.['encoding-type']
      if (encType && String(encType) === 'csc_matrix') {
        console.warn(`${path} is CSC format — heatmap not supported, skipping`)
        return null
      }
      return await readSparseCSRMatrix(f, path, n_obs, n_vars, maxRowSamples)
    }
  } catch (err) {
    console.warn(`Failed to read matrix at ${path}:`, err)
  }
  return null
}

function makeSharpTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const tex = new CanvasTexture(canvas)
  tex.magFilter = NearestFilter
  tex.minFilter = NearestFilter
  tex.generateMipmaps = false
  return tex
}

function buildTextures(
  raw: { X: HeatmapSample | null; layers: Record<string, HeatmapSample | null> },
  nanTransparent: boolean,
): HeatmapTextureMap {
  const xTex = raw.X
    ? makeSharpTexture(paintHeatmapCanvas(raw.X.data, raw.X.rows, raw.X.cols, nanTransparent))
    : null
  const layerTexs: Record<string, CanvasTexture | null> = {}
  for (const [key, sample] of Object.entries(raw.layers)) {
    layerTexs[key] = sample
      ? makeSharpTexture(paintHeatmapCanvas(sample.data, sample.rows, sample.cols, nanTransparent))
      : null
  }
  return { X: xTex, layers: layerTexs }
}

function disposeTextures(textures: HeatmapTextureMap | null) {
  if (!textures) return
  textures.X?.dispose()
  for (const t of Object.values(textures.layers)) t?.dispose()
}

interface RawData {
  X: HeatmapSample | null
  layers: Record<string, HeatmapSample | null>
}

export function useHeatmapTextures(
  file: File | null,
  metadata: AnnDataMetadata | null,
  nanTransparent: boolean,
  maxRowSamples = MAX_SAMPLE,
): { textures: HeatmapTextureMap | null; status: 'idle' | 'loading' | 'ready' | 'error' } {
  const [textures, setTextures] = useState<HeatmapTextureMap | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const rawRef = useRef<RawData | null>(null)

  // Re-read HDF5 when file or metadata changes
  useEffect(() => {
    if (!file || !metadata) {
      setTextures(null)
      setStatus('idle')
      rawRef.current = null
      return
    }

    let cancelled = false

    async function load() {
      setStatus('loading')
      try {
        const buffer = await file!.arrayBuffer()
        const Module = await h5wasm.ready
        const { FS } = Module

        try { FS.mkdir('/work') } catch { /* already exists */ }
        FS.writeFile('/work/data.h5ad', new Uint8Array(buffer))

        const f = new h5wasm.File('/work/data.h5ad', 'r')
        const { n_obs, n_vars } = metadata!.dims

        const xSample = await readMatrix(f, 'X', n_obs, n_vars, maxRowSamples)
        const layerSamples: Record<string, HeatmapSample | null> = {}
        for (const key of metadata!.layerKeys) {
          layerSamples[key] = await readMatrix(f, `layers/${key}`, n_obs, n_vars, maxRowSamples)
        }

        f.close()
        FS.unlink('/work/data.h5ad')

        if (cancelled) return

        rawRef.current = { X: xSample, layers: layerSamples }
        const newTextures = buildTextures(rawRef.current, nanTransparent)
        setTextures(prev => { disposeTextures(prev); return newTextures })
        setStatus('ready')
      } catch (err) {
        console.error('useHeatmapTextures error:', err)
        if (!cancelled) setStatus('error')
      }
    }

    load()
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, metadata])

  // Repaint canvases when nanTransparent changes (no re-read)
  useEffect(() => {
    if (!rawRef.current) return
    const newTextures = buildTextures(rawRef.current, nanTransparent)
    setTextures(prev => { disposeTextures(prev); return newTextures })
  }, [nanTransparent])

  return { textures, status }
}
