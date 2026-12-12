import type { PerspectiveCamera, Scene } from 'three'

export type Chapter = { start: number; title: string; text: string }
export type View = { yaw: number; pitch: number; zoom: number }
export interface Exhibit {
  compose: import('./score').Composer
  scene: Scene
  camera: PerspectiveCamera
  /** Evaluate at an absolute time. Return the musical intensity (0 to 1). */
  frame: (seconds: number, aspect: number, view: View, pixelHeight: number) => number
  dispose: () => void
}
export interface Episode {
  id: string
  name: string
  english: string
  book: string
  film?: {
    duration: number
    chapters: Chapter[]
    load: () => Promise<Exhibit>
  }
}
