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
  ShieldAlert,
  Compass
} from 'lucide-react';
import type { LakeInfo, TimelineEntry } from '../types';

interface Sentinel3DExplorerProps {
  lake: LakeInfo;
  timeline: TimelineEntry[];
  selectedLakeId?: string;
  setSelectedLakeId?: (id: string) => void;
  lakes?: LakeInfo[];
}

export const Sentinel3DExplorer: React.FC<Sentinel3DExplorerProps> = ({
  lake,
  timeline,
  selectedLakeId,
  setSelectedLakeId
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedYear, setSelectedYear] = useState<number>(2018);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [sensorMode, setSensorMode] = useState<'sar' | 'optical' | 'dem'>('sar');
  const [wireframeMode, setWireframeMode] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<'notch' | 'valley' | 'ridge' | 'nadir'>('notch');

  // Animation & Three.js references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const lakeMeshRef = useRef<THREE.Mesh | null>(null);
  const haloMeshRef = useRef<THREE.Mesh | null>(null);
  const pinMeshRef = useRef<THREE.Mesh | null>(null);
  const breachRingRef = useRef<THREE.Mesh | null>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);
  const reqIdRef = useRef<number | null>(null);

  const targetScaleRef = useRef<number>(1.0);
  const isCriticalRef = useRef<boolean>(true);

  const lakePills = [
    { id: 'lake-faverges', label: 'Lake Faverges (Plaine Morte)' },
    { id: 'gornersee', label: 'Gornersee (Zermatt)' },
    { id: 'lac-du-gietro', label: 'Lac du Giétro' },
    { id: 'marjelensee', label: 'Märjelensee' },
  ];

  // Available timeline years (guaranteed full 2018-2026 range)
  const availableYears = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

  // Current year timeline telemetry record
  const currentEntry: TimelineEntry = useMemo(() => {
    const found = timeline.find(t => t.year === selectedYear);
    if (found) return found;

    // Resilient fallback entry for active lake (strict SI volume scaling)
    const isOpt = sensorMode === 'optical';
    const sName = isOpt ? 'Sentinel-2 MSI' : 'Sentinel-1A SAR';
    const fallbackArea = lake.current_area_sqkm || 2.25;
    const fallbackVol = Math.round(((0.035 * Math.pow(fallbackArea * 1e6, 1.25)) / 1e6) * 100) / 100;
    return {
      date: `${selectedYear}-08-01`,
      year: selectedYear,
      sensor: sName,
      sensor_utilized: sName,
      surface_area_sqkm: fallbackArea,
      volume_mcm: fallbackVol,
      mndwi_score: 0.76,
      sar_threshold_db: isOpt ? null : -17.46,
      optical_threshold: isOpt ? '+0.14 MNDWI' : undefined,
      threshold: isOpt ? '> +0.14' : '-17.46 dB',
      perimeter_km: Math.round(4.5 * Math.sqrt(Math.max(0.1, fallbackArea)) * 100) / 100,
      expansion_rate_annual_pct: selectedYear === 2018 ? lake.growth_rate_pct : 0.0,
      confidence_pct: 98.8,
      status: selectedYear === 2018 || selectedYear >= 2025 ? 'CRITICAL' : 'ELEVATED',
      notes: `Alpine cryospheric surveillance over ${lake.name}`
    };
  }, [timeline, selectedYear, sensorMode, lake]);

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
  }, [isPlaying]);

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
    camera.position.set(38, 22, 28);
    camera.lookAt(0, 3, 0);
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

    // 1. Procedural High-Altitude Swiss Alpine DEM Valley Mesh (Plaine Morte & Wildstrubel)
    const terrainGeo = new THREE.PlaneGeometry(140, 140, 100, 100);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Radial mountain ring around glacial cirque plateau
      const distFromCenter = Math.sqrt(x * x + z * z);
      let y = 0;

      // Surrounding Alpine ridges (massif)
      if (distFromCenter > 25) {
        y += Math.pow((distFromCenter - 25) * 0.45, 1.45) * 1.8;
      }

      // Add high-frequency jagged Alpine limestone peaks & glacier hummocks
      y += Math.sin(x * 0.12) * Math.cos(z * 0.12) * 5.5;
      y += Math.sin(x * 0.3) * Math.sin(z * 0.3) * 2.2;

      // Breached outflow channel descending north
      const channelDist = Math.abs(z - 0.4 * x);
      if (x > 5 && channelDist < 12) {
        y -= (12 - channelDist) * 1.6;
      }

      // Glacier plateau headwall on southern/western flank
      if (x < -20) {
        y += Math.abs(x + 20) * 0.9;
      }

      pos.setY(i, Math.max(-2, y));
    }
    terrainGeo.computeVertexNormals();

    // Create vertex colors attribute buffer for Hypsometric Elevation / Optical modes
    const colors = new Float32Array(pos.count * 3);
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Terrain material in warm light aesthetic
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x64748B,
      roughness: 0.95,
      metalness: 0.2,
      wireframe: false,
      vertexColors: false
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
    terrainMeshRef.current = terrainMesh;

    // 2. Glacial Lake Water Surface Mesh
    const lakeGeo = new THREE.CylinderGeometry(18, 18, 1.2, 48);
    const lakeMat = new THREE.MeshStandardMaterial({
      color: 0x0F172A,
      transparent: true,
      opacity: 0.95,
      roughness: 0.08,
      metalness: 0.75
    });
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.position.set(-2, 3.2, -4);
    lakeMesh.scale.set(1.0, 1.0, 1.3);
    scene.add(lakeMesh);
    lakeMeshRef.current = lakeMesh;

    // 3. Dynamic Warning Hazard Ring (Pulsing Red #EF4444 on Critical, Amber #D97706 otherwise)
    const haloGeo = new THREE.RingGeometry(18.5, 20.5, 48);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(-2, 3.8, -4);
    haloMesh.scale.set(1.0, 1.0, 1.3);
    scene.add(haloMesh);
    haloMeshRef.current = haloMesh;

    // 4. Glacial Notch Outflow Marker Pin
    const pinGeo = new THREE.ConeGeometry(1.5, 4.5, 16);
    pinGeo.rotateX(Math.PI);
    const pinMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const pinMesh = new THREE.Mesh(pinGeo, pinMat);
    pinMesh.position.set(14, 8, 2);
    scene.add(pinMesh);
    pinMeshRef.current = pinMesh;

    // Pulsating ring at breach point / Outflow Notch
    const breachRingGeo = new THREE.RingGeometry(1, 3.5, 32);
    breachRingGeo.rotateX(-Math.PI / 2);
    const breachRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    });
    const breachRing = new THREE.Mesh(breachRingGeo, breachRingMat);
    breachRing.position.set(14, 4.2, 2);
    scene.add(breachRing);
    breachRingRef.current = breachRing;

    // Mouse drag orbit controls
    let isDragging = false;
    let prevMousePos = { x: 0, y: 0 };
    let spherical = { radius: 85, theta: 0.45, phi: 0.85 };

    const updateCameraFromSpherical = () => {
      camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
      camera.position.y = spherical.radius * Math.cos(spherical.phi);
      camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
      camera.lookAt(0, 3, 0);
    };

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMousePos = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevMousePos.x;
      const dy = e.clientY - prevMousePos.y;
      prevMousePos = { x: e.clientX, y: e.clientY };

      spherical.theta -= dx * 0.008;
      spherical.phi = Math.max(0.15, Math.min(Math.PI / 2 - 0.05, spherical.phi - dy * 0.008));
      updateCameraFromSpherical();
    };

    const onMouseUp = () => { isDragging = false; };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      spherical.radius = Math.max(35, Math.min(160, spherical.radius + e.deltaY * 0.05));
      updateCameraFromSpherical();
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    // Animation Render Loop
    const clock = new THREE.Clock();
    const animate = () => {
      reqIdRef.current = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Gentle water undulation
      if (lakeMeshRef.current) {
        lakeMeshRef.current.position.y = 3.2 + Math.sin(elapsedTime * 1.5) * 0.12;
      }

      const isCrit = isCriticalRef.current;
      const baseScale = targetScaleRef.current;

      // Hazard ring pulse dynamics
      if (haloMeshRef.current) {
        // Critical: wide aggressive pulsing red radius; Non-critical: soft subtle amber pulse
        const pulse = isCrit 
          ? 1.0 + Math.sin(elapsedTime * 4.2) * 0.14
          : 1.0 + Math.sin(elapsedTime * 2.0) * 0.04;
        haloMeshRef.current.scale.set(baseScale * 1.05 * pulse, 1.0, baseScale * 1.35 * pulse);
      }

      // Outflow Notch pin & danger aura pulse
      if (breachRingRef.current) {
        const ringPulse = isCrit
          ? 1.0 + Math.sin(elapsedTime * 4.8) * 0.35 // bright expanding red danger aura
          : 1.0 + Math.sin(elapsedTime * 2.2) * 0.10;
        breachRingRef.current.scale.set(ringPulse, ringPulse, ringPulse);
      }

      if (pinMeshRef.current && isCrit) {
        pinMeshRef.current.position.y = 8 + Math.sin(elapsedTime * 4.8) * 0.4;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Window Resize Handler
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, []);

  // Update Lake Geometry Scale dynamically to active lake's max historical area
  useEffect(() => {
    if (!lakeMeshRef.current || !haloMeshRef.current) return;

    // Normalize scaling dynamically to the active lake's max historical area
    const maxLakeArea = lake?.current_area_sqkm || 2.25;
    const targetScale = Math.max(0.65, (currentEntry.surface_area_sqkm / maxLakeArea) * 1.15);
    targetScaleRef.current = targetScale;

    lakeMeshRef.current.scale.set(targetScale * 1.05, 1.0, targetScale * 1.35);
    haloMeshRef.current.scale.set(targetScale * 1.05, 1.0, targetScale * 1.35);

    // Hazard Alert status check: turn bright red (#EF4444) on CRITICAL, amber (#D97706) otherwise
    const isCrit = currentEntry.status?.toUpperCase() === 'CRITICAL';
    isCriticalRef.current = isCrit;

    const haloMat = haloMeshRef.current.material as THREE.MeshBasicMaterial;
    haloMat.color.setHex(isCrit ? 0xef4444 : 0xd97706);
    haloMat.opacity = isCrit ? 0.85 : 0.65;

    if (pinMeshRef.current) {
      const pinMat = pinMeshRef.current.material as THREE.MeshBasicMaterial;
      pinMat.color.setHex(isCrit ? 0xef4444 : 0xd97706);
    }

    if (breachRingRef.current) {
      const ringMat = breachRingRef.current.material as THREE.MeshBasicMaterial;
      ringMat.color.setHex(isCrit ? 0xef4444 : 0xd97706);
      ringMat.opacity = isCrit ? 0.85 : 0.55;
    }
  }, [currentEntry, lake]);

  // Handle Multi-Sensor Visualizations: SAR Radar vs Optical MNDWI vs DEM Elevation Relief
  useEffect(() => {
    if (!terrainMeshRef.current || !lakeMeshRef.current) return;
    const terrainGeo = terrainMeshRef.current.geometry as THREE.PlaneGeometry;
    const terrainMat = terrainMeshRef.current.material as THREE.MeshStandardMaterial;
    const lakeMat = lakeMeshRef.current.material as THREE.MeshStandardMaterial;
    const posAttr = terrainGeo.attributes.position;
    const colorAttr = terrainGeo.attributes.color as THREE.BufferAttribute;

    if (sensorMode === 'sar') {
      // 1. Sentinel-1 SAR Radar:
      // Deep navy/black water body (#0F172A) showing specular microwave absorption (T* = -17.46 dB),
      // high-speckle rough glacier ice surface (#64748B), and bright bedrock reflection.
      terrainMat.vertexColors = false;
      terrainMat.color.setHex(0x64748B);
      terrainMat.roughness = 0.95;
      terrainMat.metalness = 0.2;
      terrainMat.wireframe = wireframeMode;
      terrainMat.needsUpdate = true;

      lakeMat.color.setHex(0x0F172A);
      lakeMat.opacity = 0.96;
      lakeMat.roughness = 0.08;
      lakeMat.metalness = 0.8;
    } else if (sensorMode === 'optical') {
      // 2. Sentinel-2 Optical (MNDWI):
      // Vibrant cyan/turquoise water body (#06B6D4), pristine snow-white glacier surface (#F8FAFC),
      // and earthy alpine moraine (#78716C).
      terrainMat.vertexColors = true;
      if (colorAttr) {
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const z = posAttr.getZ(i);
          const dist = Math.sqrt(x * x + z * z);
          if (dist < 26) {
            // Pristine snow-white glacier surface (#F8FAFC)
            colorAttr.setXYZ(i, 0.97, 0.98, 0.99);
          } else {
            // Earthy alpine moraine (#78716C)
            colorAttr.setXYZ(i, 0.47, 0.44, 0.42);
          }
        }
        colorAttr.needsUpdate = true;
      }
      terrainMat.roughness = 0.75;
      terrainMat.metalness = 0.05;
      terrainMat.wireframe = wireframeMode;
      terrainMat.needsUpdate = true;

      lakeMat.color.setHex(0x06B6D4);
      lakeMat.opacity = 0.88;
      lakeMat.roughness = 0.15;
      lakeMat.metalness = 0.3;
    } else {
      // 3. DEM Elevation Relief:
      // Hypsometric elevation color ramp (forest green in valley floor up to ochre and snow white at 3,000m)
      // with wireframe contour toggle.
      terrainMat.vertexColors = true;
      if (colorAttr) {
        for (let i = 0; i < posAttr.count; i++) {
          const y = posAttr.getY(i);
          if (y < 2.5) {
            // Valley floor: forest green #2D7233
            colorAttr.setXYZ(i, 0.176, 0.447, 0.2);
          } else if (y < 13.0) {
            // Mid slopes: earthy ochre #B88C54
            const t = (y - 2.5) / 10.5;
            colorAttr.setXYZ(
              i,
              0.176 + (0.72 - 0.176) * t,
              0.447 + (0.55 - 0.447) * t,
              0.2 + (0.33 - 0.2) * t
            );
          } else {
            // High alpine summits / 3,000m: snow white #F8FAFC
            const t = Math.min(1.0, (y - 13.0) / 10.0);
            colorAttr.setXYZ(
              i,
              0.72 + (0.97 - 0.72) * t,
              0.55 + (0.98 - 0.55) * t,
              0.33 + (0.99 - 0.33) * t
            );
          }
        }
        colorAttr.needsUpdate = true;
      }
      terrainMat.roughness = 0.85;
      terrainMat.metalness = 0.1;
      terrainMat.wireframe = wireframeMode;
      terrainMat.needsUpdate = true;

      lakeMat.color.setHex(0x1D4ED8);
      lakeMat.opacity = 0.85;
      lakeMat.roughness = 0.2;
      lakeMat.metalness = 0.25;
    }
  }, [sensorMode, wireframeMode]);

  // Camera Presets
  const applyCameraPreset = (preset: 'notch' | 'valley' | 'ridge' | 'nadir') => {
    setCameraPreset(preset);
    if (!cameraRef.current) return;

    if (preset === 'notch') {
      cameraRef.current.position.set(38, 22, 28);
    } else if (preset === 'valley') {
      cameraRef.current.position.set(-15, 35, -75);
    } else if (preset === 'ridge') {
      cameraRef.current.position.set(-65, 42, 10);
    } else if (preset === 'nadir') {
      cameraRef.current.position.set(0, 95, 0.1);
    }
    cameraRef.current.lookAt(0, 3, 0);
  };

  // Dynamic notch marker details for active lake
  const notchDetails = useMemo(() => {
    switch (lake.id) {
      case 'gornersee':
        return {
          title: 'GORNER / GRENZ CONFLUENCE CHOKE',
          coords: '45.967°N, 7.768°E • 2,530m AMSL',
          desc: 'Subglacial conduit mouth toward Gornera River & Zermatt (12.4 km downstream).'
        };
      case 'lac-du-gietro':
        return {
          title: 'GIÉTRO GLACIER TOE & OUTFLOW',
          coords: '45.998°N, 7.348°E • 2,580m AMSL',
          desc: 'Hanging ice tongue spillway into Mauvoisin Dam reservoir (14.8 km to Bagnes).'
        };
      case 'marjelensee':
        return {
          title: 'ALETSCH LATERAL ICE-DAM NOTCH',
          coords: '46.442°N, 8.106°E • 2,360m AMSL',
          desc: 'Eastern ice flank with regulated artificial drainage tunnel (8.6 km to Fiesch).'
        };
      default:
        return {
          title: 'PLAINE MORTE OUTFLOW NOTCH',
          coords: '46.386°N, 7.508°E • 2,750m AMSL',
          desc: 'Direct breach path into Trüebbach Gorge & Simmental Valley (9.2 km to Lenk).'
        };
    }
  }, [lake.id]);

  // Dynamic downstream valley runoff camera preset label
  const valleyRunoffLabel = useMemo(() => {
    switch (lake.id) {
      case 'lake-faverges':
        return 'Simme Valley';
      case 'gornersee':
        return 'Mattertal Gorge';
      case 'marjelensee':
        return 'Fieschertal';
      case 'lac-du-gietro':
        return 'Val de Bagnes';
      default:
        return 'Downstream Valley Runoff';
    }
  }, [lake.id]);

  const isCurrentCritical = currentEntry.status?.toUpperCase() === 'CRITICAL';
  const sensorUtilizedName = currentEntry.sensor_utilized || currentEntry.sensor || 'Sentinel-1A SAR';
  const isOpticalSensor = sensorUtilizedName.includes('Sentinel-2') || sensorUtilizedName.includes('MSI');
  const thresholdLabel = isOpticalSensor ? 'MNDWI Index Cutoff:' : 'Otsu Radar Threshold:';
  const thresholdValue = isOpticalSensor 
    ? (currentEntry.threshold || currentEntry.optical_threshold || '> +0.14') 
    : (currentEntry.threshold || (currentEntry.sar_threshold_db != null ? `${currentEntry.sar_threshold_db} dB` : '-17.46 dB'));

  return (
    <div className="space-y-4">
      {/* 1. Direct In-Page Lake Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-white border border-[#E5E0D8] shadow-sm">
        <span className="text-xs font-mono text-[#6B665E] px-2.5 font-semibold flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#D96B43]" />
          <span>ACTIVE LAKE:</span>
        </span>
        {lakePills.map((pill) => {
          const isActive = (selectedLakeId ? selectedLakeId === pill.id : lake.id === pill.id);
          return (
            <button
              key={pill.id}
              onClick={() => {
                if (setSelectedLakeId) setSelectedLakeId(pill.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#D96B43] text-white shadow-sm font-semibold'
                  : 'bg-[#F4F0E8] text-[#2D2A26] hover:bg-[#EAE4D9] border border-[#E5E0D8]'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* 2. Top Header & Sensor Switcher Bar */}
      <div className="warm-card rounded-xl p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#D96B43]" />
            <span className="text-xs font-mono uppercase tracking-wider text-[#D96B43] font-semibold">
              3D TOPOGRAPHIC SENTINEL FORENSICS ENGINE
            </span>
          </div>
          <h2 className="text-lg font-bold text-[#2D2A26] mt-0.5 flex items-center gap-2">
            <span>{lake.name} — {lake.basin} ({lake.elevation_m}m AMSL)</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F4F0E8] text-[#6B665E] border border-[#E5E0D8]">
              SWISS ALPS
            </span>
          </h2>
        </div>

        {/* Multi-Sensor Switcher Buttons */}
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
              <span>Sentinel-1 SAR Radar ({currentEntry.sar_threshold_db != null ? `${currentEntry.sar_threshold_db.toFixed(2)} dB` : 'C-Band'})</span>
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

      {/* 3. Main 3D Canvas Viewport */}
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
              isCurrentCritical
                ? 'bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] animate-pulse'
                : currentEntry.status?.toUpperCase() === 'ELEVATED'
                ? 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]'
                : 'bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0]'
            }`}>
              {currentEntry.status?.toUpperCase() || 'STABLE'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-[#6B665E]">Surface Area:</span>
              <div className="text-[#2D2A26] font-bold text-sm">{currentEntry.surface_area_sqkm.toFixed(2)} km²</div>
            </div>
            <div>
              <span className="text-[#6B665E]">Impounded Volume:</span>
              <div className="text-[#2563EB] font-bold text-sm">{currentEntry.volume_mcm.toFixed(2)} MCM</div>
            </div>
            <div>
              <span className="text-[#6B665E]">Sensor Utilized:</span>
              <div className="text-[#2D2A26] truncate">{sensorUtilizedName}</div>
            </div>
            <div>
              <span className="text-[#6B665E]">{thresholdLabel}</span>
              <div className="text-[#059669] font-medium">{thresholdValue}</div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-[#E5E0D8] text-[10px] text-[#6B665E] leading-tight">
            <strong>Forensic Notes:</strong> {currentEntry.notes}
          </div>
        </div>

        {/* Dynamic Glacier Notch Visual Marker Tag (Top-Right) */}
        <div className={`absolute top-4 right-4 p-3.5 rounded-xl bg-white/95 backdrop-blur-md border text-xs font-mono max-w-xs shadow-md transition-all ${
          isCurrentCritical ? 'border-[#FECACA] ring-1 ring-[#EF4444]/40' : 'border-[#E5E0D8]'
        }`}>
          <div className={`font-bold flex items-center gap-1.5 ${isCurrentCritical ? 'text-[#DC2626]' : 'text-[#D97706]'}`}>
            <ShieldAlert className="w-4 h-4" />
            <span>{notchDetails.title}</span>
          </div>
          <div className="text-[11px] text-[#6B665E] mt-1">
            {notchDetails.coords}
          </div>
          <div className="text-[10px] text-[#6B665E] mt-1 font-sans leading-tight">
            {notchDetails.desc}
          </div>
          {isCurrentCritical && (
            <div className="mt-1.5 text-[10px] font-mono text-[#DC2626] font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] animate-ping" />
              <span>ACTIVE SURVEILLANCE & DANGER PULSE ENGAGED</span>
            </div>
          )}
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
            Glacial Intake Notch
          </button>
          <button
            onClick={() => applyCameraPreset('valley')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              cameraPreset === 'valley' ? 'bg-[#FBF2ED] text-[#D96B43] font-semibold border border-[#F4D3C5]' : 'text-[#6B665E] hover:bg-[#F4F0E8]'
            }`}
            title={`Downstream Valley Runoff (${valleyRunoffLabel})`}
          >
            {valleyRunoffLabel}
          </button>
          <button
            onClick={() => applyCameraPreset('ridge')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              cameraPreset === 'ridge' ? 'bg-[#FBF2ED] text-[#D96B43] font-semibold border border-[#F4D3C5]' : 'text-[#6B665E] hover:bg-[#F4F0E8]'
            }`}
          >
            Lateral Moraine Ridge
          </button>
          <button
            onClick={() => applyCameraPreset('nadir')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              cameraPreset === 'nadir' ? 'bg-[#FBF2ED] text-[#D96B43] font-semibold border border-[#F4D3C5]' : 'text-[#6B665E] hover:bg-[#F4F0E8]'
            }`}
          >
            Nadir 2D Overview
          </button>
        </div>

        {/* Controls legend */}
        <div className="absolute bottom-4 right-4 text-[10px] font-mono text-[#6B665E] bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#E5E0D8] pointer-events-none shadow-sm">
          Click & Drag: Orbit | Scroll: Zoom | Red Halo: Danger Ring
        </div>
      </div>

      {/* 4. Dynamic Time-Slider & Playback Bar */}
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

          <div className="w-full md:w-3/5 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#6B665E]">
              <span>2018 Baseline</span>
              <span className={`font-semibold ${isCurrentCritical ? 'text-[#DC2626] font-bold' : 'text-[#D97706]'}`}>
                {selectedYear}: {currentEntry.surface_area_sqkm.toFixed(2)} km² • {currentEntry.volume_mcm.toFixed(2)} MCM ({currentEntry.status?.toUpperCase()})
              </span>
              <span>2026 Surveillance</span>
            </div>

            <div className="relative w-full">
              <input
                type="range"
                min={2018}
                max={2026}
                step={1}
                value={selectedYear}
                onChange={(e) => {
                  setIsPlaying(false);
                  setSelectedYear(parseInt(e.target.value, 10));
                }}
                className="w-full h-2 bg-[#E5E0D8] rounded-lg appearance-none cursor-pointer accent-[#D96B43]"
              />
            </div>

            {/* Cleanly aligned tick markers and year labels for all 9 years (2018-2026) */}
            <div className="flex justify-between text-[10px] font-mono text-[#6B665E] px-0.5">
              {availableYears.map(yr => {
                const isSelected = selectedYear === yr;
                return (
                  <button
                    key={yr} 
                    type="button"
                    className={`flex flex-col items-center cursor-pointer transition-colors ${
                      isSelected ? 'text-[#D96B43] font-bold' : 
                      yr === 2018 ? 'text-[#DC2626] font-semibold' : 'hover:text-[#2D2A26]'
                    }`}
                    onClick={() => {
                      setIsPlaying(false);
                      setSelectedYear(yr);
                    }}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full mb-1 ${
                      isSelected ? 'bg-[#D96B43]' : yr === 2018 ? 'bg-[#DC2626]' : 'bg-[#D5CEC4]'
                    }`} />
                    <span>{yr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
