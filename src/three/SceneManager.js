import * as THREE from 'three'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'

export class SceneManager {
  constructor(canvas, callbacks = {}) {
    this.canvas      = canvas
    this.callbacks   = callbacks

    this.renderer  = null
    this.scene     = null
    this.camera    = null
    this.controls  = null
    this.clock     = new THREE.Clock()
    this.raycaster = new THREE.Raycaster()

    this._modelRoot   = null
    this.allMeshes    = []
    this.wallMeshes   = []
    this.selectedMesh = null
    this.originalMats = new Map()
    this.appliedMats  = new Map()

    this.move     = { fwd: false, bwd: false, left: false, right: false }
    this.velocity = new THREE.Vector3()
    this.dir      = new THREE.Vector3()
    this._eyeHeight = 1.7

    this._rafId     = null
    this._destroyed = false
    this._handlers  = {}

    this._init()
  }

  // ─── Init ─────────────────────────────────────────────────────────────────

  _init() {
    const canvas = this.canvas
    const W = canvas.parentElement?.clientWidth  || window.innerWidth
    const H = canvas.parentElement?.clientHeight || window.innerHeight

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(W, H)
    this.renderer.shadowMap.enabled  = true
    this.renderer.shadowMap.type     = THREE.PCFSoftShadowMap
    this.renderer.outputColorSpace   = THREE.SRGBColorSpace
    this.renderer.toneMapping        = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0d0d12)
    this.scene.fog = new THREE.FogExp2(0x0d0d12, 0.02)

    this.camera = new THREE.PerspectiveCamera(72, W / H, 0.001, 2000)
    this.camera.position.set(0, 1.7, 4)

