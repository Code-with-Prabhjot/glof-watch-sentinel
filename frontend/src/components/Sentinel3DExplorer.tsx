import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Layers, 
  Radio, 
  Eye, 
  Calendar,
  ShieldAlert
} from 'lucide-react';
import type { LakeInfo, TimelineEntry } from '../types';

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

  // Initialize Three.js 3D Topographic Scene with Warm Light Haze
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene in warm atmospheric haze
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xefece6);
    scene.fog = new THREE.FogExp2(0xefece6, 0.005);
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

    // Warm Light Setup
    const ambientLight = new THREE.AmbientLight(0xfffbf5, 1.25);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffefe0, 1.4);
    dirLight.position.set(45, 85, 55);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const secondaryLight = new THREE.DirectionalLight(0xe2ded4, 0.6);
    secondaryLight.position.set(-45, 40, -40);
    scene.add(secondaryLight);

    // 1. Procedural High-Altitude Himalayan DEM Valley Mesh
    const terrainGeo = new THREE.PlaneGeometry(140, 140, 100, 100);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Radial mountain ring around glacial cirque
      const distFromCenter = Math.sqrt(x * x + z * z);
      let y = 0;

      // Surrounding glacial ridges
      if (distFromCenter > 25) {
        y += Math.pow((distFromCenter - 25) * 0.45, 1.45) * 1.8;
      }

      // Add high-frequency jagged Himalayan peaks & moraine hummocks
      y += Math.sin(x * 0.12) * Math.cos(z * 0.12) * 5.5;
      y += Math.sin(x * 0.3) * Math.sin(z * 0.3) * 2.2;

      // Breached moraine outlet channel
      const channelDist = Math.abs(z - 0.4 * x);
      if (x > 5 && channelDist < 12) {
        y -= (12 - channelDist) * 1.6;
      }

      // Glacier terminus headwall on western flank
      if (x < -20) {
        y += Math.abs(x + 20) * 0.9;
      }

      pos.setY(i, Math.max(-2, y));
    }
    terrainGeo.computeVertexNormals();

    // Terrain material in warm light aesthetic
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x8c8275,
      roughness: 0.85,
      metalness: 0.1,
      wireframe: false
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
    terrainMeshRef.current = terrainMesh;

    // 2. Glacial Lake Water Surface Mesh (Cobalt/Hydro blue in light theme)
    const lakeGeo = new THREE.CylinderGeometry(18, 18, 1.2, 48);
    const lakeMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.88,
      roughness: 0.15,
      metalness: 0.35
    });
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.position.set(-2, 3.2, -4);
    lakeMesh.scale.set(1.0, 1.0, 1.3);
    scene.add(lakeMesh);
    lakeMeshRef.current = lakeMesh;

    // 3. Dynamic Warning Halo Ring
    const haloGeo = new THREE.RingGeometry(18.5, 20.5, 48);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xd96b43,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(-2, 3.8, -4);
    haloMesh.scale.set(1.0, 1.0, 1.3);
    scene.add(haloMesh);
    haloMeshRef.current = haloMesh;

    // 4. Moraine Dam Breach Marker Pin (Claude Terracotta)
    const pinGeo = new THREE.ConeGeometry(1.5, 4.5, 16);
    pinGeo.rotateX(Math.PI);
    const pinMat = new THREE.MeshBasicMaterial({ color: 0xd96b43 });
    const pinMesh = new THREE.Mesh(pinGeo, pinMat);
    pinMesh.position.set(14, 8, 2);
    scene.add(pinMesh);

    // Pulsating ring at breach point
    const breachRingGeo = new THREE.RingGeometry(1, 3.5, 32);
    breachRingGeo.rotateX(-Math.PI / 2);
    const breachRingMat = new THREE.MeshBasicMaterial({
      color: 0xd96b43,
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

      // Camera spherical orbit
      camera.position.x = radius * Math.cos(elevation) * Math.sin(azimuth);
      camera.position.y = radius * Math.sin(elevation);
      camera.position.z = radius * Math.cos(elevation) * Math.cos(azimuth);
      camera.lookAt(0, 4, 0);

      // Gentle water ripple
      if (lakeMeshRef.current) {
        lakeMeshRef.current.position.y = 3.2 + Math.sin(elapsed * 2.0) * 0.12;
      }
      if (haloMeshRef.current) {
        const pulse = 1.0 + Math.sin(elapsed * 3.5) * 0.04;
        haloMeshRef.current.scale.set(pulse * haloMeshRef.current.scale.x, 1.0, pulse * haloMeshRef.current.scale.z);
      }

      pinMesh.rotation.y = elapsed * 1.5;

      renderer.render(scene, camera);
    };

    animate();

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

    let area = currentEntry.surface_area_sqkm;
    let baseArea = 0.98;
    let scaleFactor = Math.sqrt(area / baseArea);

    lakeMeshRef.current.scale.set(scaleFactor, 1.0, scaleFactor * 1.3);
    haloMeshRef.current.scale.set(scaleFactor * 1.08, 1.0, scaleFactor * 1.35);

    // Color adjust if post-breach
    const lakeMat = lakeMeshRef.current.material as THREE.MeshStandardMaterial;
    if (selectedYear === 2023 && currentEntry.status.includes('Breach')) {
      lakeMat.color.setHex(0xd97706); // Murky sediment runoff
    } else {
      lakeMat.color.setHex(sensorMode === 'sar' ? 0x2563eb : sensorMode === 'optical' ? 0x0284c7 : 0x059669);
    }
  }, [currentEntry, selectedYear, sensorMode]);

  // Update sensor material styling for Light Warm Palette
  useEffect(() => {
    if (!terrainMeshRef.current) return;
    const mat = terrainMeshRef.current.material as THREE.MeshStandardMaterial;
    mat.wireframe = wireframeMode;

    if (sensorMode === 'sar') {
      mat.color.setHex(0x8c8275); // SAR radar backscatter tone
      mat.roughness = 0.75;
      mat.metalness = 0.15;
    } else if (sensorMode === 'optical') {
      mat.color.setHex(0xbdb5a7); // Optical Alpine granite tone
      mat.roughness = 0.85;
      mat.metalness = 0.05;
    } else {
      mat.color.setHex(0xa39a8c); // Topographic DEM relief
      mat.roughness = 0.9;
      mat.metalness = 0.1;
    }
  }, [sensorMode, wireframeMode]);

  // Camera presets
  const applyCameraPreset = (preset: 'notch' | 'valley' | 'nadir' | 'glacier') => {
    setCameraPreset(preset);
    if (!cameraRef.current) return;

    if (preset === 'notch') {
      cameraRef.current.position.set(38, 22, 28);
    } else if (preset === 'valley') {
      cameraRef.current.position.set(-15, 35, -75);
    } else if (preset === 'nadir') {
      cameraRef.current.position.set(0, 95, 0.1);
    } else if (preset === 'glacier') {
      cameraRef.current.position.set(-65, 42, 10);
    }
    cameraRef.current.lookAt(0, 3, 0);
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Sensor Switcher Bar */}
      <div className="warm-card rounded-xl p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#D96B43]" />
            <span className="text-xs font-mono uppercase tracking-wider text-[#D96B43] font-semibold">
              3D TOPOGRAPHIC SENTINEL FORENSICS ENGINE
            </span>
          </div>
          <h2 className="text-lg font-bold text-[#2D2A26] mt-0.5 flex items-center gap-2">
            <span>{lake.name} — Moraine Cirque & Breach Corridor</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F4F0E8] text-[#6B665E] border border-[#E5E0D8]">
              5,200m AMSL
            </span>
          </h2>
        </div>

        {/* Multi-Sensor Switcher Buttons (Warm Palette) */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <div className="bg-[#F4F0E8] p-1 rounded-lg border border-[#E5E0D8] flex items-center gap-1">
            <button
              onClick={() => setSensorMode('sar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                sensorMode === 'sar'
                  ? 'bg-white text-[#D96B43] font-semibold shadow-sm border border-[#E5E0D8]'
                  : 'text-[#6B665E] hover:text-[#2D2A26]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Sentinel-1 SAR Radar (&lt; -18dB)</span>
            </button>

            <button
              onClick={() => setSensorMode('optical')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                sensorMode === 'optical'
                  ? 'bg-white text-[#D96B43] font-semibold shadow-sm border border-[#E5E0D8]'
                  : 'text-[#6B665E] hover:text-[#2D2A26]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Sentinel-2 Optical (MNDWI)</span>
            </button>

            <button
              onClick={() => setSensorMode('dem')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                sensorMode === 'dem'
                  ? 'bg-white text-[#D96B43] font-semibold shadow-sm border border-[#E5E0D8]'
                  : 'text-[#6B665E] hover:text-[#2D2A26]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>DEM Elevation Relief</span>
            </button>
          </div>

          <button
            onClick={() => setWireframeMode(!wireframeMode)}
            className={`px-3 py-1.5 rounded-lg border font-mono text-xs cursor-pointer transition-colors ${
              wireframeMode 
                ? 'bg-[#FBF2ED] border-[#F4D3C5] text-[#D96B43] font-medium' 
                : 'bg-white border-[#E5E0D8] text-[#6B665E] hover:text-[#2D2A26]'
            }`}
          >
            Contour Wireframe
          </button>
        </div>
      </div>

      {/* Main 3D Canvas Viewport */}
      <div className="relative w-full h-[540px] rounded-xl overflow-hidden warm-card">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* HUD Telemetry Overlay (Top-Left) */}
        <div className="absolute top-4 left-4 p-4 rounded-xl bg-white/95 backdrop-blur-md border border-[#E5E0D8] max-w-sm pointer-events-none text-xs font-mono shadow-md">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-2 mb-2">
            <span className="text-[#D96B43] font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              TIMELINE: {selectedYear}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              currentEntry.status.includes('Breach') ? 'bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]' :
              currentEntry.status === 'Critical' ? 'bg-[#FEF3C7] text-[#D97706]' :
              'bg-[#D1FAE5] text-[#059669]'
            }`}>
              {currentEntry.status.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-[#6B665E]">Surface Area:</span>
              <div className="text-[#2D2A26] font-bold text-sm">{currentEntry.surface_area_sqkm} km²</div>
            </div>
            <div>
              <span className="text-[#6B665E]">Impounded Volume:</span>
              <div className="text-[#2563EB] font-bold text-sm">{currentEntry.volume_mcm} MCM</div>
            </div>
            <div>
              <span className="text-[#6B665E]">Sensor Utilized:</span>
              <div className="text-[#2D2A26] truncate">{currentEntry.sensor}</div>
            </div>
            <div>
              <span className="text-[#6B665E]">Otsu Threshold:</span>
              <div className="text-[#059669] font-medium">{currentEntry.sar_threshold_db} dB</div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-[#E5E0D8] text-[10px] text-[#6B665E] leading-tight">
            <strong>Notes:</strong> {currentEntry.notes}
          </div>
        </div>

        {/* Breach Point Visual Marker Tag */}
        <div className="absolute top-4 right-4 p-3.5 rounded-xl bg-white/95 backdrop-blur-md border border-[#FECACA] text-xs font-mono max-w-xs shadow-md">
          <div className="text-[#DC2626] font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" />
            <span>MORAINE BREACH NOTCH</span>
          </div>
          <div className="text-[11px] text-[#6B665E] mt-1">
            27.913°N, 88.208°E • 5,190m AMSL
          </div>
          <div className="text-[10px] text-[#D97706] mt-1 font-sans">
            Direct breach path into Teesta III Chungthang canyon (68 km downstream).
          </div>
        </div>

        {/* Camera Preset Toolbar (Bottom-Left) */}
        <div className="absolute bottom-4 left-4 flex items-center gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-xl border border-[#E5E0D8] text-xs font-mono shadow-md">
          <span className="text-[#6B665E] text-[11px] px-1.5 font-medium">Camera:</span>
          <button
            onClick={() => applyCameraPreset('notch')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              cameraPreset === 'notch' ? 'bg-[#FBF2ED] text-[#D96B43] font-semibold border border-[#F4D3C5]' : 'text-[#6B665E] hover:bg-[#F4F0E8]'
            }`}
          >
            Breach Notch
          </button>
          <button
            onClick={() => applyCameraPreset('valley')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              cameraPreset === 'valley' ? 'bg-[#FBF2ED] text-[#D96B43] font-semibold border border-[#F4D3C5]' : 'text-[#6B665E] hover:bg-[#F4F0E8]'
            }`}
          >
            Valley View
          </button>
          <button
            onClick={() => applyCameraPreset('glacier')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              cameraPreset === 'glacier' ? 'bg-[#FBF2ED] text-[#D96B43] font-semibold border border-[#F4D3C5]' : 'text-[#6B665E] hover:bg-[#F4F0E8]'
            }`}
          >
            Glacier Terminus
          </button>
          <button
            onClick={() => applyCameraPreset('nadir')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              cameraPreset === 'nadir' ? 'bg-[#FBF2ED] text-[#D96B43] font-semibold border border-[#F4D3C5]' : 'text-[#6B665E] hover:bg-[#F4F0E8]'
            }`}
          >
            Nadir 2D
          </button>
        </div>

        {/* Controls legend */}
        <div className="absolute bottom-4 right-4 text-[10px] font-mono text-[#6B665E] bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#E5E0D8] pointer-events-none shadow-sm">
          Click & Drag: Rotate | Scroll: Zoom | Terracotta Halo: Hazard Ring
        </div>
      </div>

      {/* Dynamic Time-Slider & Playback Bar */}
      <div className="warm-card rounded-xl p-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer shadow-sm ${
                isPlaying 
                  ? 'bg-[#D97706] hover:bg-[#B45309] text-white' 
                  : 'bg-[#D96B43] hover:bg-[#C45A32] text-white'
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
              className="p-2 rounded-lg bg-[#F4F0E8] hover:bg-[#EAE4D9] text-[#2D2A26] border border-[#E5E0D8] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="text-xs font-mono text-[#2D2A26]">
              Year: <span className="text-[#D96B43] font-bold text-sm">{selectedYear}</span>
            </div>
          </div>

          <div className="w-full md:w-3/5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#6B665E]">
              <span>2018 Baseline (0.98 km²)</span>
              <span className="text-[#DC2626] font-bold">2023 Breach Peak (1.68 km²)</span>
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
              className="w-full h-2 bg-[#E5E0D8] rounded-lg appearance-none cursor-pointer accent-[#D96B43]"
            />

            <div className="flex justify-between text-[10px] font-mono text-[#6B665E] px-1">
              {availableYears.map(yr => (
                <span 
                  key={yr} 
                  className={`cursor-pointer transition-colors ${
                    selectedYear === yr ? 'text-[#D96B43] font-bold' : 
                    yr === 2023 ? 'text-[#DC2626] font-semibold' : 'hover:text-[#2D2A26]'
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
