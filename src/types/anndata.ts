export interface AnnDataDimensions {
  n_obs: number
  n_vars: number
}

export interface AnnDataMetadata {
  dims: AnnDataDimensions
  layerKeys: string[]
  obsmKeys: string[]
  varmKeys: string[]
  obspKeys: string[]
  varpKeys: string[]
  obsmDims: Record<string, number>
  varmDims: Record<string, number>
  obsColKeys: string[]
  varColKeys: string[]
  fileName: string
}

export interface HeatmapSample {
  data: Float32Array
  rows: number
  cols: number
}

export interface HeatmapTextureMap {
  X: import('three').CanvasTexture | null
  layers: Record<string, import('three').CanvasTexture | null>
}

export type LoadingState =
  | { status: 'idle' }
  | { status: 'loading'; progress?: string }
  | { status: 'loaded'; data: AnnDataMetadata }
  | { status: 'error'; message: string }