    // Lights
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.75))
    const sun = new THREE.DirectionalLight(0xfffbee, 1.1)
    sun.position.set(5, 10, 4)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.near   = 0.1
    sun.shadow.camera.far    = 100
    sun.shadow.camera.left   = -20
    sun.shadow.camera.right  =  20
    sun.shadow.camera.top    =  20
    sun.shadow.camera.bottom = -20
    sun.shadow.bias = -0.0005
    this.scene.add(sun)
    this.scene.add(new THREE.HemisphereLight(0x8899ff, 0x553322, 0.3))

    this._addGrid()

    this.controls = new PointerLockControls(this.camera, canvas)
    this.controls.addEventListener('lock',   () => this.callbacks.onLockChange?.(true))
    this.controls.addEventListener('unlock', () => this.callbacks.onLockChange?.(false))

    this.raycaster.params.Mesh.threshold = 0

    this._setupEvents()
    this._ro = new ResizeObserver(() => this._onResize())
    this._ro.observe(canvas.parentElement || document.body)
    this._animate()
  }

  _addGrid() {
    const grid = new THREE.GridHelper(60, 60, 0x252532, 0x1a1a25)
    grid.userData.isHelper = true
    this.scene.add(grid)
  }

  _removeHelpers() {
    const hs = []
    this.scene.traverse(c => { if (c.userData.isHelper) hs.push(c) })
    hs.forEach(h => this.scene.remove(h))
  }

  _setupEvents() {
    const onKeyDown = (e) => {
      if (e.repeat) return
      switch (e.code) {
        case 'KeyW': case 'ArrowUp':    this.move.fwd   = true; break
        case 'KeyS': case 'ArrowDown':  this.move.bwd   = true; break
        case 'KeyA': case 'ArrowLeft':  this.move.left  = true; break
        case 'KeyD': case 'ArrowRight': this.move.right = true; break
        case 'KeyE': if (this.controls.isLocked) this._trySelect(); break
      }
    }
    const onKeyUp = (e) => {
      switch (e.code) {
        case 'KeyW': case 'ArrowUp':    this.move.fwd   = false; break
        case 'KeyS': case 'ArrowDown':  this.move.bwd   = false; break
        case 'KeyA': case 'ArrowLeft':  this.move.left  = false; break
        case 'KeyD': case 'ArrowRight': this.move.right = false; break
      }
    }
    const onClick = () => { if (!this.controls.isLocked) this.controls.lock() }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('keyup',   onKeyUp)
    this.canvas.addEventListener('click', onClick)
    this._handlers = { onKeyDown, onKeyUp, onClick }
  }

  _onResize() {
    if (this._destroyed) return
    const parent = this.canvas.parentElement
    const W = parent?.clientWidth  || window.innerWidth
    const H = parent?.clientHeight || window.innerHeight
    if (!W || !H) return
    this.camera.aspect = W / H
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(W, H)
  }

  // ─── Render loop ──────────────────────────────────────────────────────────

  _animate() {
    if (this._destroyed) return
    this._rafId = requestAnimationFrame(() => this._animate())
    const delta = Math.min(this.clock.getDelta(), 0.05)

    if (this.controls.isLocked) {
      this.velocity.x -= this.velocity.x * 12 * delta
      this.velocity.z -= this.velocity.z * 12 * delta

      this.dir.z = Number(this.move.fwd)   - Number(this.move.bwd)
      this.dir.x = Number(this.move.right) - Number(this.move.left)
      this.dir.normalize()

      const SPEED = 40
      if (this.move.fwd  || this.move.bwd)  this.velocity.z -= this.dir.z * SPEED * delta
      if (this.move.left || this.move.right) this.velocity.x -= this.dir.x * SPEED * delta

      this.controls.moveRight  (-this.velocity.x * delta)
      this.controls.moveForward(-this.velocity.z * delta)
      this.camera.position.y = this._eyeHeight
    }

    this.renderer.render(this.scene, this.camera)
  }

  // ─── Wall selection ────────────────────────────────────────────────────────

  _trySelect() {
    if (!this.allMeshes.length) return
    this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera)
    const hits = this.raycaster.intersectObjects(this.allMeshes, false)
    if (!hits.length) { this._deselect(); return }

    const { object: mesh, face } = hits[0]
    let isSelectable = false

    if (face?.normal) {
      const wn = face.normal.clone().transformDirection(mesh.matrixWorld)
      isSelectable = Math.abs(wn.y) < 0.7   // not floor/ceiling
    }
    if (!isSelectable) isSelectable = this.wallMeshes.includes(mesh)
    // Final fallback: if wall detection found nothing, everything is selectable
    if (!isSelectable && this.wallMeshes.length === 0) isSelectable = true

    if (isSelectable) this._selectMesh(mesh)
    else this._deselect()
  }

  _selectMesh(mesh) {
    if (this.selectedMesh === mesh) return
    this._deselect()
    this.selectedMesh = mesh

    if (!this.originalMats.has(mesh.uuid)) {
      const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
      this.originalMats.set(mesh.uuid, m)
    }

    const base = this.appliedMats.get(mesh.uuid) || this.originalMats.get(mesh.uuid)
    const hl   = (base ? base.clone() : new THREE.MeshStandardMaterial())
    hl.emissive          = new THREE.Color(0xff6b35)
    hl.emissiveIntensity = 0.3
    mesh.material = hl
    mesh.userData.highlighted = true

    const name = mesh.name?.trim() || `Surface_${mesh.uuid.slice(0, 6).toUpperCase()}`
    const type = mesh.userData.surfaceType || 'wall'
    this.callbacks.onWallSelect?.(mesh.uuid, name, type)
  }

  _deselect() {
    if (!this.selectedMesh) return
    const mesh = this.selectedMesh
    const mat  = this.appliedMats.get(mesh.uuid) || this.originalMats.get(mesh.uuid)
    if (mat) mesh.material = mat
    mesh.userData.highlighted = false
    this.selectedMesh = null
    this.callbacks.onWallDeselect?.()
  }

  // ─── Model loading ─────────────────────────────────────────────────────────

  async loadModel(fileData, fileName) {
    this._clearModel()

    const ext = fileName.split('.').pop().toLowerCase()

    let root
    if (ext === 'glb' || ext === 'gltf') {
      root = await this._loadGLB(fileData)
    } else if (ext === 'obj') {
      root = await this._loadOBJ(fileData)
    } else {
      throw new Error(`Unsupported format ".${ext}". Please use .glb, .gltf, or .obj`)
    }

    this._modelRoot = root
    this._normaliseAndPlace(root)
    this.scene.add(root)
    this._removeHelpers()
    this._classifyMeshes(root)

    return { wallCount: this.wallMeshes.length, meshCount: this.allMeshes.length }
  }

  _loadGLB(fileData) {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader()
      const blob   = new Blob([fileData])
      const url    = URL.createObjectURL(blob)
      loader.load(
        url,
        (gltf) => { URL.revokeObjectURL(url); resolve(gltf.scene) },
        undefined,
        (err)  => { URL.revokeObjectURL(url); reject(new Error(err?.message ?? 'GLB load failed')) }
      )
    })
  }

  _loadOBJ(fileData) {
    return new Promise((resolve, reject) => {
      try {
        // Decode ArrayBuffer → UTF-8 string
        let text
        try {
          text = new TextDecoder('utf-8').decode(new Uint8Array(fileData))
        } catch {
          // Fallback: latin-1 decode (some OBJ exporters use it)
          text = Array.from(new Uint8Array(fileData)).map(b => String.fromCharCode(b)).join('')
        }

        if (!text?.trim()) {
          reject(new Error('OBJ file is empty.')); return
        }

        // ── Strip mtllib lines so OBJLoader doesn't attempt to fetch them.
        // LiDAR exporters often embed absolute Windows paths here that fail silently
        // and cause the whole parse to return no materials → blank white scene.
        const cleaned = text
          .split('\n')
          .filter(l => !l.trim().toLowerCase().startsWith('mtllib'))
          .join('\n')

        const loader = new OBJLoader()
        const obj    = loader.parse(cleaned)

        if (!obj) { reject(new Error('OBJLoader returned null — file may be corrupt.')); return }

        // Count meshes
        let meshCount = 0
        obj.traverse(c => { if (c.isMesh) meshCount++ })

        if (meshCount === 0) {
          reject(new Error(
            'OBJ parsed but contains no mesh geometry. ' +
            'Make sure the file includes vertex (v) and face (f) data, ' +
            'not just a reference to an external file.'
          ))
          return
        }

        resolve(obj)
      } catch (err) {
        reject(new Error(`OBJ parse failed: ${err?.message ?? err}`))
      }
    })
  }

  _normaliseAndPlace(root) {
    const box = new THREE.Box3().setFromObject(root)
    if (box.isEmpty()) return

    const size   = box.getSize(new THREE.Vector3())
    const centre = box.getCenter(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)

    // Centre X/Z, floor at Y=0
    root.position.set(-centre.x, -box.min.y, -centre.z)

    // LiDAR data can be in mm or cm — auto-scale to ~10 m envelope
    if (maxDim < 0.5 || maxDim > 200) {
      const s = 10 / maxDim
      root.scale.setScalar(s)
      root.position.multiplyScalar(s)
    }

    // Re-measure after scale
    const nb = new THREE.Box3().setFromObject(root)
    const nc = nb.getCenter(new THREE.Vector3())
    const ns = nb.getSize(new THREE.Vector3())

    this._eyeHeight = nb.min.y + 1.7

    // Place camera inside the room, looking toward room centre
    const standZ = nc.z + Math.min(ns.z * 0.35, 3)
    this.camera.position.set(nc.x, this._eyeHeight, standZ)
    this.camera.lookAt(nc.x, this._eyeHeight, nc.z)
  }

  _clearModel() {
    this._deselect()
    if (this._modelRoot) {
      this.scene.remove(this._modelRoot)
      this._modelRoot = null
    }
    this.allMeshes    = []
    this.wallMeshes   = []
    this.selectedMesh = null
    this.originalMats.clear()
    this.appliedMats.clear()
    this._addGrid()
  }

  // ─── Surface classification ────────────────────────────────────────────────

  _classifyMeshes(root) {
    root.traverse((child) => {
      if (!child.isMesh) return

      const geo = child.geometry

      // Ensure normals — LiDAR meshes often skip this
      if (!geo.attributes.normal) {
        try { geo.computeVertexNormals() } catch { /* ignore */ }
      } else if (geo.index) {
        // Re-compute for indexed geometry so normals are smooth
        try { geo.computeVertexNormals() } catch { /* ignore */ }
      }

      // Standardise material → MeshStandardMaterial (emissive support needed for highlight)
      if (Array.isArray(child.material)) {
        child.material = child.material.map(m => this._toStdMat(m))
      } else {
        child.material = this._toStdMat(child.material)
      }

      child.castShadow    = true
      child.receiveShadow = true

      const avgY = this._meanNormalY(geo)

      let type
      if      (avgY >  0.7)           type = 'floor'
      else if (avgY < -0.7)           type = 'ceiling'
      else if (Math.abs(avgY) < 0.45) type = 'wall'
      else                            type = 'other'

      child.userData.surfaceType = type
      if (type === 'wall') this.wallMeshes.push(child)
      this.allMeshes.push(child)
    })

    this.callbacks.onClassified?.({
      meshCount: this.allMeshes.length,
      wallCount: this.wallMeshes.length,
    })
  }

  _toStdMat(mat) {
    if (mat instanceof THREE.MeshStandardMaterial) {
      mat.roughness = Math.max(mat.roughness ?? 0.8, 0.6)
      mat.side = THREE.DoubleSide
      return mat
    }
    return new THREE.MeshStandardMaterial({
      color:     mat?.color ?? new THREE.Color(0xb0b0b0),
      map:       mat?.map   ?? null,
      roughness: 0.85,
      metalness: 0.03,
      side:      THREE.DoubleSide,
    })
  }

  _meanNormalY(geo) {
    const attr = geo.attributes.normal
    if (!attr || attr.count === 0) return 0
    // Sample at most 3000 verts for speed on dense LiDAR meshes
    const step = Math.max(1, Math.floor(attr.count / 3000))
    let sum = 0, n = 0
    for (let i = 0; i < attr.count; i += step) { sum += attr.getY(i); n++ }
    return n > 0 ? sum / n : 0
  }

  // ─── Texture application ──────────────────────────────────────────────────

  applyTexture(meshId, dataUrl) {
    const mesh = this.allMeshes.find(m => m.uuid === meshId)
    if (!mesh) return false

    const img = new Image()
    img.onload = () => {
      const tex = new THREE.Texture(img)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.RepeatWrapping

      const box  = new THREE.Box3().setFromObject(mesh)
      const size = box.getSize(new THREE.Vector3())
      const TILE = 1.5
      tex.repeat.set(
        Math.max(1, Math.round(Math.max(size.x, size.z) / TILE)),
        Math.max(1, Math.round(size.y / TILE))
      )
      tex.needsUpdate = true

      const mat = new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.85, metalness: 0.03,
      })
      this.appliedMats.set(meshId, mat)
      this.originalMats.set(meshId, mat)

      if (this.selectedMesh === mesh) {
        const hl = mat.clone()
        hl.emissive = new THREE.Color(0xff6b35)
        hl.emissiveIntensity = 0.22
        mesh.material = hl
      } else {
        mesh.material = mat
      }
    }
    img.onerror = () => this.callbacks.onError?.('Failed to decode generated texture.')
    img.src = dataUrl
    return true
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  lock()   { this.controls.lock() }
  unlock() { this.controls.unlock() }
  get isLocked() { return this.controls.isLocked }

  getMeshInfo(meshId) {
    const mesh = this.allMeshes.find(m => m.uuid === meshId)
    if (!mesh) return null
    const box  = new THREE.Box3().setFromObject(mesh)
    const size = box.getSize(new THREE.Vector3())
    return {
      name:       mesh.name || `Surface_${meshId.slice(0, 6)}`,
      type:       mesh.userData.surfaceType,
      size:       { w: size.x.toFixed(1), h: size.y.toFixed(1), d: size.z.toFixed(1) },
      hasTexture: this.appliedMats.has(meshId),
    }
  }

  destroy() {
    this._destroyed = true
    cancelAnimationFrame(this._rafId)
    const { onKeyDown, onKeyUp, onClick } = this._handlers
    if (onKeyDown) document.removeEventListener('keydown', onKeyDown)
    if (onKeyUp)   document.removeEventListener('keyup',   onKeyUp)
    if (onClick)   this.canvas.removeEventListener('click', onClick)
    this._ro?.disconnect()
    this.controls?.dispose()
    this.renderer?.dispose()
  }
}