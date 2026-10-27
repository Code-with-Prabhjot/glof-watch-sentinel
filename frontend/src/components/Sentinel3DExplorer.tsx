import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Layers, 
  Radio, 
  Eye, 
  Maximize2, 
  Compass, 
  Info,
  Calendar,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { LakeInfo, TimelineEntry } from '../types';

interface Sentinel3DExplorerProps {
  lake: LakeInfo;
  timeline: TimelineEntry[];
}

export const Sentinel3DExplorer: React.FC<Sentinel3DExplorerProps> = ({
  lake,
  timeline
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedYear, setSelectedYear] = useState<number>(2023);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [sensorMode, setSensorMode] = useState<'sar' | 'optical' | 'dem'>('sar');
  const [wireframeMode, setWireframeMode] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<'notch' | 'valley' | 'nadir' | 'glacier'>('notch');

  // Animation frame reference
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const lakeMeshRef = useRef<THREE.Mesh | null>(null);
  const haloMeshRef = useRef<THREE.Mesh | null>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);
  const reqIdRef = useRef<number | null>(null);

  // Available timeline years
  const availableYears = useMemo(() => {
    if (timeline.length > 0) {
      return Array.from(new Set(timeline.map(t => t.year))).sort((a, b) => a - b);
    }
    return [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
  }, [timeline]);

  // Current year timeline telemetry record
  const currentEntry = useMemo(() => {
    return timeline.find(t => t.year === selectedYear) || timeline[0] || {
      year: selectedYear,
      surface_area_sqkm: selectedYear === 2023 ? 1.68 : selectedYear === 2018 ? 0.98 : 0.87,
      volume_mcm: selectedYear === 2023 ? 67.2 : 38.2,
      sensor: sensorMode === 'sar' ? 'Sentinel-1A SAR' : 'Sentinel-2 MSI',
      sar_threshold_db: -18.4,
      mndwi_score: 0.77,
      status: selectedYear === 2023 ? 'Breach Occurred' : 'Monitored',
      notes: 'Active forensic telemetry extraction'
    };
  }, [timeline, selectedYear, sensorMode]);

  // Handle Play/Pause timeline animation loop
  useEffect(() => {
    let timer: any = null;
    if (isPlaying) {
      timer = setInterval(() => {
        setSelectedYear((prev) => {
          const idx = availableYears.indexOf(prev);
          if (idx === -1 || idx === availableYears.length - 1) {
            return availableYears[0];
          }
          return availableYears[idx + 1];
        });
      }, 2000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, availableYears]);

  // Initialize Three.js 3D Topographic Scene
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060c18);
    scene.fog = new THREE.FogExp2(0x060c18, 0.007);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 50, 85);
    camera.lookAt(0, 5, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x06b6d4, 1.8);
    dirLight.position.set(40, 80, 50);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const redBeacon = new THREE.PointLight(0xef4444, 2.5, 60);
    redBeacon.position.set(12, 10, -5);
    scene.add(redBeacon);

    // 1. Procedural High-Altitude Himalayan DEM Valley Mesh
    // 120 x 120 grid creating moraine amphitheater, tributary ridge, and downstream breach gulley
    const terrainGeo = new THREE.PlaneGeometry(140, 140, 100, 100);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Radial mountain ring around glacial cirque
      const distFromCenter = Math.sqrt(x * x + z * z);
      let y = 0;

      // Surrounding glacial ridges (elevations up to 5,800m relative to lake base)
      if (distFromCenter > 25) {
        y += Math.pow((distFromCenter - 25) * 0.45, 1.45) * 1.8;
      }

      // Add high-frequency jagged Himalayan peaks & moraine hummocks
      y += Math.sin(x * 0.12) * Math.cos(z * 0.12) * 5.5;
      y += Math.sin(x * 0.3) * Math.sin(z * 0.3) * 2.2;

      // Carve the breached moraine outlet channel flowing downstream towards positive X/Z
      const channelDist = Math.abs(z - 0.4 * x);
      if (x > 5 && channelDist < 12) {
        // Deep V-shaped breach canyon
        y -= (12 - channelDist) * 1.6;
      }

      // Glacier terminus headwall on western flank (negative X)
      if (x < -20) {
        y += Math.abs(x + 20) * 0.9;
      }

      pos.setY(i, Math.max(-2, y));
    }
    terrainGeo.computeVertexNormals();

    // Create custom texture colors for SAR vs Optical vs DEM
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.15,
      wireframe: false
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
    terrainMeshRef.current = terrainMesh;

    // 2. Glacial Lake Water Surface Mesh
    // Positioned in the moraine depression at y = 3.5
    const lakeGeo = new THREE.CylinderGeometry(18, 18, 1.2, 48);
    const lakeMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.85,
      roughness: 0.1,
      metalness: 0.8,
      emissive: 0x083344,
      emissiveIntensity: 0.35
    });
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.position.set(-2, 3.2, -4);
    lakeMesh.scale.set(1.0, 1.0, 1.3); // Elliptical glacial tongue
    scene.add(lakeMesh);
    lakeMeshRef.current = lakeMesh;

    // 3. Dynamic Warning Halo Ring (Visualizing lake expansion / breach hazard boundary)
    const haloGeo = new THREE.RingGeometry(18.5, 20.5, 48);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(-2, 3.8, -4);
    haloMesh.scale.set(1.0, 1.0, 1.3);
    scene.add(haloMesh);
    haloMeshRef.current = haloMesh;

    // 4. Moraine Dam Breach Marker Pin
    const pinGeo = new THREE.ConeGeometry(1.5, 4.5, 16);
    pinGeo.rotateX(Math.PI);
    const pinMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const pinMesh = new THREE.Mesh(pinGeo, pinMat);
    pinMesh.position.set(14, 8, 2);
    scene.add(pinMesh);

    // Subtle pulsating ring at breach point
    const breachRingGeo = new THREE.RingGeometry(1, 3.5, 32);
    breachRingGeo.rotateX(-Math.PI / 2);
    const breachRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const breachRing = new THREE.Mesh(breachRingGeo, breachRingMat);
    breachRing.position.set(14, 4.2, 2);
    scene.add(breachRing);

    // Mouse drag orbit controls
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let azimuth = 0.3;
    let elevation = 0.55;
    let radius = 95;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - prevMouseX;
      const deltaY = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;

      azimuth -= deltaX * 0.008;
      elevation = Math.max(0.15, Math.min(Math.PI / 2.1, elevation + deltaY * 0.008));
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      radius = Math.max(35, Math.min(180, radius + e.deltaY * 0.05));
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    // Animation Loop
    let clock = new THREE.Clock();
    const animate = () => {
      reqIdRef.current = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Update camera spherical orbit
      camera.position.x = radius * Math.cos(elevation) * Math.sin(azimuth);
      camera.position.y = radius * Math.sin(elevation);
      camera.position.z = radius * Math.cos(elevation) * Math.cos(azimuth);
      camera.lookAt(0, 4, 0);

      // Water ripple pulsation
      if (lakeMeshRef.current) {
        lakeMeshRef.current.position.y = 3.2 + Math.sin(elapsed * 2.5) * 0.15;
      }
      if (haloMeshRef.current) {
        const pulse = 1.0 + Math.sin(elapsed * 4.0) * 0.05;
        haloMeshRef.current.scale.set(pulse * haloMeshRef.current.scale.x, 1.0, pulse * haloMeshRef.current.scale.z);
        (haloMeshRef.current.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(elapsed * 4.0) * 0.3;
      }

      // Rotate breach marker
      pinMesh.rotation.y = elapsed * 1.5;

      renderer.render(scene, camera);
    };

    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update dynamic lake mesh scale based on the selected year's surface area
  useEffect(() => {
    if (!lakeMeshRef.current || !haloMeshRef.current) return;

    // Normalizing scale relative to 2018 baseline (0.98 sq km = scale 1.0)
    // 2023 pre-breach peak = 1.68 sq km -> scale ~ 1.35
    // 2023 post-breach = 0.62 sq km -> scale ~ 0.75
    let area = currentEntry.surface_area_sqkm;
    let baseArea = 0.98;
    let scaleFactor = Math.sqrt(area / baseArea);

    lakeMeshRef.current.scale.set(scaleFactor, 1.0, scaleFactor * 1.3);
    haloMeshRef.current.scale.set(scaleFactor * 1.08, 1.0, scaleFactor * 1.35);

    // Color adjust if post-breach
    const lakeMat = lakeMeshRef.current.material as THREE.MeshStandardMaterial;
    if (selectedYear === 2023 && currentEntry.status.includes('Breach')) {
      lakeMat.color.setHex(0xd97706); // Murky sediment runoff amber
    } else {
      lakeMat.color.setHex(sensorMode === 'sar' ? 0x0284c7 : sensorMode === 'optical' ? 0x06b6d4 : 0x059669);
    }
  }, [currentEntry, selectedYear, sensorMode]);

  // Update sensor material styling
  useEffect(() => {
    if (!terrainMeshRef.current) return;
    const mat = terrainMeshRef.current.material as THREE.MeshStandardMaterial;
    mat.wireframe = wireframeMode;

    if (sensorMode === 'sar') {
      // Sentinel-1 SAR Radar Theme (Specular dark radar backscatter with cyan high-coherence ridges)
      mat.color.setHex(0x0f172a);
      mat.roughness = 0.65;
      mat.metalness = 0.45;
    } else if (sensorMode === 'optical') {
      // Sentinel-2 MNDWI False-Color Theme (Snow/Glacier white-cyan, exposed moraine earthy umber)
      mat.color.setHex(0x27272a);
      mat.roughness = 0.85;
      mat.metalness = 0.05;
    } else {
      // High-Res DEM Topographic Relief
      mat.color.setHex(0x1e293b);
      mat.roughness = 0.9;
      mat.metalness = 0.2;
    }
  }, [sensorMode, wireframeMode]);

  // Camera presets
  const applyCameraPreset = (preset: 'notch' | 'valley' | 'nadir' | 'glacier') => {
    setCameraPreset(preset);
    if (!cameraRef.current) return;

    if (preset === 'notch') {
      // Focus on the compromised moraine dam breach notch
      cameraRef.current.position.set(38, 22, 28);
    } else if (preset === 'valley') {
      // Valley perspective looking downstream
      cameraRef.current.position.set(-15, 35, -75);
    } else if (preset === 'nadir') {
      // Overhead satellite nadir orthorectified view
      cameraRef.current.position.set(0, 95, 0.1);
    } else if (preset === 'glacier') {
      // Looking down from the snout glacier headwall
      cameraRef.current.position.set(-65, 42, 10);
    }
    cameraRef.current.lookAt(0, 3, 0);
  };

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="glass-panel rounded-xl p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
              3D TOPOGRAPHIC SENTINEL FORENSICS ENGINE
            </span>
          </div>
          <h2 className="text-lg font-bold text-white mt-0.5 flex items-center gap-2">
            <span>{lake.name} — Moraine Cirque & Breach Corridor</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
              5,200m AMSL
            </span>
          </h2>
        </div>

        {/* Multi-Sensor Switcher Buttons */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <div className="bg-slate-900/90 p-1 rounded-lg border border-slate-800 flex items-center gap-1">
            <button
              onClick={() => setSensorMode('sar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                sensorMode === 'sar'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Sentinel-1 SAR Radar (Backscatter &lt; -18dB)</span>
            </button>

            <button
              onClick={() => setSensorMode('optical')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                sensorMode === 'optical'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Sentinel-2 Optical (MNDWI False Color)</span>
            </button>

            <button
              onClick={() => setSensorMode('dem')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                sensorMode === 'dem'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>DEM Elevation Relief</span>
            </button>
          </div>

          {/* Wireframe toggle */}
          <button
            onClick={() => setWireframeMode(!wireframeMode)}
            className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs cursor-pointer transition-colors ${
              wireframeMode 
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Contour Wireframe
          </button>
        </div>
      </div>

      {/* Main 3D Canvas Viewport */}
      <div className="relative w-full h-[540px] rounded-xl overflow-hidden glass-panel border border-cyan-500/30">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* HUD Telemetry Overlay (Top-Left) */}
        <div className="absolute top-4 left-4 p-3.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-cyan-500/30 max-w-sm pointer-events-none text-xs font-mono shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
            <span className="text-cyan-400 font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              SURVEILLANCE TIMELINE: {selectedYear}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              currentEntry.status.includes('Breach') ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
              currentEntry.status === 'Critical' ? 'bg-red-500/20 text-red-400' :
              'bg-cyan-500/20 text-cyan-300'
            }`}>
              {currentEntry.status.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-slate-400">Surface Area:</span>
              <div className="text-white font-bold text-sm">{currentEntry.surface_area_sqkm} km²</div>
            </div>
            <div>
              <span className="text-slate-400">Impounded Volume:</span>
              <div className="text-cyan-300 font-bold text-sm">{currentEntry.volume_mcm} MCM</div>
            </div>
            <div>
              <span className="text-slate-400">Sensor Used:</span>
              <div className="text-slate-200 truncate">{currentEntry.sensor}</div>
            </div>
            <div>
              <span className="text-slate-400">SAR Otsu Threshold:</span>
              <div className="text-emerald-400">{currentEntry.sar_threshold_db} dB</div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-800 text-[10px] text-slate-300 leading-tight">
            <strong>Notes:</strong> {currentEntry.notes}
          </div>
        </div>

        {/* Breach Point Visual Marker Tag (In-canvas pinned) */}
        <div className="absolute top-8 right-8 p-3 rounded-lg bg-red-950/85 backdrop-blur-md border border-red-500/50 text-xs font-mono max-w-xs shadow-2xl">
          <div className="text-red-400 font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 animate-pulse" />
            <span>MORAINE BREACH NOTCH</span>
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            Lat: 27.913°N | Lon: 88.208°E
          </div>
          <div className="text-[10px] text-amber-300 mt-1">
            Outflow gradient directly feeds Teesta III Chungthang canyon (68 km downstream).
          </div>
        </div>

        {/* Camera Preset Toolbar (Bottom-Left) */}
        <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md p-1.5 rounded-lg border border-slate-800 text-xs font-mono">
          <span className="text-slate-400 text-[11px] px-1.5">Camera:</span>
          <button
            onClick={() => applyCameraPreset('notch')}
            className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
              cameraPreset === 'notch' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Breach Notch
          </button>
          <button
            onClick={() => applyCameraPreset('valley')}
            className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
              cameraPreset === 'valley' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Valley View
          </button>
          <button
            onClick={() => applyCameraPreset('glacier')}
            className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
              cameraPreset === 'glacier' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Snout Headwall
          </button>
          <button
            onClick={() => applyCameraPreset('nadir')}
            className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
              cameraPreset === 'nadir' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Nadir 2D
          </button>
        </div>

        {/* Controls legend (Bottom-Right) */}
        <div className="absolute bottom-4 right-4 text-[10px] font-mono text-slate-400 bg-slate-950/70 backdrop-blur-md px-2.5 py-1.5 rounded border border-slate-800 pointer-events-none">
          Click & Drag: Rotate | Scroll: Zoom | Red Halo: Risk Boundary
        </div>
      </div>

      {/* Dynamic Time-Slider & Playback Bar */}
      <div className="glass-panel rounded-xl p-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Play/Pause Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.3)] ${
                isPlaying 
                  ? 'bg-amber-600 hover:bg-amber-500 text-white' 
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause Playback' : 'Play Multi-Year Sequence'}</span>
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setSelectedYear(2018);
              }}
              title="Reset to 2018 Baseline"
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="text-xs font-mono text-slate-300">
              Current Year: <span className="text-cyan-400 font-bold text-sm">{selectedYear}</span>
            </div>
          </div>

          {/* Slider */}
          <div className="w-full md:w-3/5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>2018 Baseline (0.98 km²)</span>
              <span className="text-red-400 font-bold">2023 Breach Peak (1.68 km²)</span>
              <span>2026 Surveillance (0.87 km²)</span>
            </div>

            <input
              type="range"
              min={availableYears[0] || 2018}
              max={availableYears[availableYears.length - 1] || 2026}
              step={1}
              value={selectedYear}
              onChange={(e) => {
                setIsPlaying(false);
                setSelectedYear(parseInt(e.target.value));
              }}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 focus:outline-none"
            />

            {/* Year markers */}
            <div className="flex justify-between text-[10px] font-mono text-slate-400 px-1">
              {availableYears.map(yr => (
                <span 
                  key={yr} 
                  className={`cursor-pointer transition-colors ${
                    selectedYear === yr ? 'text-cyan-400 font-bold' : 
                    yr === 2023 ? 'text-red-400' : 'hover:text-slate-200'
                  }`}
                  onClick={() => {
                    setIsPlaying(false);
                    setSelectedYear(yr);
                  }}
                >
                  {yr}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
