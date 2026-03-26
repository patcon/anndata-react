import { useState, useCallback } from 'react'
import h5wasm from 'h5wasm'
import type { AnnDataMetadata, LoadingState } from '../types/anndata'

function safeKeys(f: InstanceType<typeof h5wasm.File>, path: string): string[] {
  try {
    const item = f.get(path)
    if (item && 'keys' in item) {
      return (item as InstanceType<typeof h5wasm.Group>).keys()
    }
  } catch {
    // path doesn't exist
  }
  return []
}

export function useH5AD() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'idle' })

  const loadFile = useCallback(async (file: File) => {
    setLoadingState({ status: 'loading', progress: 'Reading file...' })

    try {
      const buffer = await file.arrayBuffer()
      setLoadingState({ status: 'loading', progress: 'Initializing HDF5 reader...' })

      const Module = await h5wasm.ready
      const { FS } = Module

      try {
        FS.mkdir('/work')
      } catch {
        // dir may already exist
      }

      FS.writeFile('/work/data.h5ad', new Uint8Array(buffer))
      setLoadingState({ status: 'loading', progress: 'Parsing structure...' })

      const f = new h5wasm.File('/work/data.h5ad', 'r')

      // Determine n_obs and n_vars from X
      let n_obs = 0
      let n_vars = 0
      try {
        const x = f.get('X')
        if (x instanceof h5wasm.Dataset) {
          const shape = (x as InstanceType<typeof h5wasm.Dataset>).shape
          if (shape) {
            n_obs = shape[0]
            n_vars = shape[1]
          }
        } else if (x instanceof h5wasm.Group) {
          // Sparse matrix — shape stored as dataset
          const shapeDs = f.get('X/shape')
          if (shapeDs instanceof h5wasm.Dataset) {
            const shape = (shapeDs as InstanceType<typeof h5wasm.Dataset>).value as Int32Array | BigInt64Array
            n_obs = Number(shape[0])
            n_vars = Number(shape[1])
          }
        }
      } catch {
        // X may not exist or have unusual encoding
      }

      const layerKeys = safeKeys(f, 'layers')
      const obsmKeys = safeKeys(f, 'obsm')
      const varmKeys = safeKeys(f, 'varm')
      const obspKeys = safeKeys(f, 'obsp')
      const varpKeys = safeKeys(f, 'varp')
      const obsColCount = safeKeys(f, 'obs').length
      const varColCount = safeKeys(f, 'var').length

      function readDims(group: string, keys: string[]): Record<string, number> {
        const dims: Record<string, number> = {}
        for (const key of keys) {
          try {
            const ds = f.get(`${group}/${key}`)
            if (ds instanceof h5wasm.Dataset) {
              const shape = (ds as InstanceType<typeof h5wasm.Dataset>).shape
              dims[key] = shape ? shape[shape.length - 1] : 1
            }
          } catch { /* skip */ }
        }
        return dims
      }

      const obsmDims = readDims('obsm', obsmKeys)
      const varmDims = readDims('varm', varmKeys)

      f.close()
      FS.unlink('/work/data.h5ad')

      const metadata: AnnDataMetadata = {
        dims: { n_obs, n_vars },
        layerKeys,
        obsmKeys,
        varmKeys,
        obspKeys,
        varpKeys,
        obsmDims,
        varmDims,
        obsColCount,
        varColCount,
        fileName: file.name,
      }

      setLoadingState({ status: 'loaded', data: metadata })
    } catch (err) {
      setLoadingState({
        status: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  }, [])

  return { loadingState, loadFile }
}
