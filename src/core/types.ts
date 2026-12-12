import type { PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import type { Pose } from './free'
export type Chapter = { start: number; title: string; text: string }
export type View = { pose?: Pose; focus?: string }
export type Landmark = { id: string; name: string }
export type Inspection = {
  points: Landmark[]
  entry?: Landmark
  tips?: string
  help?: string
  markers?: (id: string, t: number) => { x: number; y: number; label: string }[]
  readout?: (
    id: string,
    t: number
  ) => {
    title: string
    detail: string
    choices: { name: string; time: number; from?: number; target?: string; active: boolean }[]
  } | null
  count?: number
  // A change of coordinate space invalidates the previous camera and target.
  space?: (t: number) => string
  subject: (t: number) => string
  recall?: (id: string, t: number) => number
  label: (id: string) => string
  position: (id: string, t: number) => Vector3 | null
  focus: (id: string, t: number, aspect: number) => Pose
  pick: (point: Vector2) => string | null
  detail?: (point: Vector2, id: string) => Pose | null
  cameraPose: () => Pose
  closest: (pose: Pose, t: number) => Pose
}
export interface Exhibit {
  compose: import('./score').Composer
  scene: Scene
  camera: PerspectiveCamera
  explore?: Inspection
  frame: (
    seconds: number,
    aspect: number,
    view: View,
    pixelHeight: number,
    renderer: WebGLRenderer
  ) => number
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
