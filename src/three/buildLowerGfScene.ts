import {g12DiningPassagePosition,g12DiningPendantX,g12DiningPendantZ,g12KitchenDiningPlantPosition} from '../utils/g12DiningPassageReview';
import {authoredWardrobeLeaves} from './authoredWardrobe';
import type {LowerGfInteractionUnit} from '../utils/sharedUnitInteractions';
import {makeG12WallSconce} from './g12WallSconce';
import {blueG13DonorSofa} from './g13BlueDonorSofa';
import {upgradeG11SofaNormal,upgradeG12SofaNormal} from './g11SofaNormalTrial';
import {makeG13Wardrobe,useG13Wardrobe,type WardrobeLeaf} from './g13Wardrobe';
import * as THREE from 'three';
import { G13_COFFEE_MAPS, configureCoffeeTexture, makeG13CoffeeStyle, useG13CoffeeStyle } from './g13CoffeeStyle';
import { createG11SatinCabinetGate, G11_SATIN_CABINET_MAPS, type CabinetMapRole, useG11SatinCabinet, validCabinetFrontMetricUv } from './g11SatinCabinetReview';
import {useLgfSatinCabinet,type LgfSatinCabinetScope} from './lgfSatinCabinetReview';
import {useWorktopClearcoat,makeWorktopClearcoat} from './lgfWorktopClearcoatReview';
import {makeLgfSkirtingEdge,type SkirtScope} from './lgfSkirtingEdgeReview';
import {RUG_MAPS,planRugBinding,completeRugBindings,makeRugReviewMaterial,type RugScope,type RugBinding,type RugRole} from './lgfWoolRugReview';
import { createG13MediaChoice, createG13SceneOakCache, makeG13MediaStyle, useG13MediaStyle } from './g13MediaStyle';
import { attachClipPlaneToRoot } from './viewerHelpers';
import { createG13FridgeHandle, type G13FridgeHandle } from './g13FridgeReview';
import {gothicOwner} from './lgfGothicSource';
import {G11_QUILT_NORMAL,G11_QUILT_ROUGH,configureG11CottonNormal,cloneG11CottonRoughness,installG11CottonQuilt,g12QuiltNormalUrl,configureG12CottonNormal,cloneG12CottonRoughness,installG12CottonQuilt,type G12CottonQuiltOwner} from './g11CottonQuiltReview';
import {createOriginalPillowCache,verifiedOriginalPillowBytes,createOriginalPillowMapCache,installOriginalDuvetPillows} from './lgfOriginalDuvetPillows';
import {secondBedsideFurniture,isSecondBedsideId,verifySecondBedsideDonor,secondBedsideDecorPropsAllowed} from './lgfSecondBedsideTables';
import {isPaddedBedId,createPaddedBeddingCache,verifiedPaddedBytes,createPaddedMapCache,configurePaddedMap,PADDED_MAPS} from './g13PaddedBedding';
import { G13_BED_DONOR_ENVELOPE, makeG13BedroomStyle, useG13BedroomStyle } from './g13BedroomStyleReview';
import { G13_TEDDY_MAPS, configureTeddyMap, createTeddyCache } from './g13BedroomSoftReview';
import { groundG13VisibleBase, fitG13UndercounterHeight } from './g13Grounding';
import { makeG13Shower, useG13Shower } from './g13ShowerReview';
import { G13_CURRENT_SOFA_ENVELOPE, makeG13ModernSofa, useG13ModernSofa } from './g13ModernSofa';
import { configureG13LinenTexture, G13_LINEN_TILE_M, G13_LINEN_MAP_URLS, type G13LinenMaps, type LinenMapRole } from './g13ScannedLinen';
import { createG11CurtainLinenGate, G11_CURTAIN_LINEN_MAPS, type G11CurtainMapRole } from './g11CurtainLinenReview';
import { createLgfCurtainLinenGate, type CurtainMaterialBinding, type CurtainReviewRole } from './lgfCurtainLinenReview';
import {
  LOWER_GF_DOORS,
  LOWER_GF_FURNITURE,
  LOWER_GF_POINT_LIGHTS,
  LOWER_GF_ROOMS,
  LOWER_GF_STAIRS,
  LOWER_GF_WALLS,
  WALL_TYPE_SPECS,
  northFacadeZ,
  type LowerGfDoorDef,
  type LowerGfFurnitureDef,
  type WallTypeId,
} from '../data/lowerGfPlan';
import {
  LOWER_GF_CORE_REPLACEMENTS,
  LOWER_GF_EXTERIOR_PLACEMENTS,
  LOWER_GF_EXTRA_PLACEMENTS,
  MASTER_ASSET_CATALOG,
} from '../data/furnishingManifest';
import { disposeMirrorReflectors, mountFurnishingSlot } from './barclayAssetLoader';
import { g13FurnishingPriority } from './g13AssetPriorityReview';
import {
  createArtCanvasTexture,
  createCanalNormalTexture,
  createContactShadowTexture,
  createInductionHobTexture,
  createPlasterNormalTexture,
  createProceduralBrickCobbleTexture,
  createProceduralCurtainTexture,
  createProceduralOakTextures,
  createProceduralPlasterTextures,
  createProceduralQuartzTexture,
  createProceduralRugTexture,
  createProceduralTileTextures,
  createTvAmbientTexture,
} from './lowerGfTextures';

import { resolveWindowBackdropSide } from './interactiveProps';
import {
  applyTvChannelState,
  getCanalBackdropTexture,
  registerLampInteractiveGroup,
  type InteractiveCurtainHandle,
  type InteractiveLampHandle,
  type InteractiveTvHandle,
} from './interactivePropsThree';

import { SCANNED_TV_WALL_MAPS, type ScannedTvWallUnit, type ScannedTvWallRole, type ScannedTvWallBinding, scannedTvWallGroupMatches, planScannedTvWallFace, completeScannedTvWallBindings, setScannedTvWallFace, createScannedTvWallMapGate } from './lgfScannedTvWallReview';
import { G13_PLASTER_URLS, G13_PLASTER_SEGMENTS, type G13PlasterBinding, type G13PlasterRole, configureG13PlasterTexture, createG13PlasterMapGate, planG13PlasterFace, setG13PlasterFace } from './g13PlasterReview';

export interface LowerGfDoorHandle {
  def: LowerGfDoorDef;
  pivot: THREE.Group;
  hitMesh: THREE.Mesh;
  openRotY: number;
  closedRotY: number;
  curRotY: number;
  open: boolean;
}

export interface LowerGfSceneResources {
  root: THREE.Group;
  ceilingMesh: THREE.Group;
  doors: LowerGfDoorHandle[];
  collidableMeshes: THREE.Object3D[];
  interactiveMeshes: THREE.Object3D[];
  tvHandles: InteractiveTvHandle[];
  wardrobeLeaves: WardrobeLeaf[];
  lampHandles: InteractiveLampHandle[];
  curtainHandles: InteractiveCurtainHandle[];
  fridgeHandle: {current:G13FridgeHandle|null};
  fridgeHandles: Partial<Record<LowerGfInteractionUnit,G13FridgeHandle>>;
  streetTex: THREE.Texture;
  pointLights: THREE.PointLight[];
  exteriorLights: THREE.PointLight[];
  backdropMaterials: THREE.MeshBasicMaterial[];
  ceilingLightMaterials: THREE.MeshStandardMaterial[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  streetLampMaterials: THREE.MeshStandardMaterial[];
  streetPoolMaterials: THREE.MeshBasicMaterial[];
  windowRectLights: THREE.RectAreaLight[];
  canalNormalTex: THREE.Texture;
  setWallTypeOverlay: (enabled: boolean) => void;
  dispose: () => void;
}

export function buildLowerGfScene(options: {
  isMobile: boolean;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  g13GroundingReview?: boolean;
  clipPlane?: THREE.Plane;
  onTextureLoad?: () => void;
  onAsyncAssetLoaded?: () => void;
  getMainLightsOn?: () => boolean;
  ownedRuntimePointStockHooks?: (m:THREE.MeshStandardMaterial)=>boolean;
  isDisposed?: () => boolean;
  /** Local G.13 lounge queue experiment only; absent for ordinary scene creation. */
  g13InitialPriorityActive?: () => boolean;
  g13BlueSofa?: boolean;
  g11SofaNormalReview?: boolean;
  g12SofaNormalReview?: boolean;
  g13ModernSofaReview?: boolean;
  g13LinenReview?: boolean;
  /** Local G.11 blackout curtain finish only; absent for ordinary scenes. */
  g11CurtainLinenReview?: boolean;
  /** Strict all-ground-floor curtain material preview, independent of geometry. */
  lgfCurtainLinenReview?: boolean;
  g13DarkLinenReview?: boolean;
  g13SoftSofaReview?: boolean;
  g13SculptedSofaReview?: boolean;
  g11BedScreenPlasterReview?: boolean;
  lowerGfPlasterSamplingReview?: boolean;
  lgfSkirtingEdgeScope?:SkirtScope|null;
  lowerGfSozaiWoodFloorReview?: boolean;
  g11SozaiPlasterReview?: boolean;
  g11SozaiRugReview?: boolean;
  lgfWoolRugScope?: RugScope|null;
  scannedTvWallUnit?: ScannedTvWallUnit | null;
  scannedTvWallUnits?: readonly ScannedTvWallUnit[];
  g13PlasterReview?: boolean;
  g13CoffeeStyleReview?: boolean;
  /** Local G11 south cabinet-front finish only; default off. */
  g11SatinCabinetReview?: boolean;
  lgfSatinCabinetScope?: LgfSatinCabinetScope|null;
  lgfWorktopClearcoatScope?:LgfSatinCabinetScope|null;
  g13MediaStyleReview?: boolean;
  g13WardrobeReview?: boolean;
  g13BedroomStyleReview?: boolean;
  g13BedroomSoftReview?: boolean;
  g13PaddedBeddingRelease?:boolean;
  originalDuvetPillowsRelease?:boolean;
  g11CottonQuiltReview?:boolean;
  onG11CottonQuiltReady?:()=>void;
  g12CottonQuiltReview?:boolean;
  onG12CottonQuiltReady?:(owner:G12CottonQuiltOwner)=>void;
  onOriginalDuvetPillowsReady?:(id:string)=>void;
  secondBedsideRelease?:boolean;
  onSecondBedsideReady?:(id:string)=>void;
  onG13PaddedBeddingReady?:(id:string)=>void;
  g13FridgeReview?: boolean;
  onG13FridgeReady?: () => void;
  sharedUnitInteractions?: boolean;
  g12DiningPassageReview?: boolean;
  g12KitchenDiningReview?: boolean;
  g12PlantNookReview?: boolean;
  onUnitFridgeReady?: (unit:LowerGfInteractionUnit) => void;
  onUnitTvReady?: (unit:LowerGfInteractionUnit) => void;
  onUnitWardrobeReady?: (id:string)=>void;
  g13ShowerReview?: boolean;
}): LowerGfSceneResources {
  const {
    g13GroundingReview = false,
    isMobile,
    isSoftwareGl,
    maxAnisotropy,
    clipPlane,
    onTextureLoad,
    onAsyncAssetLoaded,
    getMainLightsOn,
    ownedRuntimePointStockHooks,
    isDisposed,
    g13InitialPriorityActive,
    g13BlueSofa = false,
    g11SofaNormalReview = false,
    g12SofaNormalReview = false,
    g13ModernSofaReview = false,
    g13LinenReview = false,
    g11CurtainLinenReview = false,
    lgfCurtainLinenReview = false,
    g13DarkLinenReview = false,
    g13SoftSofaReview = false,
    g13SculptedSofaReview = false,
    g11BedScreenPlasterReview = false,
    lowerGfPlasterSamplingReview = false,
    lgfSkirtingEdgeScope=null,
    lowerGfSozaiWoodFloorReview = false,
    g11SozaiPlasterReview = false,
    g11SozaiRugReview = false,
    lgfWoolRugScope = null,
    scannedTvWallUnit = null,
    scannedTvWallUnits,
    g13PlasterReview = false,
    g13CoffeeStyleReview = false,
    g11SatinCabinetReview = false,
    lgfSatinCabinetScope = null,
    lgfWorktopClearcoatScope = null,
    g13MediaStyleReview = false,
    g13WardrobeReview = false,
    g13BedroomStyleReview = false,
    g13BedroomSoftReview = false,
    g13PaddedBeddingRelease=false,
    originalDuvetPillowsRelease=false,onOriginalDuvetPillowsReady,
    g11CottonQuiltReview=false,onG11CottonQuiltReady,
    g12CottonQuiltReview=false,onG12CottonQuiltReady,
    secondBedsideRelease=false,onSecondBedsideReady,
    onG13PaddedBeddingReady,
    g13FridgeReview = false,
    onG13FridgeReady,
    sharedUnitInteractions=false,
    g12DiningPassageReview=false,
    g12KitchenDiningReview=false,
    g12PlantNookReview=false,
    onUnitFridgeReady,
    onUnitTvReady,
    onUnitWardrobeReady,
    g13ShowerReview = false,
  } = options;
  const root = new THREE.Group();
  root.name = 'LowerGroundFloor_CAD';

  const disposables = new Set<{ dispose: () => void }>();
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.add(item);
    return item;
  };

  const geoCache = new Map<string, THREE.BufferGeometry>();
  const memoGeo = (key: string, create: () => THREE.BufferGeometry): THREE.BufferGeometry => {
    const cached = geoCache.get(key);
    if (cached) return cached;
    const g = track(create());
    geoCache.set(key, g);
    return g;
  };

  const texLoader = new THREE.TextureLoader();
  let sceneOakCache: ReturnType<typeof createG13SceneOakCache> | null = null;
  const subscribeG13Oak = (subscriber: Parameters<ReturnType<typeof createG13SceneOakCache>['subscribe']>[0]) => {
    // Lazy scene life: absent style flags request nothing; both styles share the
    // same three decoded, tracked textures without duplicate downloads.
    if (!sceneOakCache) {
      sceneOakCache = track(createG13SceneOakCache((role, loaded, failed) => {
        const texture = track(texLoader.load(G13_COFFEE_MAPS[role], loaded, undefined, failed));
        configureCoffeeTexture(texture, role, isMobile ? 1 : maxAnisotropy);
      }, () => !!isDisposed?.()));
    }
    sceneOakCache.subscribe(subscriber);
  };
  const bedroomTeddyCache=createTeddyCache((role,ready,failed)=>{
    const texture=track(texLoader.load(G13_TEDDY_MAPS[role],loaded=>{
      configureTeddyMap(loaded,role,isMobile?1:maxAnisotropy);
      ready(loaded);
    },undefined,failed));
  },()=>!!isDisposed?.());
  const paddedBeddingCache=g13PaddedBeddingRelease?track(createPaddedBeddingCache(verifiedPaddedBytes,()=>!!isDisposed?.())):undefined;
  const originalG12PillowCache=originalDuvetPillowsRelease?track(createOriginalPillowCache('g12',verifiedOriginalPillowBytes,()=>!!isDisposed?.())):undefined;
  const originalG11PillowCache=originalDuvetPillowsRelease?track(createOriginalPillowCache('g11',verifiedOriginalPillowBytes,()=>!!isDisposed?.())):undefined;
  const originalPillowMapCache=createOriginalPillowMapCache((role,ready,failed)=>{track(texLoader.load(PADDED_MAPS[role].path,loaded=>ready(configurePaddedMap(loaded,role,isMobile?1:maxAnisotropy)),undefined,failed));},()=>!!isDisposed?.());
  const paddedMapCache=createPaddedMapCache((role,ready,failed)=>{track(texLoader.load(PADDED_MAPS[role].path,loaded=>ready(configurePaddedMap(loaded,role,isMobile?1:maxAnisotropy)),undefined,failed));},()=>!!isDisposed?.());
  const mSuffix = isMobile ? '_m' : '';
  const loadTex = (url: string, srgb: boolean, rep = 1) => {
    const t = track(texLoader.load(url, onTextureLoad));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = isMobile ? 1 : Math.min(8, maxAnisotropy);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
    if (rep !== 1) t.repeat.set(rep, rep);
    return t;
  };

  // Procedural paired PBR maps + existing architectural photos
  const oakTexSet = createProceduralOakTextures(maxAnisotropy, isMobile);
  track(oakTexSet.albedo);
  track(oakTexSet.roughness);
  const oakNormal = loadTex(`/tex/oak_n${mSuffix}.jpg`, false, 4.5);

  const fabD = loadTex(`/tex/teddy_d${mSuffix}.jpg`, true, 2.2);
  const fabN = loadTex(`/tex/teddy_n${mSuffix}.jpg`, false, 2.2);
  const fabR = loadTex(`/tex/teddy_r${mSuffix}.jpg`, false, 2.2);

  const streetTex = loadTex('/tex/whitworth.jpg', true, 1);
  const tileTexSet = createProceduralTileTextures(maxAnisotropy, isMobile);
  track(tileTexSet.albedo);
  track(tileTexSet.roughness);

  const plasterTexSet = createProceduralPlasterTextures();
  track(plasterTexSet.albedo);
  track(plasterTexSet.roughness);
  const plasterNormalTex = track(createPlasterNormalTexture());
  if (lowerGfPlasterSamplingReview) {
    plasterNormalTex.magFilter = THREE.LinearFilter;
    plasterNormalTex.minFilter = THREE.LinearMipmapLinearFilter;
    plasterNormalTex.generateMipmaps = true;
    plasterNormalTex.anisotropy = isMobile ? 1 : Math.min(8, maxAnisotropy);
    plasterNormalTex.needsUpdate = true;
  }

  const rugTex = track(createProceduralRugTexture(maxAnisotropy, isMobile));
  const curtainTex = track(createProceduralCurtainTexture());
  const brickCobble = createProceduralBrickCobbleTexture(maxAnisotropy, isMobile);
  track(brickCobble.brick);
  track(brickCobble.cobble);

  const quartzTex = track(createProceduralQuartzTexture());
  const hobTex = track(createInductionHobTexture());
  const tvTex = track(createTvAmbientTexture());
  const artTextures = [
    track(createArtCanvasTexture(0)),
    track(createArtCanvasTexture(1)),
    track(createArtCanvasTexture(2)),
  ];
  const contactShadowTex = track(createContactShadowTexture());
  const canalNormalTex = track(createCanalNormalTexture());

  // ─── MATERIALS ───
  const floorOakMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdecbb3,
      map: oakTexSet.albedo,
      normalMap: oakNormal,
      roughnessMap: oakTexSet.roughness,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 1.0,
      metalness: 0.0,
    })
  );

  // Sozai discovery candidate: ambientCG WoodFloor051, CC0, 1.8 x 1.8 m.
  // Explicit trial only. These maps never touch the stair, door or joinery materials.
  // Keep the existing oak maps live until all four maps have loaded successfully.
  if (lowerGfSozaiWoodFloorReview) {
    const tileM = 1.8;
    const slabUvPerM = 0.22;
    const repeat = 1 / (tileM * slabUvPerM);
    const maps = {} as Record<'color' | 'normal' | 'roughness' | 'ao', THREE.Texture>;
    const sources = {
      color: '/review-sozai-floor/color.webp',
      normal: '/review-sozai-floor/normal-gl.webp',
      roughness: '/review-sozai-floor/roughness.webp',
      ao: '/review-sozai-floor/ao.webp',
    } as const;
    const roles = Object.keys(sources) as Array<keyof typeof sources>;
    let remaining = roles.length;
    let failed = false;
    floorOakMat.userData.sozaiWoodFloor = 'pending';
    for (const role of roles) {
      const texture = track(texLoader.load(sources[role], loaded => {
        if (failed || isDisposed?.()) return;
        loaded.colorSpace = role === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        loaded.wrapS = loaded.wrapT = THREE.RepeatWrapping;
        loaded.repeat.set(repeat, repeat);
        loaded.magFilter = THREE.LinearFilter;
        loaded.minFilter = THREE.LinearMipmapLinearFilter;
        loaded.generateMipmaps = true;
        loaded.anisotropy = isMobile ? 1 : Math.min(8, maxAnisotropy);
        loaded.channel = 0; // all slab maps use the existing world-metre UV0
        loaded.needsUpdate = true;
        maps[role] = loaded;
        remaining--;
        if (remaining !== 0) return;
        // This is the shared FLOOR ONLY material; stair and door mats remain untouched.
        floorOakMat.map = maps.color;
        floorOakMat.normalMap = maps.normal;
        floorOakMat.roughnessMap = maps.roughness;
        floorOakMat.aoMap = maps.ao;
        floorOakMat.aoMapIntensity = 0.35;
        floorOakMat.color.setHex(0xffffff); // source albedo already carries colour
        floorOakMat.roughness = 1;
        floorOakMat.normalScale.set(0.75, 0.75);
        floorOakMat.userData.sozaiWoodFloor = 'ready';
        floorOakMat.needsUpdate = true;
        onTextureLoad?.();
      }, undefined, () => {
        failed = true;
        if (!isDisposed?.()) floorOakMat.userData.sozaiWoodFloor = 'fallback';
      }));
      texture.name = 'SozaiFloor051_' + role;
    }
  }

  const bathTileMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3dfd8,
      map: tileTexSet.albedo,
      roughnessMap: tileTexSet.roughness,
      roughness: 0.72,
      metalness: 0.04,
    })
  );

  const stairOakMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc09c72,
      map: oakTexSet.albedo,
      normalMap: oakNormal,
      roughnessMap: oakTexSet.roughness,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const wallMaterialsByType: Record<WallTypeId, THREE.MeshStandardMaterial> = {
    type1: track(
      new THREE.MeshStandardMaterial({
        color: 0xd8d2c8,
        map: plasterTexSet.albedo,
        roughnessMap: plasterTexSet.roughness,
        normalMap: plasterNormalTex,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 1.0,
        metalness: 0.0,
      })
    ),
    type2: track(
      new THREE.MeshStandardMaterial({
        color: 0xd0cac0,
        map: plasterTexSet.albedo,
        roughnessMap: plasterTexSet.roughness,
        normalMap: plasterNormalTex,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 1.0,
        metalness: 0.0,
      })
    ),
    type3: track(
      new THREE.MeshStandardMaterial({
        color: 0xd6cebc,
        map: plasterTexSet.albedo,
        roughnessMap: plasterTexSet.roughness,
        normalMap: plasterNormalTex,
        normalScale: new THREE.Vector2(0.24, 0.24),
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    type4: track(
      new THREE.MeshStandardMaterial({
        color: 0xcbc5bc,
        map: plasterTexSet.albedo,
        roughnessMap: plasterTexSet.roughness,
        normalMap: plasterNormalTex,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 1.0,
        metalness: 0.0,
      })
    ),
  };

  const defaultWallColors: Record<WallTypeId, number> = {
    type1: 0xd8d2c8,
    type2: 0xd0cac0,
    type3: 0xd6cebc,
    type4: 0xcbc5bc,
  };

  const ceilingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2ded6,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const skirtingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9d4ca,
      roughness: 0.52,
      metalness: 0.0,
    })
  );

  const stoneSillMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbcb6aa,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  const brickMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc2b0a4,
      map: brickCobble.brick,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const cobbleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc8c8c6,
      map: brickCobble.cobble,
      roughness: 0.86,
      metalness: 0.04,
    })
  );

  const windowFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.34,
      metalness: 0.78,
    })
  );

  const windowGlassMat = track(
    new THREE.MeshStandardMaterial({
      name: 'Window_glass',
      color: 0xe6f2ff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.06,
      metalness: 0.08,
      envMapIntensity: 1.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const glassClearMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0eef4,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.05,
      envMapIntensity: 1.0,
      depthWrite: false,
    })
  );

  const waterBathMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb7d7e0,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.06,
      envMapIntensity: 1.05,
      depthWrite: false,
    })
  );

  const doorTimberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb78f66,
      map: oakTexSet.albedo,
      normalMap: oakNormal,
      roughnessMap: oakTexSet.roughness,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const brushedSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4d7dc,
      roughness: 0.24,
      metalness: 0.92,
      envMapIntensity: 1.15,
    })
  );

  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe4e8ee,
      roughness: 0.12,
      metalness: 0.96,
      envMapIntensity: 1.3,
    })
  );

  const brassAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9a567,
      roughness: 0.26,
      metalness: 0.9,
      envMapIntensity: 1.15,
    })
  );

  const sofaFabricMat = track(
    new THREE.MeshPhysicalMaterial({
      map: fabD,
      normalMap: fabN,
      roughnessMap: fabR,
      color: 0xe6dac8,
      roughness: 0.96,
      metalness: 0.0,
      sheen: 0.85,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xf7eee2),
    })
  );

  const accentFabricMat = track(
    new THREE.MeshPhysicalMaterial({
      map: fabD,
      normalMap: fabN,
      roughnessMap: fabR,
      color: 0x243652,
      roughness: 0.94,
      metalness: 0.0,
      sheen: 0.9,
      sheenRoughness: 0.54,
      sheenColor: new THREE.Color(0x4c6b96),
    })
  );

  const throwFabricMat = track(
    new THREE.MeshStandardMaterial({
      map: fabD,
      normalMap: fabN,
      color: 0xa6694a,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const bedLinenMat = track(
    new THREE.MeshStandardMaterial({
      map: fabD,
      normalMap: fabN,
      color: 0xdcd7ce,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const pillowFabricMat = track(
    new THREE.MeshStandardMaterial({
      map: fabD,
      normalMap: fabN,
      color: 0xe8e4dc,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const towelMat = track(
    new THREE.MeshStandardMaterial({
      map: fabD,
      normalMap: fabN,
      color: 0xeae5dc,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  const curtainMat = track(
    new THREE.MeshStandardMaterial({
      map: curtainTex,
      color: 0xefe9dd,
      roughness: 0.92,
      metalness: 0.0,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
      depthWrite: true,
    })
  );

  const wardrobePanelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdad2c4,
      roughness: 0.72,
      metalness: 0.0,
    })
  );

  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x593e29,
      roughness: 0.48,
      metalness: 0.04,
    })
  );

  const kitchenCabMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x343940,
      roughness: 0.46,
      metalness: 0.08,
    })
  );

  const kitchenDoorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a2f36,
      roughness: 0.4,
      metalness: 0.1,
    })
  );

  const quartzCounterMat = track(
    new THREE.MeshStandardMaterial({
      map: quartzTex,
      color: 0xe6e1d8,
      roughness: 0.26,
      metalness: 0.04,
      envMapIntensity: 1.1,
    })
  );

  const ceramicWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xecece8,
      roughness: 0.16,
      metalness: 0.04,
      envMapIntensity: 1.15,
    })
  );

  const ceramicSageMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7b8c7d,
      roughness: 0.24,
      metalness: 0.03,
      envMapIntensity: 1.1,
    })
  );

  const amberGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8b4e1e,
      roughness: 0.12,
      metalness: 0.08,
      envMapIntensity: 1.2,
    })
  );

  const hobGlassMat = track(
    new THREE.MeshStandardMaterial({
      map: hobTex,
      roughness: 0.12,
      metalness: 0.14,
      envMapIntensity: 1.2,
    })
  );

  const screenGlassMat = track(
    new THREE.MeshStandardMaterial({
      map: tvTex,
      emissiveMap: tvTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.38,
      roughness: 0.14,
      metalness: 0.1,
      envMapIntensity: 1.15,
    })
  );

  const mirrorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9e1e8,
      roughness: 0.05,
      metalness: 0.95,
      envMapIntensity: 1.4,
    })
  );

  const foliageMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b6a46,
      roughness: 0.46,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const foliageSageMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c7d66,
      roughness: 0.56,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const treeCanopyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.0,
    })
  );

  const soilMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2b2018,
      roughness: 0.96,
      metalness: 0.0,
    })
  );

  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb98261,
      roughness: 0.74,
      metalness: 0.0,
    })
  );

  const doormatMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3c342b,
      roughness: 0.96,
      metalness: 0.0,
    })
  );

  const rugMat = track(
    new THREE.MeshStandardMaterial({
      map: rugTex,
      color: 0xd8cfc0,
      roughness: 0.96,
      metalness: 0.0,
    })
  );

  const warmGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      emissive: 0xffc680,
      emissiveIntensity: 1.9,
      roughness: 0.3,
      metalness: 0.0,
    })
  );

  const ceilingGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      emissive: 0xffc680,
      emissiveIntensity: 1.9,
      roughness: 0.3,
      metalness: 0.0,
    })
  );

  const lampShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4eadb,
      emissive: 0xffb86b,
      emissiveIntensity: 1.2,
      roughness: 0.78,
      side: THREE.DoubleSide,
    })
  );

  const ledStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff0d6,
      emissive: 0xffcf91,
      emissiveIntensity: 1.45,
      roughness: 0.35,
    })
  );

  const artMaterials = artTextures.map((tex) =>
    track(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.65,
        metalness: 0.0,
      })
    )
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const bollardPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      color: 0xffc168,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const streetLampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4b8,
      emissive: 0xffb354,
      emissiveIntensity: 0.0,
      roughness: 0.25,
      metalness: 0.05,
    })
  );

  const streetPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      color: 0xffb24c,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const collidableMeshes: THREE.Object3D[] = [];
  const interactiveMeshes: THREE.Object3D[] = [];
  const tvHandles: InteractiveTvHandle[] = [];
  const wardrobeLeaves: WardrobeLeaf[] = [];
  const lampHandles: InteractiveLampHandle[] = [];
  const curtainHandles: InteractiveCurtainHandle[] = [];
  const fridgeHandle: {current:G13FridgeHandle|null} = {current:null};
  const fridgeHandles: Partial<Record<LowerGfInteractionUnit,G13FridgeHandle>> = {};
  const pointLights: THREE.PointLight[] = [];
  const exteriorLights: THREE.PointLight[] = [];
  const backdropMaterials: THREE.MeshBasicMaterial[] = [];
  const ceilingLightMaterials: THREE.MeshStandardMaterial[] = [ceilingGlowMat];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [
    warmGlowMat,
    lampShadeMat,
    ledStripMat,
  ];
  const streetLampMaterials: THREE.MeshStandardMaterial[] = [streetLampMat];
  const streetPoolMaterials: THREE.MeshBasicMaterial[] = [bollardPoolMat, streetPoolMat];
  const windowRectLights: THREE.RectAreaLight[] = [];
  const doors: LowerGfDoorHandle[] = [];

  // ─── PROCEDURAL GEOMETRY HELPERS ───
  const buildRoundedRectPath = (path: THREE.Path, w: number, d: number, r: number, cw = false) => {
    const hw = w / 2;
    const hd = d / 2;
    const rad = Math.min(r, hw * 0.48, hd * 0.48);
    if (!cw) {
      path.moveTo(-hw + rad, -hd);
      path.lineTo(hw - rad, -hd);
      path.quadraticCurveTo(hw, -hd, hw, -hd + rad);
      path.lineTo(hw, hd - rad);
      path.quadraticCurveTo(hw, hd, hw - rad, hd);
      path.lineTo(-hw + rad, hd);
      path.quadraticCurveTo(-hw, hd, -hw, hd - rad);
      path.lineTo(-hw, -hd + rad);
      path.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
    } else {
      path.moveTo(-hw + rad, -hd);
      path.quadraticCurveTo(-hw, -hd, -hw, -hd + rad);
      path.lineTo(-hw, hd - rad);
      path.quadraticCurveTo(-hw, hd, -hw + rad, hd);
      path.lineTo(hw - rad, hd);
      path.quadraticCurveTo(hw, hd, hw, hd - rad);
      path.lineTo(hw, -hd + rad);
      path.quadraticCurveTo(hw, -hd, hw - rad, -hd);
      path.lineTo(-hw + rad, -hd);
    }
  };

  // Bevelled-box preserving exact outer width w, height h, depth d
  const createBevelBoxGeo = (
    w: number,
    h: number,
    d: number,
    r = 0.025,
    bev = 0.012,
    cache = true
  ): THREE.BufferGeometry => {
    const build = () => {
      const bevel = Math.min(bev, w * 0.15, h * 0.25, d * 0.15);
      const innerW = Math.max(0.01, w - bevel * 2);
      const innerD = Math.max(0.01, d - bevel * 2);
      const rad = Math.min(Math.max(0.002, r - bevel), innerW * 0.45, innerD * 0.45);
      const s = new THREE.Shape();
      buildRoundedRectPath(s, innerW, innerD, rad, false);

      const geo = new THREE.ExtrudeGeometry(s, {
        depth: Math.max(0.004, h - bevel * 2),
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: 6,
      });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, bevel - h / 2, 0);
      return geo;
    };
    return cache ? memoGeo(`bbox:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${r.toFixed(3)}:${bev.toFixed(3)}`, build) : build();
  };

  // Pill/capsule-plan stadium solid preserving exact w, h, d
  const buildStadiumPath = (path: THREE.Path, w: number, d: number, cw = false) => {
    if (w >= d) {
      const r = d / 2;
      const straight = Math.max(0.004, w - d);
      const hx = straight / 2;
      if (!cw) {
        path.moveTo(-hx, -r);
        path.lineTo(hx, -r);
        path.absarc(hx, 0, r, -Math.PI / 2, Math.PI / 2, false);
        path.lineTo(-hx, r);
        path.absarc(-hx, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
      } else {
        path.moveTo(-hx, -r);
        path.absarc(-hx, 0, r, -Math.PI / 2, Math.PI / 2, true);
        path.lineTo(hx, r);
        path.absarc(hx, 0, r, Math.PI / 2, -Math.PI / 2, true);
        path.lineTo(-hx, -r);
      }
    } else {
      const r = w / 2;
      const straight = Math.max(0.004, d - w);
      const hz = straight / 2;
      if (!cw) {
        path.moveTo(r, -hz);
        path.lineTo(r, hz);
        path.absarc(0, hz, r, 0, Math.PI, false);
        path.lineTo(-r, -hz);
        path.absarc(0, -hz, r, Math.PI, Math.PI * 2, false);
      } else {
        path.moveTo(r, -hz);
        path.absarc(0, -hz, r, 0, Math.PI, true);
        path.lineTo(-r, hz);
        path.absarc(0, hz, r, Math.PI, 0, true);
        path.lineTo(r, -hz);
      }
    }
  };

  const createStadiumGeo = (
    w: number,
    h: number,
    d: number,
    bev = 0.008,
    cache = true
  ): THREE.BufferGeometry => {
    const build = () => {
      const bevel = Math.min(bev, w * 0.14, h * 0.28, d * 0.14);
      const innerW = Math.max(0.02, w - bevel * 2);
      const innerD = Math.max(0.02, d - bevel * 2);
      const s = new THREE.Shape();
      buildStadiumPath(s, innerW, innerD, false);

      const geo = new THREE.ExtrudeGeometry(s, {
        depth: Math.max(0.004, h - bevel * 2),
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: 14,
      });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, bevel - h / 2, 0);
      return geo;
    };
    return cache ? memoGeo(`stad:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${bev.toFixed(3)}`, build) : build();
  };

  const hollowStadiumCache = new Map<string, { rim: THREE.BufferGeometry; floor: THREE.BufferGeometry }>();
  const createHollowStadiumGeo = (
    w: number,
    h: number,
    d: number,
    wallThick: number,
    floorThick = 0.055
  ): { rim: THREE.BufferGeometry; floor: THREE.BufferGeometry } => {
    const key = `hstad:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${wallThick.toFixed(3)}:${floorThick.toFixed(3)}`;
    const cached = hollowStadiumCache.get(key);
    if (cached) return cached;

    const bevel = 0.008;
    const innerW = Math.max(0.06, w - bevel * 2);
    const innerD = Math.max(0.06, d - bevel * 2);
    const s = new THREE.Shape();
    buildStadiumPath(s, innerW, innerD, false);

    const hole = new THREE.Path();
    buildStadiumPath(
      hole,
      Math.max(0.05, w - wallThick * 2),
      Math.max(0.05, d - wallThick * 2),
      true
    );
    s.holes.push(hole);

    const rimH = Math.max(0.04, h - floorThick);
    const rim = track(
      new THREE.ExtrudeGeometry(s, {
        depth: Math.max(0.02, rimH - bevel * 2),
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: 14,
      })
    );
    rim.rotateX(-Math.PI / 2);
    rim.translate(0, floorThick + bevel, 0);

    const floor = track(createStadiumGeo(w - 0.02, floorThick, d - 0.02, 0.005, false));
    floor.translate(0, floorThick / 2, 0);
    const res = { rim, floor };
    hollowStadiumCache.set(key, res);
    return res;
  };

  // Curved C-arc backrest centered around -Z (facing +Z)
  const createArcShellGeo = (
    outerR: number,
    innerR: number,
    height: number,
    arcRad: number,
    bev = 0.012
  ): THREE.BufferGeometry =>
    memoGeo(
      `arc:${outerR.toFixed(3)}:${innerR.toFixed(3)}:${height.toFixed(3)}:${arcRad.toFixed(3)}:${bev.toFixed(3)}`,
      () => {
        const bevel = Math.min(bev, (outerR - innerR) * 0.28, height * 0.2);
        const rOut = outerR - bevel;
        const rIn = innerR + bevel;
        // +Math.PI/2 places shape at +Y so rotateX(-Math.PI/2) puts curved backrest on -Z facing +Z
        const startAng = Math.PI / 2 - arcRad / 2;
        const endAng = Math.PI / 2 + arcRad / 2;

        const s = new THREE.Shape();
        s.absarc(0, 0, rOut, startAng, endAng, false);
        s.lineTo(Math.cos(endAng) * rIn, Math.sin(endAng) * rIn);
        s.absarc(0, 0, rIn, endAng, startAng, true);
        s.closePath();

        const geo = new THREE.ExtrudeGeometry(s, {
          depth: Math.max(0.01, height - bevel * 2),
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelSegments: 2,
          curveSegments: 16,
        });
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, bevel - height / 2, 0);
        return geo;
      }
    );

  // Soft crowned organic cushion / mattress / pillow geometry
  const createCrownCushionGeo = (
    w: number,
    h: number,
    d: number,
    crown = 0.022
  ): THREE.BufferGeometry =>
    memoGeo(`crown:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${crown.toFixed(3)}`, () => {
      const geo = new THREE.BoxGeometry(w, h, d, 10, 4, 10);
      const pos = geo.attributes.position;
      const hw = w / 2;
      const hh = h / 2;
      const hd = d / 2;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        const nx = x / hw;
        const ny = y / hh;
        const nz = z / hd;
        const edgeFalloff = Math.max(0, 1 - Math.pow(nx, 4)) * Math.max(0, 1 - Math.pow(nz, 4));
        const dome = edgeFalloff * crown;
        // Gently round perimeter corners and plump the center crown
        const cornerShrink = 1 - 0.08 * Math.pow(Math.abs(nx * nz), 2) - 0.1 * Math.pow(Math.abs(ny), 2);
        x *= cornerShrink;
        z *= cornerShrink;
        y = y * (0.85 + 0.15 * edgeFalloff) + Math.sign(ny || 1) * dome * Math.abs(ny);
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      return geo;
    });

  // Folded sheer linen curtain wave mesh
  const createCurtainWaveGeo = (w: number, h: number, folds = 4): THREE.BufferGeometry =>
    memoGeo(`curtain:${w.toFixed(3)}:${h.toFixed(3)}:${folds}`, () => {
      const geo = new THREE.PlaneGeometry(w, h, folds * 8, 10);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const u = x / w + 0.5;
        const v = 0.5 - y / h; // 0 at top, 1 at bottom
        const wave = Math.sin(u * Math.PI * 2 * folds) * (0.026 + 0.012 * v);
        const flare = 1 + v * 0.07;
        pos.setXYZ(i, x * flare, y, wave);
      }
      geo.computeVertexNormals();
      return geo;
    });

  // Sculpted botanical leaf blade
  const createLeafGeo = (len = 0.19, width = 0.11): THREE.BufferGeometry => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.65, len * 0.25, width * 0.55, len * 0.72, 0, len);
    s.bezierCurveTo(-width * 0.55, len * 0.72, -width * 0.65, len * 0.25, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: 10,
    });
    geo.rotateX(Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = Math.max(0, Math.min(1, z / len));
      // Natural arch droop + subtle midrib V-cup
      const droop = -Math.pow(t, 1.8) * len * 0.22 + Math.sin(t * Math.PI) * 0.015;
      const vCup = Math.abs(x) * 0.25;
      pos.setY(i, y + droop + vCup);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // ─── 1. FLOOR PLATES (LEVEL -0.700 MAIN SLAB + LEVEL 0.000 ENTRY/BATH ZONES) ───
  const buildPolygonSlab = (
    ptsXZ: ReadonlyArray<readonly [number, number]>,
    topY: number,
    thickness: number,
    mat: THREE.Material,
    name: string
  ) => {
    const shape = new THREE.Shape();
    ptsXZ.forEach(([x, z], idx) => {
      if (idx === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();

    const geo = track(
      new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: false,
      })
    );
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.22, pos.getZ(i) * 0.22);
    }
    uv.needsUpdate = true;

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = topY - thickness;
    mesh.name = name;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  const footprintPts: Array<readonly [number, number]> = [
    [-10.2, 4.8],
    [10.35, 4.8],
    [10.35, -0.2],
    [8.5, northFacadeZ(8.5)],
    [-10.2, northFacadeZ(-10.2)],
  ];

  buildPolygonSlab(footprintPts, -0.7, 0.25, floorOakMat, 'FloorSlab_LevelMinus0700');

  const roomById = new Map(LOWER_GF_ROOMS.map((r) => [r.id, r]));
  const buildRoomSlab = (roomId: string, topY: number, thickness: number, mat: THREE.Material, name: string) => {
    const room = roomById.get(roomId);
    if (!room) return;
    buildPolygonSlab(room.polygonXZ, topY, thickness, mat, name);
  };

  buildRoomSlab('g13_entry', 0.0, 0.7, floorOakMat, 'G13_Level000_Lobby');
  buildRoomSlab('g13_st', 0.0, 0.7, floorOakMat, 'G13_Level000_ST');
  buildRoomSlab('g13_bath', 0.0, 0.7, bathTileMat, 'G13_Level000_Bath');

  buildRoomSlab('g12_entry', 0.0, 0.7, floorOakMat, 'G12_Level000_Lobby');
  buildRoomSlab('g12_bath', 0.0, 0.7, bathTileMat, 'G12_Level000_Bath');

  buildRoomSlab('g11_entry', 0.0, 0.7, floorOakMat, 'G11_Level000_Lobby');
  buildRoomSlab('g11_st', 0.0, 0.7, floorOakMat, 'G11_Level000_ST');

  buildRoomSlab('g11_bath', -0.695, 0.02, bathTileMat, 'G11_Bath_Tile');

  const corridorGeo = track(new THREE.BoxGeometry(20.55, 0.16, 1.6));
  const corridorMesh = new THREE.Mesh(corridorGeo, bathTileMat);
  corridorMesh.position.set(0.075, -0.08, 5.6);
  corridorMesh.name = 'Corridor_Apron';
  corridorMesh.receiveShadow = true;
  root.add(corridorMesh);

  // Recessed entry doormats in South corridor outside G.13, G.12, G.11 entrance doors
  for (const matX of [-3.5, 1.3, 8.71]) {
    const dm = new THREE.Mesh(
      track(createBevelBoxGeo(0.95, 0.012, 0.52, 0.015, 0.004)),
      doormatMat
    );
    dm.position.set(matX, 0.006, 5.18);
    dm.receiveShadow = true;
    root.add(dm);
  }

  // ─── 2. SPLIT-LEVEL 4-TREAD STAIRCASES (0.000 m -> -0.700 m) ───
  for (const st of LOWER_GF_STAIRS) {
    const stairGroup = new THREE.Group();
    stairGroup.name = st.id;
    const width = st.x1 - st.x0;
    const run = Math.abs(st.zEndMinus - st.zStartZero);
    const stepD = run / st.steps;
    const stepH = 0.7 / st.steps;
    const dirZ = Math.sign(st.zEndMinus - st.zStartZero);
    const centerX = (st.x0 + st.x1) / 2;

    for (let s = 0; s < st.steps; s++) {
      const topY = -s * stepH;
      const zPos = st.zStartZero + dirZ * (s + 0.5) * stepD;
      // Keep riser top 36mm below tread top so white riser never coplanar z-fights with oak tread
      const blockH = topY + 0.7 - 0.036;
      if (blockH > 0.01) {
        const riserGeo = track(new THREE.BoxGeometry(width - 0.01, blockH, stepD - 0.006));
        const riser = new THREE.Mesh(riserGeo, skirtingMat);
        riser.position.set(centerX, -0.7 + blockH / 2, zPos);
        riser.castShadow = true;
        riser.receiveShadow = true;
        stairGroup.add(riser);
      }
      const treadGeo = track(createBevelBoxGeo(width + 0.015, 0.038, stepD + 0.024, 0.01, 0.006));
      const tread = new THREE.Mesh(treadGeo, stairOakMat);
      tread.position.set(centerX, topY - 0.019, zPos);
      tread.castShadow = true;
      tread.receiveShadow = true;
      stairGroup.add(tread);
    }

    // Mount handrail along the wall-side edge (st.x1) so the open lounge/hallway side stays unobstructed
    const railX = st.x1 - 0.05;
    const inset = 0.06;
    const railSpanZ = Math.max(0.2, run - inset * 2);
    const railDropY = 0.7 * (railSpanZ / run);
    const railLen = Math.hypot(railSpanZ, railDropY);
    const railAngle = Math.atan2(railDropY, railSpanZ);
    const railGeo = track(new THREE.CylinderGeometry(0.016, 0.016, railLen, 12));
    railGeo.rotateX(Math.PI / 2 + dirZ * railAngle);
    const rail = new THREE.Mesh(railGeo, brushedSteelMat);
    rail.position.set(railX, -0.35 + 0.88, (st.zStartZero + st.zEndMinus) / 2);
    rail.castShadow = true;
    stairGroup.add(rail);

    const postSpecs: ReadonlyArray<readonly [number, number, number]> = [
      [st.zStartZero + dirZ * inset, 0.0, 0.88 - railDropY * (inset / railSpanZ)],
      [st.zEndMinus - dirZ * inset, -0.7, 0.88 + railDropY * (inset / railSpanZ)],
    ];
    for (const [postZ, baseY, postH] of postSpecs) {
      const postGeo = track(new THREE.CylinderGeometry(0.014, 0.014, postH, 10));
      const post = new THREE.Mesh(postGeo, brushedSteelMat);
      post.position.set(railX, baseY + postH / 2, postZ);
      post.castShadow = true;
      stairGroup.add(post);

      const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 10, 8)), brushedSteelMat);
      cap.position.set(railX, baseY + postH, postZ);
      stairGroup.add(cap);
    }

    root.add(stairGroup);
  }

  // ─── 3. ARCHITECTURAL WALL BUILDER WITH OPENINGS, BRICK CLADDING, CURTAINS & WINDOW SOFTBOXES ───
  const scannedTvWallAllowed:readonly ScannedTvWallUnit[]=g13PlasterReview?[]:
    [...new Set(scannedTvWallUnits??(scannedTvWallUnit?[scannedTvWallUnit]:[]))].filter(u=>u==='g12'||u==='g13');
  const legacyPlasterAllowed=g13PlasterReview&&!scannedTvWallUnit&&!scannedTvWallUnits?.length;
  const scannedTvWallBindings:Record<ScannedTvWallUnit,(ScannedTvWallBinding|null)[]>={g12:[],g13:[]};
  const scannedTvWallMaterial:Partial<Record<ScannedTvWallUnit,THREE.MeshStandardMaterial>>={};
  const g13PlasterBindings:G13PlasterBinding[]=[];
  let g13PlasterMaterial:THREE.MeshStandardMaterial|null=null;
  let g13PlasterWallOverlay=false;
  // The long east-angle wall has exterior finish on local -Z (BoxGeometry group 5).
  // Trial only its inward +Z face (group 4), preserving all other material owners.
  const g11SozaiWallMeshes: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[]>[] = [];
  let g11SozaiWallMaterial: THREE.MeshStandardMaterial | null = null;
  const restoreG11SozaiWall = (overlay: boolean) => {
    const wall = g11SozaiWallMeshes[0];
    if (!wall || !g11SozaiWallMaterial) return;
    const base = wallMaterialsByType.type4;
    wall.material = overlay ? base : [base, base, base, base, g11SozaiWallMaterial, base];
  };
  const g11ScreenMeshes: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>[] = [];
  let g11ScreenMaterial: THREE.MeshStandardMaterial | null = null;
  const addWallBox = (
    segGroup: THREE.Group,
    wallType: WallTypeId,
    cx: number,
    len: number,
    y0: number,
    y1: number,
    thick: number,
    isCollidable = true
  ) => {
    const h = y1 - y0;
    if (len < 0.01 || h < 0.01) return;
    const geo = track(new THREE.BoxGeometry(len, h, thick));
    const mesh = new THREE.Mesh(geo, wallMaterialsByType[wallType]);
    if (g11SozaiPlasterReview && segGroup.name === 'Wall_ext_east_angled' && wallType === 'type4'
        && geo.groups.length === 6 && geo.groups.every((g,i)=>g.materialIndex===i)) {
      g11SozaiWallMeshes.push(mesh);
    }
    if (g11BedScreenPlasterReview && segGroup.name === 'Wall_g11_bed_screen' && wallType === 'type3') {
      if (!g11ScreenMaterial) {
        const base = wallMaterialsByType.type3;
        g11ScreenMaterial = track(base.clone());
        g11ScreenMaterial.clippingPlanes = base.clippingPlanes;
        g11ScreenMaterial.normalScale.multiplyScalar(0.5);
      }
      mesh.material = g11ScreenMaterial;
      g11ScreenMeshes.push(mesh);
    }
    mesh.position.set(cx, y0 + h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    segGroup.add(mesh);
    if (isCollidable) collidableMeshes.push(mesh);
    for(const unit of scannedTvWallAllowed)if(scannedTvWallGroupMatches(unit,segGroup))
      scannedTvWallBindings[unit].push(planScannedTvWallFace(unit,segGroup,wallType,mesh,wallMaterialsByType.type1));
    if(legacyPlasterAllowed){
      const binding=planG13PlasterFace(mesh,segGroup.name,wallType);
      if(binding)g13PlasterBindings.push(binding);
    }
  };

  const addExteriorBrickClad = (
    segGroup: THREE.Group,
    cx: number,
    len: number,
    y0: number,
    y1: number,
    offsetZ: number
  ) => {
    const h = y1 - y0;
    if (len < 0.02 || h < 0.02) return;
    const geo = track(new THREE.BoxGeometry(len, h, 0.06));
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + len / 2) * 0.36, (pos.getY(i) + h / 2) * 0.42);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, brickMat);
    mesh.position.set(cx, y0 + h / 2, offsetZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    segGroup.add(mesh);
  };

  const addSkirtingRun = (segGroup: THREE.Group, x0: number, x1: number, baseY: number, thick: number) => {
    const len = x1 - x0;
    if (len < 0.08 || baseY < -0.76) return;
    const skirtGeo = track(makeLgfSkirtingEdge(lgfSkirtingEdgeScope,segGroup.name,x0,x1,thick)??new THREE.BoxGeometry(len, 0.085, thick + 0.016));
    const skirt = new THREE.Mesh(skirtGeo, skirtingMat);
    skirt.position.set((x0 + x1) / 2, baseY + 0.0425, 0);
    skirt.receiveShadow = true;
    segGroup.add(skirt);
  };

  // Exterior wall face directions (-1 = -Z exterior side in segGroup, +1 = +Z exterior side)
  const exteriorWallOutSide: Record<string, -1 | 1> = {
    ext_north_canal: -1,
    ext_west_wall: -1,
    ext_east_angled: -1,
    ext_east_south: -1,
  };

  const allCurtainBindings: CurtainMaterialBinding[] = [];
  const allCurtainsTrial = lgfCurtainLinenReview && !g11CurtainLinenReview;
  const legacyCurtainTrial = g11CurtainLinenReview && !lgfCurtainLinenReview;
  for (const wall of LOWER_GF_WALLS) {
    const dx = wall.end[0] - wall.start[0];
    const dz = wall.end[1] - wall.start[1];
    const length = Math.hypot(dx, dz);
    if (length < 0.01) continue;

    const angle = -Math.atan2(dz, dx);
    const thick = wall.thicknessM ?? WALL_TYPE_SPECS[wall.wallType].thicknessMm / 1000;
    const extSide = exteriorWallOutSide[wall.id];

    const segGroup = new THREE.Group();
    segGroup.name = `Wall_${wall.id}`;
    segGroup.position.set(wall.start[0], 0, wall.start[1]);
    segGroup.rotation.y = angle;

    const openings = [...(wall.openings ?? [])].sort((a, b) => a.t0 - b.t0);
    let cursor = 0;

    for (const op of openings) {
      const startX = op.t0 * length;
      const endX = op.t1 * length;
      if (startX > cursor) {
        addWallBox(
          segGroup,
          wall.wallType,
          (cursor + startX) / 2,
          startX - cursor,
          wall.baseY,
          wall.topY,
          thick
        );
        if (extSide) {
          addExteriorBrickClad(
            segGroup,
            (cursor + startX) / 2,
            startX - cursor,
            wall.baseY - 0.12,
            wall.topY,
            extSide * (thick / 2 + 0.03)
          );
        }
        if (wall.wallType !== 'type3') {
          addSkirtingRun(segGroup, cursor, startX, wall.baseY, thick);
        }
      }

      const opW = endX - startX;
      const opCx = (startX + endX) / 2;

      if (op.bottomY > wall.baseY) {
        addWallBox(segGroup, wall.wallType, opCx, opW, wall.baseY, op.bottomY, thick);
        if (extSide) {
          addExteriorBrickClad(
            segGroup,
            opCx,
            opW,
            wall.baseY - 0.12,
            op.bottomY,
            extSide * (thick / 2 + 0.03)
          );
        }
        if (op.kind === 'window') {
          addSkirtingRun(segGroup, startX, endX, wall.baseY, thick);
        }
      }
      if (op.topY < wall.topY) {
        addWallBox(segGroup, wall.wallType, opCx, opW, op.topY, wall.topY, thick);
        if (extSide) {
          addExteriorBrickClad(
            segGroup,
            opCx,
            opW,
            op.topY,
            wall.topY,
            extSide * (thick / 2 + 0.03)
          );
        }
      }

      if (op.kind === 'window') {
        const winH = op.topY - op.bottomY;
        const winCy = (op.bottomY + op.topY) / 2;

        const barH = 0.05;
        const topBar = new THREE.Mesh(
          track(new THREE.BoxGeometry(opW, barH, thick * 0.6)),
          windowFrameMat
        );
        topBar.position.set(opCx, op.topY - barH / 2, 0);
        segGroup.add(topBar);

        const botBar = new THREE.Mesh(
          track(new THREE.BoxGeometry(opW, barH, thick * 0.6)),
          windowFrameMat
        );
        botBar.position.set(opCx, op.bottomY + barH / 2, 0);
        segGroup.add(botBar);

        const mullionCount = Math.max(2, Math.round(opW / 0.95) + 1);
        for (let m = 0; m < mullionCount; m++) {
          const mx = startX + (opW * m) / (mullionCount - 1);
          const mul = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.045, winH, thick * 0.55)),
            windowFrameMat
          );
          mul.position.set(mx, winCy, 0);
          segGroup.add(mul);
        }

        const glass = new THREE.Mesh(
          track(new THREE.PlaneGeometry(opW - 0.04, winH - 0.08)),
          windowGlassMat
        );
        glass.name = `Window_glass_${wall.id}`;
        glass.position.set(opCx, winCy, 0);
        segGroup.add(glass);

        // Interior oak sill + exterior projecting Yorkstone stone sill
        const sill = new THREE.Mesh(
          track(createBevelBoxGeo(opW + 0.06, 0.032, thick + 0.075, 0.01, 0.005)),
          stairOakMat
        );
        sill.position.set(opCx, op.bottomY + 0.016, 0);
        sill.receiveShadow = true;
        segGroup.add(sill);

        if (extSide) {
          const extSill = new THREE.Mesh(
            track(createBevelBoxGeo(opW + 0.12, 0.046, 0.14, 0.008, 0.005)),
            stoneSillMat
          );
          extSill.position.set(opCx, op.bottomY - 0.012, extSide * (thick / 2 + 0.06));
          extSill.castShadow = true;
          extSill.receiveShadow = true;
          segGroup.add(extSill);
        }

        // Full-closing woven-linen blackout drapes + matte black track inside living/bedroom windows
        if (opW >= 1.1 && (wall.id === 'ext_north_canal' || wall.id === 'ext_west_wall')) {
          const curtainZ = thick / 2 + 0.08;
          const trackBar = new THREE.Mesh(
            track(new THREE.BoxGeometry(opW + 0.28, 0.022, 0.024)),
            windowFrameMat
          );
          trackBar.position.set(opCx, op.topY + 0.055, curtainZ);
          segGroup.add(trackBar);

          const panelW = opW * 0.53;
          const panelH = winH + 0.2;
          const panelY = op.topY + 0.045 - panelH / 2;
          const drapeGeo = createCurtainWaveGeo(panelW, panelH, 6);
          const curtainId = `lgf_curtain_${wall.id}_${Math.round(opCx * 10)}`;
          const tMid = (op.t0 + op.t1) / 2;
          const curtainUnit: 'g13' | 'g12' | 'g11' =
            wall.id === 'ext_west_wall'
              ? 'g13'
              : tMid < 0.42
                ? 'g13'
                : tMid < 0.72
                  ? 'g12'
                  : 'g11';
          // One strictly owner-scoped material clone; geometry, original
          // diffuse, clipping, opaque blackout behaviour and animation are preserved.
          const panelMaterial = (allCurtainsTrial || (legacyCurtainTrial && curtainUnit === 'g11'))
            ? track(curtainMat.clone()) : curtainMat;
          if (allCurtainsTrial) {
            allCurtainBindings.push({material:panelMaterial, wallId:wall.id, unitId:curtainUnit,
              curtainId,t0:op.t0,t1:op.t1,bottomY:op.bottomY,topY:op.topY,
              panelWidth:panelW,panelHeight:panelH});
          } else if (panelMaterial !== curtainMat) {
            const gate = track(createG11CurtainLinenGate(
              panelMaterial, panelW, panelH, isMobile ? 1 : maxAnisotropy,
              () => !!isDisposed?.(), () => onTextureLoad?.(),
            ));
            for (const role of Object.keys(G11_CURTAIN_LINEN_MAPS) as G11CurtainMapRole[]) {
              track(texLoader.load(G11_CURTAIN_LINEN_MAPS[role], texture => gate.loaded(role, texture),
                undefined, gate.failed));
            }
          }
          const curtainPanels: InteractiveCurtainHandle['panels'] = [];
          for (const sideSign of [-1, 1]) {
            const closedX = opCx + sideSign * (opW * 0.25);
            const openX = opCx + sideSign * (opW * 0.5 + 0.03);
            const drape = new THREE.Mesh(drapeGeo, panelMaterial);
            drape.position.set(openX, panelY, curtainZ);
            drape.scale.x = 0.22;
            drape.castShadow = true;
            drape.receiveShadow = true;
            drape.userData.interactiveKind = 'curtain';
            drape.userData.interactiveId = curtainId;
            drape.userData.interactiveLabel = 'Window Curtains';
            segGroup.add(drape);
            interactiveMeshes.push(drape);
            curtainPanels.push({
              mesh: drape,
              closedX,
              openX,
              curFactor: 1,
            });
          }
          curtainHandles.push({
            id: curtainId,
            unitId: curtainUnit,
            label: 'Window Curtains',
            panels: curtainPanels,
            open: true,
          });
        }
      } else {
        const casingThick = thick + 0.032;
        for (const jambX of [startX + 0.018, endX - 0.018]) {
          const jamb = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.036, op.topY - op.bottomY, casingThick)),
            skirtingMat
          );
          jamb.position.set(jambX, (op.bottomY + op.topY) / 2, 0);
          segGroup.add(jamb);
        }
        const headCasing = new THREE.Mesh(
          track(new THREE.BoxGeometry(opW, 0.042, casingThick)),
          skirtingMat
        );
        headCasing.position.set(opCx, op.topY - 0.021, 0);
        segGroup.add(headCasing);
      }

      cursor = endX;
    }

    if (cursor < length) {
      addWallBox(
        segGroup,
        wall.wallType,
        (cursor + length) / 2,
        length - cursor,
        wall.baseY,
        wall.topY,
        thick
      );
      if (extSide) {
        addExteriorBrickClad(
          segGroup,
          (cursor + length) / 2,
          length - cursor,
          wall.baseY - 0.12,
          wall.topY,
          extSide * (thick / 2 + 0.03)
        );
      }
      if (wall.wallType !== 'type3') {
        addSkirtingRun(segGroup, cursor, length, wall.baseY, thick);
      }
    }

    if (wall.wallType === 'type3') {
      const cap = new THREE.Mesh(
        track(createBevelBoxGeo(length + 0.02, 0.036, thick + 0.026, 0.01, 0.005)),
        stairOakMat
      );
      cap.position.set(length / 2, wall.topY + 0.018, 0);
      cap.castShadow = true;
      segGroup.add(cap);
    }

    root.add(segGroup);
  }

  // Load the two existing rights-cleared local maps once, only if the exact eight
  // curtains and their closed-panel metric sizes match the pinned plan.
  if (allCurtainsTrial) {
    const gate = track(createLgfCurtainLinenGate(allCurtainBindings, curtainMat,
      G13_LINEN_TILE_M, isMobile ? 1 : maxAnisotropy, track, configureG13LinenTexture,
      () => !!isDisposed?.(), () => onTextureLoad?.()));
    if (gate.state === 'pending') {
      for (const role of Object.keys(G11_CURTAIN_LINEN_MAPS) as CurtainReviewRole[]) {
        track(texLoader.load(G11_CURTAIN_LINEN_MAPS[role], texture => gate.loaded(role,texture),
          undefined, gate.failed));
      }
    }
  }

  // Framed architectural wall art above select solid interior furniture walls
  const procWallArtByPlacementId = new Map<string, THREE.Group>();
  const mountWallArt = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    variant: 0 | 1 | 2,
    placementId: string
  ) => {
    const artGroup = new THREE.Group();
    artGroup.position.set(x, y, z);
    artGroup.rotation.y = rotY;
    const frame = new THREE.Mesh(track(createBevelBoxGeo(w, h, 0.026, 0.008, 0.004)), walnutMat);
    frame.castShadow = true;
    artGroup.add(frame);
    const canvas = new THREE.Mesh(track(new THREE.PlaneGeometry(w - 0.06, h - 0.06)), artMaterials[variant]);
    canvas.position.z = 0.014;
    artGroup.add(canvas);
    root.add(artGroup);
    procWallArtByPlacementId.set(placementId, artGroup);
  };
  mountWallArt(-8.58, 0.78, 4.645, Math.PI, 0.72, 0.85, 0, 'g13_bed1_art');
  mountWallArt(4.155, 0.78, -0.587, -1.415, 0.72, 0.85, 1, 'g12_art_primary');
  mountWallArt(9.73, 0.78, -1.89, -1.307, 0.72, 0.85, 2, 'g11_art_primary');

  // ─── 4. HINGED DOORS WITH ROSE ESCUTCHEONS & CYLINDRICAL LEVERS ───
  for (const d of LOWER_GF_DOORS) {
    const pivot = new THREE.Group();
    pivot.name = `DoorPivot_${d.id}`;
    pivot.position.set(d.hinge[0], d.hinge[1], d.hinge[2]);

    const leafGeo = memoGeo(`door_leaf:${d.width.toFixed(3)}:${d.height.toFixed(3)}`, () => {
      const gLeaf = createBevelBoxGeo(d.width, d.height, 0.042, 0.006, 0.004, false);
      gLeaf.translate(d.width / 2, d.height / 2, 0);
      return gLeaf;
    });
    const leaf = new THREE.Mesh(leafGeo, doorTimberMat);
    leaf.name = `Door_${d.label}`;
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    leaf.userData.doorIdx = doors.length;
    pivot.add(leaf);

    // Rose escutcheons, neck spindles & curved cylindrical lever handles on both door faces
    const roseGeo = track(new THREE.CylinderGeometry(0.026, 0.026, 0.056, 16));
    roseGeo.rotateX(Math.PI / 2);
    const rose = new THREE.Mesh(roseGeo, brushedSteelMat);
    rose.position.set(d.width - 0.085, 1.02, 0);
    leaf.add(rose);

    const leverGeo = track(new THREE.CylinderGeometry(0.009, 0.009, 0.115, 10));
    leverGeo.rotateZ(Math.PI / 2);
    for (const faceSign of [-1, 1]) {
      const neck = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 10)),
        brushedSteelMat
      );
      neck.rotation.x = Math.PI / 2;
      neck.position.set(d.width - 0.085, 1.02, faceSign * 0.036);
      leaf.add(neck);

      const lever = new THREE.Mesh(leverGeo, brushedSteelMat);
      lever.position.set(d.width - 0.135, 1.02, faceSign * 0.049);
      leaf.add(lever);
    }

    const initRot = d.initialOpen ? d.openRotY : d.closedRotY;
    pivot.rotation.y = initRot;
    root.add(pivot);

    doors.push({
      def: d,
      pivot,
      hitMesh: leaf,
      openRotY: d.openRotY,
      closedRotY: d.closedRotY,
      curRotY: initRot,
      open: d.initialOpen,
    });
  }

  // Sozai-selected ambientCG PaintedPlaster017 (CC0 surface photogrammetry).
  // 1024x512 source has no published physical tile size. 2m x 1m is an
  // explicit illustrative trial; the existing wall geometry/UVs are untouched.
  if (g11SozaiPlasterReview && g11SozaiWallMeshes.length === 1) {
    const wall = g11SozaiWallMeshes[0];
    const width = wall.geometry.parameters.width;
    const height = wall.geometry.parameters.height;
    const base = wallMaterialsByType.type4;
    const sources = {color:'/review-sozai-plaster/color.webp',normal:'/review-sozai-plaster/normal-gl.webp',roughness:'/review-sozai-plaster/roughness.webp'} as const;
    const roles = Object.keys(sources) as Array<keyof typeof sources>;
    const maps = {} as Record<keyof typeof sources, THREE.Texture>;
    let remaining = roles.length;
    let failed = false;
    wall.userData.sozaiPlaster = 'pending';
    for (const role of roles) {
      const texture = track(texLoader.load(sources[role], loaded => {
        if (failed || isDisposed?.()) return;
        if (loaded.image?.width !== 1024 || loaded.image?.height !== 512) {
          failed = true;wall.userData.sozaiPlaster = 'fallback';return;
        }
        loaded.colorSpace = role === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        loaded.wrapS = loaded.wrapT = THREE.RepeatWrapping;
        loaded.repeat.set(width / 2, height);
        loaded.magFilter = THREE.LinearFilter;
        loaded.minFilter = THREE.LinearMipmapLinearFilter;
        loaded.generateMipmaps = true;
        loaded.anisotropy = isMobile ? 1 : Math.min(8,maxAnisotropy);
        loaded.needsUpdate = true;
        maps[role] = loaded;
        if (--remaining !== 0) return;
        const material = track(base.clone());
        material.color.setHex(defaultWallColors.type4);
        material.map=maps.color;material.normalMap=maps.normal;material.roughnessMap=maps.roughness;
        material.normalScale.set(.12,.12); // subdued scanned paint relief, not eroded stucco
        material.clippingPlanes=base.clippingPlanes;
        material.name='G11_Inward_PaintedPlaster017_Review';
        material.needsUpdate=true;
        g11SozaiWallMaterial=material;
        wall.userData.sozaiPlaster = 'ready';
        restoreG11SozaiWall(g13PlasterWallOverlay);
        onTextureLoad?.();
      },undefined,()=>{failed=true;if(!isDisposed?.())wall.userData.sozaiPlaster='fallback'}));
      texture.name='SozaiPlaster017_'+role;
    }
  }

  // Exact G13 interior partition: floor and shared wall materials unchanged.
  // No request or UV/material mutation unless opt-in and all three expected
  // segments are structurally verified. Decode failure retains procedural face.
  // Existing admitted PaintedPlaster017 map bytes; keep type1 tint and
  // continuous face-local metres across the lounge TV wall and door header.
  for(const unit of scannedTvWallAllowed)if(completeScannedTvWallBindings(unit,scannedTvWallBindings[unit])){
    const bindings=scannedTvWallBindings[unit];
    const base=wallMaterialsByType.type1;
    const gate=createScannedTvWallMapGate(maps=>{
      if(isDisposed?.())return;
      const material=track(base.clone());
      material.color.setHex(defaultWallColors.type1);
      material.map=maps.color;material.normalMap=maps.normal;material.roughnessMap=maps.roughness;
      material.normalScale.set(.12,.12);
      material.clippingPlanes=base.clippingPlanes;
      material.name=unit.toUpperCase()+'_Lounge_PaintedPlaster017_Review';
      material.needsUpdate=true;
      scannedTvWallMaterial[unit]=material;
      if(!g13PlasterWallOverlay)for(const binding of bindings)setScannedTvWallFace(binding,material);
      onTextureLoad?.();
    },()=>!!isDisposed?.());
    for(const role of Object.keys(SCANNED_TV_WALL_MAPS) as ScannedTvWallRole[]){
      const texture=track(texLoader.load(SCANNED_TV_WALL_MAPS[role],loaded=>{
        if(isDisposed?.())return;
        loaded.colorSpace=role==='color'?THREE.SRGBColorSpace:THREE.NoColorSpace;
        loaded.wrapS=loaded.wrapT=THREE.RepeatWrapping;
        loaded.repeat.set(1,1);loaded.offset.set(0,0);loaded.rotation=0;
        loaded.magFilter=THREE.LinearFilter;loaded.minFilter=THREE.LinearMipmapLinearFilter;
        loaded.generateMipmaps=true;loaded.anisotropy=isMobile?1:Math.max(1,Math.min(8,maxAnisotropy));
        loaded.needsUpdate=true;
        gate.accept(role,loaded);
      },undefined,()=>gate.fail()));
      texture.name='ScannedTvWall017_'+role;
    }
  }

  if(legacyPlasterAllowed&&g13PlasterBindings.length===G13_PLASTER_SEGMENTS){
    const gate=createG13PlasterMapGate(maps=>{
      if(isDisposed?.())return;
      const base=wallMaterialsByType.type1;
      const material=track(base.clone());
      material.name='G13_Lounge_WhitePlaster02_Review';
      material.color.setHex(0xd8d2c8);
      material.map=maps.diffuse;
      material.normalMap=maps.normal;
      material.roughnessMap=maps.roughness;
      material.normalScale.set(0.28,0.28);
      // Keep the live shared clip-plane object (not a stale cloned plane).
      material.clippingPlanes=base.clippingPlanes;
      material.needsUpdate=true;
      g13PlasterMaterial=material;
      if(!g13PlasterWallOverlay)for(const binding of g13PlasterBindings)setG13PlasterFace(binding,material);
      onTextureLoad?.();
    });
    for(const role of Object.keys(G13_PLASTER_URLS) as G13PlasterRole[]){
      const texture=track(texLoader.load(G13_PLASTER_URLS[role],loaded=>{
        if(!isDisposed?.())gate.accept(role,loaded);
      },undefined,()=>gate.fail()));
      configureG13PlasterTexture(texture,role,isMobile?1:maxAnisotropy);
    }
  }

  // ─── 5. SCULPTED COMPOSITE FURNITURE & CONTACT SHADOWS ───
  const sharedLeafGeo = track(createLeafGeo(0.2, 0.11));
  const sharedSmallLeafGeo = track(createLeafGeo(0.08, 0.045));

  // Identical stock door material and physical-scale UVs permit one reuse-only
  // shared review clone across the explicitly admitted runs.
  let lgfSatinDoorMat: THREE.MeshStandardMaterial | undefined;
  let worktopClearcoat:THREE.MeshPhysicalMaterial|null=null;
  const pickWorktop=(id:string)=>{
    if(!useWorktopClearcoat(lgfWorktopClearcoatScope,id,isMobile,isSoftwareGl))return quartzCounterMat;
    if(!worktopClearcoat){const next=makeWorktopClearcoat(quartzCounterMat);if(next)worktopClearcoat=track(next);}
    return worktopClearcoat??quartzCounterMat;
  };
  const woolRugBindings:RugBinding[]=[];
  const woolRugScope=g11SozaiRugReview?null:lgfWoolRugScope;
  const buildFurnitureGroup = (f: LowerGfFurnitureDef): THREE.Group => {
    const g = new THREE.Group();
    g.name = `Furn_${f.id}`;
    g.position.set(f.position[0], f.position[1], f.position[2]);
    g.rotation.y = f.rotY;
    if (f.scale && f.kind !== 'kitchen_counter' && f.kind !== 'bathtub') {
      g.scale.set(f.scale[0], f.scale[1], f.scale[2]);
    }

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      collide = false
    ) => {
      const m = new THREE.Mesh(track(geo), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      if (collide) collidableMeshes.push(m);
      return m;
    };

    const addShadow = (w: number, d: number) => {
      const s = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), contactShadowMat);
      s.rotation.x = -Math.PI / 2;
      s.position.y = 0.004;
      g.add(s);
    };

    if (useG13Wardrobe(f.id, g13WardrobeReview)) {
      const wardrobe = makeG13Wardrobe();
      wardrobe.resources.forEach(resource=>track(resource));
      g.add(wardrobe.group);
      if(clipPlane)attachClipPlaneToRoot(wardrobe.group,clipPlane);
      collidableMeshes.push(wardrobe.body,...wardrobe.leaves.map(leaf=>leaf.collider));
      interactiveMeshes.push(...wardrobe.leaves.map(leaf=>leaf.pivot));
      wardrobe.leaves.forEach(leaf=>{leaf.wardrobeId=f.id;if(sharedUnitInteractions)leaf.pivot.userData.sharedWardrobeId=f.id;});
      wardrobeLeaves.push(...wardrobe.leaves);
      subscribeG13Oak({ready:maps=>{if(wardrobe.apply(maps))onTextureLoad?.();},failed:()=>{}});
      return g;
    }
    if (useG13CoffeeStyle(f.id, g13CoffeeStyleReview)) {
      const prototype = makeG13CoffeeStyle();
      for (const resource of prototype.resources) track(resource);
      g.add(prototype.group);
      // The unchanged Furn_g13_ctable parent remains visible to Inspect and
      // deliberate seat collision; ordinary walking did not use a collider.
      if (prototype.uvReady) {
        subscribeG13Oak({
          ready: maps => { if (!isDisposed?.() && prototype.apply(maps)) onTextureLoad?.(); },
          failed: () => {}, // Retain the existing labelled scalar coffee fallback.
        });
      }
      return g;
    }
    if (useG13BedroomStyle(f.id, g13BedroomStyleReview)) {
      const prototype = makeG13BedroomStyle(f.id, g13BedroomSoftReview);
      if (prototype) {
        for (const resource of prototype.resources) track(resource);
        const slot = new THREE.Group();
        slot.name = `AssetSlot_${f.id}`;
        slot.userData = { slotId: f.id, assetKey: 'double_bed', roomLabel: f.roomId, provisionalG13BedStyle: true };
        slot.add(prototype.mesh);
        // Exact accepted source IDs only. Do not replace visible bedding until both
        // verified geometry bytes and the complete decoded texture set are ready.
        if(paddedBeddingCache&&isPaddedBedId(f.id)){
          paddedBeddingCache.subscribe(f.id,parts=>paddedMapCache.subscribe(maps=>{
            if(isDisposed?.())return;
            const tailored=prototype.applyTailoredBedding?.(undefined,parts);
            if(!tailored)return;
            for(const resource of tailored.resources)track(resource);
            if(clipPlane)attachClipPlaneToRoot(tailored.group,clipPlane);
            if(tailored.applyPaddedFabric?.(maps)){onG13PaddedBeddingReady?.(f.id);onTextureLoad?.();}
          }));
        }
        if(prototype.applyTeddyMaps) bedroomTeddyCache.subscribe(maps=>{
          if(!isDisposed?.() && prototype.applyTeddyMaps?.(maps))onTextureLoad?.();
        });
        g.add(slot);
        addShadow(G13_BED_DONOR_ENVELOPE[0], G13_BED_DONOR_ENVELOPE[2]);
        if (f.collidable) collidableMeshes.push(prototype.mesh);
        g.userData.provisionalG13BedStyle = true;
        return g;
      }
      // If geometry construction fails, leave existing procedural/donor path untouched.
    }
    if (useG13ModernSofa(f.id, g13ModernSofaReview)) {
      const prototype = makeG13ModernSofa(g13LinenReview, g13LinenReview && g13DarkLinenReview, g13SoftSofaReview, g13SculptedSofaReview);
      if (g13LinenReview && prototype.applyScannedLinen) {
        const maps = {} as G13LinenMaps;
        let readyCount = 0;
        let failed = false;
        // The same three decoded image/Texture objects serve every upholstered
        // part. No fetch if either flag is absent or entry is another unit.
        for (const role of Object.keys(G13_LINEN_MAP_URLS) as LinenMapRole[]) {
          const texture = track(texLoader.load(G13_LINEN_MAP_URLS[role], () => {
            if (isDisposed?.() || failed) return;
            if (++readyCount === 3) {
              if (prototype.applyScannedLinen?.(maps)) onTextureLoad?.();
              else prototype.content.userData.scannedLinenStatus = 'fallback';
            }
          }, undefined, () => { failed = true; prototype.content.userData.scannedLinenStatus = 'fallback'; }));
          maps[role] = configureG13LinenTexture(texture, role, Math.min(isMobile ? 2 : 8, maxAnisotropy));
        }
      }
      for (const resource of prototype.resources) track(resource);
      g.add(prototype.content);
      addShadow(G13_CURRENT_SOFA_ENVELOPE[0], G13_CURRENT_SOFA_ENVELOPE[2]);
      if (f.collidable) collidableMeshes.push(...prototype.colliders);
      // Exact outer named group is retained for seat pose and Inspect.
      g.userData.provisionalModernSofa = true;
      return g;
    }
    switch (f.kind) {
      case 'rug': {
        const rug=addPart(createBevelBoxGeo(1, 0.014, 1, 0.03, 0.005), rugMat, 0, 0.008, 0);
        // Preserve the accepted beige diffuse/border pattern and the exact rug
        // geometry; two data maps from photographic Wool Boucle (Poly Haven CC0).
        const woolBinding=planRugBinding(woolRugScope,f,rug,rugMat);
        if(woolBinding)woolRugBindings.push(woolBinding);
        if(g11SozaiRugReview && !lgfWoolRugScope && f.id==='g11_rug' && f.scale?.[0]===1.8 && f.scale?.[2]===1.75){
          const tile=[.3148,.3901] as const; // Sozai catalog reported physical tile size in metres
          const paths={normal:'/review-sozai-rug/normal-gl.jpg',roughness:'/review-sozai-rug/roughness.webp'} as const;
          const maps={} as Record<keyof typeof paths,THREE.Texture>;
          let left=2,failed=false;
          rug.userData.sozaiRug='pending';
          for(const role of Object.keys(paths) as Array<keyof typeof paths>){
            const tex=track(texLoader.load(paths[role], loaded=>{
              if(failed||isDisposed?.())return;
              if(loaded.image?.width!==1024||loaded.image?.height!==1269){failed=true;rug.userData.sozaiRug='fallback';return;}
              loaded.colorSpace=THREE.NoColorSpace;
              loaded.wrapS=loaded.wrapT=THREE.RepeatWrapping;
              // ExtrudeGeometry top UVs are unscaled local metres; parent has
              // exactly 1.8 x 1.75 scale. Retain existing UVs and pattern.
              loaded.repeat.set(1.8/tile[0],1.75/tile[1]);
              loaded.generateMipmaps=true;loaded.minFilter=THREE.LinearMipmapLinearFilter;loaded.magFilter=THREE.LinearFilter;
              loaded.anisotropy=isMobile?1:Math.min(8,maxAnisotropy);
              loaded.needsUpdate=true;maps[role]=loaded;
              if(--left!==0)return;
              const material=track(rugMat.clone());material.name='G11_BoucleRug_Review';
              material.normalMap=maps.normal;material.roughnessMap=maps.roughness;
              material.normalScale.set(.65,.65);material.clippingPlanes=rugMat.clippingPlanes;
              material.needsUpdate=true;rug.material=material;
              rug.userData.sozaiRug='ready';onTextureLoad?.();
            },undefined,()=>{failed=true;if(!isDisposed?.())rug.userData.sozaiRug='fallback'}));
            tex.name='SozaiWoolBoucle_'+role;
          }
        }
        break;
      }

      case 'sofa': {
        addShadow(2.22, 1.02);
        // Splayed tapered walnut legs + brass ferrules (bottom splayed outward)
        for (const lx of [-0.9, 0.9]) {
          for (const lz of [-0.34, 0.34]) {
            const leg = addPart(new THREE.CylinderGeometry(0.023, 0.015, 0.095, 10), walnutMat, lx, 0.046, lz);
            leg.rotation.z = lx < 0 ? -0.1 : 0.1;
            leg.rotation.x = lz < 0 ? 0.09 : -0.09;
            const tip = addPart(
              new THREE.CylinderGeometry(0.017, 0.015, 0.022, 10),
              brassAccentMat,
              lx + (lx < 0 ? -0.005 : 0.005),
              0.011,
              lz + (lz < 0 ? -0.004 : 0.004)
            );
            tip.rotation.copy(leg.rotation);
          }
        }
        // Recessed bevelled walnut plinth
        addPart(createBevelBoxGeo(1.98, 0.085, 0.82, 0.03, 0.01), walnutMat, 0, 0.135, 0, f.collidable);

        // Swept waterfall curved armrests (ExtrudeGeometry side profile)
        const armGeo = memoGeo('sofa_arm', () => {
          const armProfile = new THREE.Shape();
          armProfile.moveTo(-0.42, 0);
          armProfile.lineTo(0.36, 0);
          armProfile.quadraticCurveTo(0.43, 0.02, 0.43, 0.18);
          armProfile.lineTo(0.41, 0.33);
          armProfile.quadraticCurveTo(0.38, 0.42, 0.25, 0.42);
          armProfile.lineTo(-0.34, 0.42);
          armProfile.quadraticCurveTo(-0.43, 0.41, -0.43, 0.32);
          armProfile.closePath();

          const geo = new THREE.ExtrudeGeometry(armProfile, {
            depth: 0.11,
            bevelEnabled: true,
            bevelThickness: 0.018,
            bevelSize: 0.016,
            bevelSegments: 3,
            curveSegments: 10,
          });
          geo.rotateY(-Math.PI / 2);
          geo.translate(0.055, 0, 0);
          return geo;
        });

        const armL = new THREE.Mesh(armGeo, sofaFabricMat);
        armL.position.set(-0.945, 0.17, 0);
        armL.castShadow = true;
        armL.receiveShadow = true;
        g.add(armL);

        const armR = new THREE.Mesh(armGeo, sofaFabricMat);
        armR.position.set(0.945, 0.17, 0);
        armR.castShadow = true;
        armR.receiveShadow = true;
        g.add(armR);

        // Canted curved backrest frame
        const backFrame = addPart(
          createBevelBoxGeo(1.92, 0.46, 0.14, 0.045, 0.02),
          sofaFabricMat,
          0,
          0.44,
          -0.34,
          f.collidable
        );
        backFrame.rotation.x = -0.09;

        // Two plump crowned seat cushions + twin tilted plush backrest cushions
        addPart(
          createCrownCushionGeo(0.88, 0.175, 0.74, 0.026),
          sofaFabricMat,
          -0.445,
          0.265,
          0.03,
          f.collidable
        );
        addPart(
          createCrownCushionGeo(0.88, 0.175, 0.74, 0.026),
          sofaFabricMat,
          0.445,
          0.265,
          0.03,
          f.collidable
        );

        const bCushL = addPart(
          createCrownCushionGeo(0.86, 0.38, 0.15, 0.024),
          sofaFabricMat,
          -0.445,
          0.51,
          -0.21
        );
        bCushL.rotation.x = -0.18;
        const bCushR = addPart(
          createCrownCushionGeo(0.86, 0.38, 0.15, 0.024),
          sofaFabricMat,
          0.445,
          0.51,
          -0.21
        );
        bCushR.rotation.x = -0.18;

        // Angled scatter pillows + draped knitted throw blanket over left arm/seat edge
        const p1 = addPart(createCrownCushionGeo(0.32, 0.28, 0.1, 0.022), accentFabricMat, -0.71, 0.45, -0.12);
        p1.rotation.set(-0.24, 0.4, 0.14);
        const p2 = addPart(createCrownCushionGeo(0.3, 0.26, 0.095, 0.02), bedLinenMat, 0.71, 0.44, -0.12);
        p2.rotation.set(-0.24, -0.38, -0.12);

        const throwGeo = memoGeo('sofa_throw', () => {
          const throwRibbon = new THREE.Shape();
          throwRibbon.moveTo(-0.085, 0.08);
          throwRibbon.quadraticCurveTo(-0.085, 0.43, -0.01, 0.445);
          throwRibbon.quadraticCurveTo(0.08, 0.445, 0.115, 0.22);
          throwRibbon.lineTo(0.145, 0.14);
          throwRibbon.lineTo(0.115, 0.13);
          throwRibbon.quadraticCurveTo(0.06, 0.405, -0.01, 0.415);
          throwRibbon.quadraticCurveTo(-0.06, 0.405, -0.06, 0.08);
          throwRibbon.closePath();
          const geo = new THREE.ExtrudeGeometry(throwRibbon, {
            depth: 0.44,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.008,
            bevelSegments: 2,
            curveSegments: 10,
          });
          geo.translate(0, 0, -0.22);
          return geo;
        });
        const throwMesh = new THREE.Mesh(throwGeo, throwFabricMat);
        throwMesh.position.set(-0.945, 0.17, 0.08);
        throwMesh.castShadow = true;
        g.add(throwMesh);
        break;
      }

      case 'coffee_table': {
        addShadow(0.96, 0.96);
        addPart(new THREE.CylinderGeometry(0.24, 0.25, 0.02, 24), windowFrameMat, 0, 0.01, 0);
        // Sculpted fluted hourglass oak pedestal (LatheGeometry)
        const pedGeo = memoGeo('ct_pedestal', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.01, 0),
              new THREE.Vector2(0.14, 0.01),
              new THREE.Vector2(0.085, 0.1),
              new THREE.Vector2(0.068, 0.19),
              new THREE.Vector2(0.1, 0.28),
              new THREE.Vector2(0.16, 0.34),
            ],
            22
          )
        );
        addPart(pedGeo, walnutMat, 0, 0.02, 0);

        // Bullnose chamfered circular oak tabletop
        const topGeo = memoGeo('ct_top', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.0, 0),
              new THREE.Vector2(0.43, 0),
              new THREE.Vector2(0.45, 0.015),
              new THREE.Vector2(0.435, 0.032),
              new THREE.Vector2(0.0, 0.032),
            ],
            32
          )
        );
        addPart(topGeo, stairOakMat, 0, 0.355, 0);

        // Sculpted ceramic bowl + stacked books + glass candle vessel
        const bowlGeo = memoGeo('ct_bowl', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.01, 0),
              new THREE.Vector2(0.06, 0.008),
              new THREE.Vector2(0.115, 0.055),
              new THREE.Vector2(0.105, 0.065),
              new THREE.Vector2(0.052, 0.02),
              new THREE.Vector2(0.0, 0.014),
            ],
            20
          )
        );
        addPart(bowlGeo, terracottaMat, -0.12, 0.387, 0.06);
        addPart(createBevelBoxGeo(0.22, 0.024, 0.16, 0.005, 0.003), accentFabricMat, 0.14, 0.399, -0.07);
        const topBook = addPart(
          createBevelBoxGeo(0.19, 0.02, 0.14, 0.005, 0.003),
          bedLinenMat,
          0.13,
          0.421,
          -0.065
        );
        topBook.rotation.y = 0.14;
        addPart(new THREE.CylinderGeometry(0.036, 0.034, 0.07, 16), glassClearMat, -0.02, 0.422, -0.18);
        addPart(new THREE.CylinderGeometry(0.028, 0.028, 0.042, 14), warmGlowMat, -0.02, 0.408, -0.18);
        break;
      }

      case 'tv_console': {
        addShadow(1.62, 0.5);
        // Stadium pill-shaped walnut credenza + fluted tambour front + brushed oak top + splayed legs
        addPart(createStadiumGeo(1.5, 0.34, 0.4, 0.012), walnutMat, 0, 0.24, 0, f.collidable);
        addPart(createStadiumGeo(1.52, 0.028, 0.42, 0.008), stairOakMat, 0, 0.424, 0);
        for (let i = -5; i <= 5; i++) {
          addPart(
            createBevelBoxGeo(0.032, 0.3, 0.012, 0.004, 0.003),
            doorTimberMat,
            i * 0.105,
            0.24,
            0.201
          );
        }
        addPart(new THREE.BoxGeometry(0.08, 0.012, 0.016), brassAccentMat, -0.26, 0.26, 0.212);
        addPart(new THREE.BoxGeometry(0.08, 0.012, 0.016), brassAccentMat, 0.26, 0.26, 0.212);
        for (const lx of [-0.56, 0.56]) {
          for (const lz of [-0.12, 0.12]) {
            const leg = addPart(new THREE.CylinderGeometry(0.016, 0.011, 0.08, 8), windowFrameMat, lx, 0.04, lz);
            leg.rotation.z = lx < 0 ? -0.1 : 0.1;
          }
        }
        // Sculpted Y-pedestal + ultra-slim OLED TV + glowing screen + soundbar
        addPart(createBevelBoxGeo(0.28, 0.018, 0.16, 0.008, 0.004), brushedSteelMat, 0, 0.447, -0.02);
        addPart(new THREE.CylinderGeometry(0.018, 0.022, 0.1, 10), brushedSteelMat, 0, 0.49, -0.02);
        addPart(createBevelBoxGeo(1.18, 0.68, 0.028, 0.008, 0.004), windowFrameMat, 0, 0.85, 0.01);
        addPart(new THREE.PlaneGeometry(1.12, 0.62), screenGlassMat, 0, 0.85, 0.026);
        addPart(createStadiumGeo(0.68, 0.05, 0.085, 0.012), windowFrameMat, 0, 0.465, 0.09);
        break;
      }

      case 'dining_set': {
        addShadow(1.55, 1.55);
        // Stadium solid oak tabletop + recessed apron + 4 splayed tapered legs + center stretcher
        addPart(createStadiumGeo(1.24, 0.042, 0.84, 0.012), stairOakMat, 0, 0.74, 0, f.collidable);
        addPart(createStadiumGeo(1.06, 0.036, 0.66, 0.008), walnutMat, 0, 0.702, 0);
        for (const lx of [-0.48, 0.48]) {
          for (const lz of [-0.28, 0.28]) {
            const leg = addPart(new THREE.CylinderGeometry(0.026, 0.017, 0.71, 10), walnutMat, lx, 0.35, lz);
            leg.rotation.z = lx < 0 ? -0.07 : 0.07;
            leg.rotation.x = lz < 0 ? 0.07 : -0.07;
          }
        }
        addPart(createBevelBoxGeo(0.92, 0.024, 0.032, 0.005, 0.003), walnutMat, 0, 0.24, 0);

        // Linen table runner + ceramic vase + 3 eucalyptus stems + stoneware plates & glass tumblers
        addPart(createBevelBoxGeo(0.26, 0.006, 0.76, 0.008, 0.002), bedLinenMat, 0, 0.764, 0);
        const vaseGeo = memoGeo('dining_vase', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.01, 0),
              new THREE.Vector2(0.052, 0.04),
              new THREE.Vector2(0.062, 0.115),
              new THREE.Vector2(0.032, 0.2),
              new THREE.Vector2(0.04, 0.23),
            ],
            18
          )
        );
        addPart(vaseGeo, ceramicSageMat, 0, 0.767, 0);

        for (let s = 0; s < 3; s++) {
          const ang = (s / 3) * Math.PI * 2 + 0.3;
          const stemGeo = memoGeo(`dining_stem:${s}`, () => {
            const sc = new THREE.CatmullRomCurve3([
              new THREE.Vector3(0, 0.96, 0),
              new THREE.Vector3(Math.cos(ang) * 0.04, 1.07, Math.sin(ang) * 0.04),
              new THREE.Vector3(Math.cos(ang) * 0.08, 1.15, Math.sin(ang) * 0.08),
            ]);
            return new THREE.TubeGeometry(sc, 8, 0.004, 6, false);
          });
          addPart(stemGeo, foliageSageMat, 0, 0, 0);
          const lf = new THREE.Mesh(sharedSmallLeafGeo, foliageSageMat);
          lf.position.set(Math.cos(ang) * 0.07, 1.13, Math.sin(ang) * 0.07);
          lf.rotation.set(0.3, -ang, 0);
          lf.castShadow = true;
          g.add(lf);
        }

        const plateGeo = memoGeo('dining_plate', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.0, 0.0),
              new THREE.Vector2(0.095, 0.004),
              new THREE.Vector2(0.115, 0.014),
              new THREE.Vector2(0.092, 0.015),
              new THREE.Vector2(0.0, 0.008),
            ],
            20
          )
        );
        const glassGeo = memoGeo(
          'dining_glass',
          () => new THREE.CylinderGeometry(0.028, 0.023, 0.085, 14)
        );

        // Shared dining chair placement helper used by ALL units (G.13, G.12, G.11):
        // Backrest sits on local -Z, open seat faces +Z, and lookAt points +Z toward the table edge/center.
        const placeDiningChair = (cx: number, cz: number, lookX = cx, lookZ = 0) => {
          const plate = new THREE.Mesh(plateGeo, ceramicWhiteMat);
          plate.position.set(cx, 0.761, Math.sign(cz) * 0.25);
          plate.castShadow = true;
          g.add(plate);
          const glass = new THREE.Mesh(glassGeo, glassClearMat);
          glass.position.set(cx + (cx < 0 ? 0.13 : -0.13), 0.804, Math.sign(cz) * 0.19);
          g.add(glass);

          const cg = new THREE.Group();
          cg.position.set(cx, 0, cz);
          // Orient unparented chair directly toward table centerline/center (+Z = open seat front)
          cg.lookAt(lookX, 0, lookZ);

          // Recessed walnut under-seat apron ring keeps legs cleanly tucked under cushion perimeter
          const apron = new THREE.Mesh(
            track(createStadiumGeo(0.35, 0.026, 0.33, 0.008)),
            walnutMat
          );
          apron.position.y = 0.422;
          apron.castShadow = true;
          cg.add(apron);

          const seat = new THREE.Mesh(
            track(createStadiumGeo(0.41, 0.044, 0.39, 0.014)),
            sofaFabricMat
          );
          seat.position.y = 0.456;
          seat.castShadow = true;
          cg.add(seat);

          // Curved bentwood backrest shell at -Z wrapping around seated person
          const backShell = new THREE.Mesh(
            track(createArcShellGeo(0.23, 0.2, 0.24, Math.PI * 0.9, 0.008)),
            walnutMat
          );
          backShell.position.set(0, 0.69, 0.02);
          backShell.castShadow = true;
          cg.add(backShell);

          // Backrest support posts connecting under-seat apron (-Z side) up into curved shell
          for (const px of [-0.15, 0.15]) {
            const post = new THREE.Mesh(
              track(new THREE.CylinderGeometry(0.012, 0.011, 0.22, 8)),
              walnutMat
            );
            post.position.set(px, 0.535, -0.14);
            post.rotation.x = -0.08;
            post.castShadow = true;
            cg.add(post);
          }

          // Tapered legs socketed inside walnut apron, splaying outward toward the floor
          for (const clx of [-0.125, 0.125]) {
            for (const clz of [-0.115, 0.115]) {
              const leg = new THREE.Mesh(
                track(new THREE.CylinderGeometry(0.015, 0.01, 0.42, 8)),
                walnutMat
              );
              leg.position.set(clx, 0.21, clz);
              leg.rotation.z = clx < 0 ? -0.075 : 0.075;
              leg.rotation.x = clz < 0 ? 0.075 : -0.075;
              leg.castShadow = true;
              cg.add(leg);
            }
          }
          g.add(cg);
        };

        const chairPositions: ReadonlyArray<readonly [number, number]> = [
          [-0.31, -0.53],
          [0.31, -0.53],
          [-0.31, 0.53],
          [0.31, 0.53],
        ];
        for (const [cx, cz] of chairPositions) {
          placeDiningChair(cx, cz, cx, 0);
        }
        break;
      }

      case 'kitchen_counter': {
        const len = f.lengthM ?? (f.scale ? f.scale[0] : 1.0);
        const variant = f.variant ?? 'full';
        addShadow(len + 0.08, 0.72);

        const halfLen = len / 2;
        const openSlots = f.openSlots ?? [];
        const hasFullOpenSlot = openSlots.some((s) => s.mode === 'full');
        const sinkX = f.sinkLocalX ?? (variant === 'full' ? -len * 0.24 : 0);
        const hobX = variant === 'full' ? len * 0.24 : 0;
        const hasSink = variant === 'full' || variant === 'sink_only';

        const subtractOpenSlots = (
          slots: ReadonlyArray<{ lx: number; width: number }>
        ): Array<[number, number]> => {
          let spans: Array<[number, number]> = [[-halfLen, halfLen]];
          for (const sl of slots) {
            const cutA = Math.max(-halfLen, sl.lx - sl.width / 2);
            const cutB = Math.min(halfLen, sl.lx + sl.width / 2);
            const next: Array<[number, number]> = [];
            for (const [a, b] of spans) {
              if (cutB <= a + 0.005 || cutA >= b - 0.005) {
                next.push([a, b]);
              } else {
                if (cutA - a >= 0.04) next.push([a, cutA]);
                if (b - cutB >= 0.04) next.push([cutB, b]);
              }
            }
            spans = next;
          }
          return spans;
        };

        const baseSpans = subtractOpenSlots(openSlots);
        const topSpans = subtractOpenSlots(openSlots.filter((s) => s.mode === 'full'));

        // Exact stock door fronts only; legacy G11 south or explicitly selected
        // G-floor runs. Carcasses, worktops and handles remain unchanged.
        let satinDoorMat: THREE.MeshStandardMaterial | undefined;
        const chooseDoorMat = (geo: THREE.BufferGeometry) => {
          if(g11SatinCabinetReview&&lgfSatinCabinetScope)return kitchenDoorMat;
          const wide=useLgfSatinCabinet(lgfSatinCabinetScope,f.id);
          const legacy=useG11SatinCabinet(g11SatinCabinetReview,f.id);
          if ((!wide&&!legacy) || !validCabinetFrontMetricUv(geo)) return kitchenDoorMat;
          if (wide&&lgfSatinDoorMat) return lgfSatinDoorMat;
          if (!satinDoorMat) {
            satinDoorMat = track(kitchenDoorMat.clone());
            if(wide)lgfSatinDoorMat=satinDoorMat;
            const gate = track(createG11SatinCabinetGate(satinDoorMat, isMobile ? 1 : maxAnisotropy,
              () => !!isDisposed?.(), () => onTextureLoad?.()));
            for (const role of Object.keys(G11_SATIN_CABINET_MAPS) as CabinetMapRole[]) {
              track(texLoader.load(G11_SATIN_CABINET_MAPS[role], texture => gate.loaded(role, texture), undefined, gate.fail));
            }
          }
          return satinDoorMat;
        };

        // Base carcass, end cheeks, recessed kickboard & bevelled doors only in non-open spans
        for (const [sa, sb] of baseSpans) {
          const segLen = sb - sa;
          const segCx = (sa + sb) / 2;
          const segHasSink = hasSink && sa <= sinkX - 0.24 && sb >= sinkX + 0.24;

          addPart(
            createBevelBoxGeo(segLen, segHasSink ? 0.6 : 0.76, 0.59, 0.008, 0.004),
            kitchenCabMat,
            segCx,
            segHasSink ? 0.4 : 0.48,
            -0.01,
            f.collidable
          );
          if (segLen >= 0.08) {
            for (const sx of [sa + 0.012, sb - 0.012]) {
              addPart(new THREE.BoxGeometry(0.022, 0.76, 0.61), kitchenCabMat, sx, 0.48, 0);
            }
            addPart(
              new THREE.BoxGeometry(Math.max(0.06, segLen - 0.02), 0.1, 0.54),
              windowFrameMat,
              segCx,
              0.05,
              -0.02
            );
          }
          if (segLen >= 0.26) {
            const doorCount = Math.max(1, Math.round(segLen / 0.52));
            const doorW = (segLen - 0.03) / doorCount - 0.008;
            for (let di = 0; di < doorCount; di++) {
              const dx = sa + 0.015 + (di + 0.5) * ((segLen - 0.03) / doorCount);
              const doorGeo = createBevelBoxGeo(doorW, 0.74, 0.022, 0.005, 0.003);
              addPart(
                doorGeo,
                chooseDoorMat(doorGeo),
                dx,
                0.48,
                0.305
              );
              addPart(
                new THREE.BoxGeometry(Math.min(0.11, doorW * 0.55), 0.012, 0.016),
                brassAccentMat,
                dx,
                0.825,
                0.316
              );
            }
          }
        }

        // Worktops, recessed sink cutout, upstand, upper cabinets & under-cabinet LED strip
        // (Bridges cleanly over undercounter washer/dishwasher bays, opens fully for range cooker)
        for (const [ta, tb] of topSpans) {
          const topLen = tb - ta;
          const topCx = (ta + tb) / 2;
          const topHasSink = hasSink && ta <= sinkX - 0.26 && tb >= sinkX + 0.26;
          const relSinkX = sinkX - topCx;

          if (topHasSink) {
            const topGeo = memoGeo(
              `kitchen_top:${topLen.toFixed(3)}:${relSinkX.toFixed(3)}`,
              () => {
                const qShape = new THREE.Shape();
                buildRoundedRectPath(qShape, topLen + 0.02, 0.65, 0.012, false);
                const shiftedHole = new THREE.Path();
                const hhw = 0.25;
                const hhd = 0.185;
                const hr = 0.018;
                shiftedHole.moveTo(relSinkX - hhw + hr, -hhd);
                shiftedHole.quadraticCurveTo(relSinkX - hhw, -hhd, relSinkX - hhw, -hhd + hr);
                shiftedHole.lineTo(relSinkX - hhw, hhd - hr);
                shiftedHole.quadraticCurveTo(relSinkX - hhw, hhd, relSinkX - hhw + hr, hhd);
                shiftedHole.lineTo(relSinkX + hhw - hr, hhd);
                shiftedHole.quadraticCurveTo(relSinkX + hhw, hhd, relSinkX + hhw, hhd - hr);
                shiftedHole.lineTo(relSinkX + hhw, -hhd + hr);
                shiftedHole.quadraticCurveTo(relSinkX + hhw, -hhd, relSinkX + hhw - hr, -hhd);
                shiftedHole.lineTo(relSinkX - hhw + hr, -hhd);
                qShape.holes.push(shiftedHole);

                const geo = new THREE.ExtrudeGeometry(qShape, {
                  depth: 0.032,
                  bevelEnabled: true,
                  bevelThickness: 0.004,
                  bevelSize: 0.004,
                  bevelSegments: 2,
                });
                geo.rotateX(-Math.PI / 2);
                return geo;
              }
            );
            addPart(topGeo, pickWorktop(f.id), topCx, 0.864, 0);

            // Recessed stainless steel sink basin walls + floor + chrome strainer + mixer tap
            addPart(new THREE.BoxGeometry(0.51, 0.012, 0.38), brushedSteelMat, sinkX, 0.725, 0);
            addPart(new THREE.BoxGeometry(0.012, 0.17, 0.38), brushedSteelMat, sinkX - 0.25, 0.81, 0);
            addPart(new THREE.BoxGeometry(0.012, 0.17, 0.38), brushedSteelMat, sinkX + 0.25, 0.81, 0);
            addPart(new THREE.BoxGeometry(0.51, 0.17, 0.012), brushedSteelMat, sinkX, 0.81, -0.185);
            addPart(new THREE.BoxGeometry(0.51, 0.17, 0.012), brushedSteelMat, sinkX, 0.81, 0.185);
            addPart(
              new THREE.CylinderGeometry(0.034, 0.034, 0.006, 16),
              chromeMat,
              sinkX,
              0.733,
              0
            );

            const tapGeo = memoGeo(`kitchen_tap:${sinkX.toFixed(3)}`, () => {
              const tapCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(sinkX, 0.9, -0.235),
                new THREE.Vector3(sinkX, 1.09, -0.235),
                new THREE.Vector3(sinkX, 1.15, -0.15),
                new THREE.Vector3(sinkX, 1.1, -0.07),
              ]);
              return new THREE.TubeGeometry(tapCurve, 14, 0.011, 10, false);
            });
            addPart(tapGeo, chromeMat, 0, 0, 0);
            addPart(
              new THREE.CylinderGeometry(0.022, 0.024, 0.025, 12),
              chromeMat,
              sinkX,
              0.912,
              -0.235
            );
            addPart(
              new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8),
              chromeMat,
              sinkX + 0.03,
              0.94,
              -0.235
            );
          } else {
            addPart(
              createBevelBoxGeo(topLen + 0.02, 0.04, 0.65, 0.012, 0.006),
              pickWorktop(f.id),
              topCx,
              0.88,
              0
            );
          }

          // Limestone upstand
          addPart(
            createBevelBoxGeo(topLen + 0.01, 0.09, 0.02, 0.004, 0.003),
            quartzCounterMat,
            topCx,
            0.945,
            -0.315
          );

          // Upper wall cabinets + under-cabinet LED task strip along sink run (clear of tall cooker hood bay)
          if (hasSink && topLen >= 0.48) {
            const cabLen = Math.max(0.42, topLen - 0.04);
            addPart(
              createBevelBoxGeo(cabLen, 0.56, 0.3, 0.008, 0.004),
              kitchenCabMat,
              topCx,
              1.72,
              -0.155
            );
            addPart(
              new THREE.BoxGeometry(Math.max(0.32, cabLen - 0.06), 0.012, 0.03),
              ledStripMat,
              topCx,
              1.435,
              -0.03
            );
          }

          // Procedural chopping board & kettle fallback only on solid clear worktop beside sink
          if (topHasSink && topLen >= 1.35) {
            const boardX = sinkX < topCx ? Math.min(tb - 0.28, sinkX + 0.72) : Math.max(ta + 0.28, sinkX - 0.72);
            const procBoard = addPart(
              createBevelBoxGeo(0.26, 0.022, 0.34, 0.014, 0.004),
              stairOakMat,
              boardX,
              0.911,
              0.04
            );
            procBoard.userData.procPropKind = 'chopping_board';
            const kettleGeo = memoGeo('kitchen_kettle', () =>
              new THREE.LatheGeometry(
                [
                  new THREE.Vector2(0.01, 0),
                  new THREE.Vector2(0.075, 0.008),
                  new THREE.Vector2(0.08, 0.05),
                  new THREE.Vector2(0.055, 0.15),
                  new THREE.Vector2(0.048, 0.175),
                  new THREE.Vector2(0.0, 0.18),
                ],
                18
              )
            );
            const procKettle = addPart(kettleGeo, brushedSteelMat, boardX, 0.902, -0.18);
            procKettle.userData.procPropKind = 'kettle';
          }
        }

        if ((variant === 'full' || variant === 'hob_only') && !hasFullOpenSlot) {
          addPart(createBevelBoxGeo(0.58, 0.012, 0.46, 0.01, 0.004), hobGlassMat, hobX, 0.905, 0);
          const ovenDoor = addPart(
            createBevelBoxGeo(0.56, 0.48, 0.02, 0.008, 0.004),
            windowFrameMat,
            hobX,
            0.46,
            0.312
          );
          ovenDoor.userData.procPropKind = 'range_cooker';
          const ovenHandle = addPart(
            new THREE.BoxGeometry(0.42, 0.018, 0.024),
            brushedSteelMat,
            hobX,
            0.66,
            0.328
          );
          ovenHandle.userData.procPropKind = 'range_cooker';
          for (const dx of [-0.14, 0.14]) {
            const dial = addPart(
              new THREE.CylinderGeometry(0.018, 0.018, 0.02, 14),
              brushedSteelMat,
              hobX + dx,
              0.74,
              0.325
            );
            dial.rotation.x = Math.PI / 2;
            dial.userData.procPropKind = 'range_cooker';
          }
        }
        break;
      }

      case 'double_bed': {
        addShadow(1.66, 2.16);
        // Splayed walnut corner legs (bottom splayed outward) + chamfered bed frame
        for (const lx of [-0.68, 0.68]) {
          for (const lz of [-0.9, 0.9]) {
            const leg = addPart(new THREE.CylinderGeometry(0.022, 0.014, 0.1, 10), walnutMat, lx, 0.05, lz);
            leg.rotation.z = lx < 0 ? -0.08 : 0.08;
            leg.rotation.x = lz < 0 ? 0.08 : -0.08;
          }
        }
        addPart(createBevelBoxGeo(1.5, 0.17, 2.0, 0.03, 0.01), walnutMat, 0, 0.16, 0, f.collidable);

        // Curved-top channel-tufted winged headboard
        addPart(createBevelBoxGeo(1.56, 1.02, 0.05, 0.04, 0.014), walnutMat, 0, 0.56, -0.99, f.collidable);
        for (let c = 0; c < 5; c++) {
          const cx = -0.57 + c * 0.285;
          const archOffset = (1 - Math.abs(c - 2) * 0.25) * 0.03;
          addPart(
            createCrownCushionGeo(0.27, 0.92 + archOffset, 0.055, 0.015),
            accentFabricMat,
            cx,
            0.57 + archOffset * 0.5,
            -0.955
          );
        }

        // Crowned plush mattress
        addPart(createCrownCushionGeo(1.42, 0.22, 1.92, 0.022), pillowFabricMat, 0, 0.35, 0.02);

        // Sculpted curved draped duvet + folded cuff sheet + draped foot throw
        const duvetGeo = memoGeo('bed_duvet', () => {
          const duvetSide = new THREE.Shape();
          duvetSide.moveTo(-0.42, 0.14);
          duvetSide.quadraticCurveTo(-0.42, 0.26, -0.25, 0.27);
          duvetSide.lineTo(0.84, 0.27);
          duvetSide.quadraticCurveTo(0.99, 0.27, 0.99, 0.12);
          duvetSide.lineTo(0.99, 0.02);
          duvetSide.lineTo(0.91, 0.02);
          duvetSide.lineTo(0.91, 0.19);
          duvetSide.lineTo(-0.36, 0.19);
          duvetSide.closePath();
          const geo = new THREE.ExtrudeGeometry(duvetSide, {
            depth: 1.44,
            bevelEnabled: true,
            bevelThickness: 0.016,
            bevelSize: 0.014,
            bevelSegments: 2,
            curveSegments: 10,
          });
          geo.rotateY(-Math.PI / 2);
          geo.translate(0.72, 0, 0);
          return geo;
        });
        addPart(duvetGeo, bedLinenMat, 0, 0.23, 0.02);

        // Folded top sheet cuff + draped waffle throw
        addPart(createCrownCushionGeo(1.46, 0.06, 0.24, 0.014), pillowFabricMat, 0, 0.49, -0.27);
        addPart(createCrownCushionGeo(1.48, 0.055, 0.44, 0.015), accentFabricMat, 0, 0.505, 0.68);

        // Layered euro cushions + front sleeping pillows
        for (const px of [-0.36, 0.36]) {
          const euro = addPart(
            createCrownCushionGeo(0.56, 0.34, 0.11, 0.024),
            pillowFabricMat,
            px,
            0.57,
            -0.81
          );
          euro.rotation.x = -0.22;
          const frontP = addPart(
            createCrownCushionGeo(0.52, 0.12, 0.34, 0.025),
            pillowFabricMat,
            px,
            0.515,
            -0.64
          );
          frontP.rotation.x = 0.14;
        }
        break;
      }

      case 'nightstand': {
        addShadow(0.52, 0.46);
        addPart(createBevelBoxGeo(0.44, 0.36, 0.38, 0.02, 0.01), walnutMat, 0, 0.28, 0, f.collidable);
        addPart(createBevelBoxGeo(0.46, 0.03, 0.4, 0.015, 0.006), stairOakMat, 0, 0.475, 0);
        addPart(createBevelBoxGeo(0.38, 0.13, 0.02, 0.008, 0.004), quartzCounterMat, 0, 0.36, 0.195);
        addPart(new THREE.BoxGeometry(0.1, 0.016, 0.022), brassAccentMat, 0, 0.36, 0.21);
        for (const lx of [-0.17, 0.17]) {
          for (const lz of [-0.14, 0.14]) {
            const leg = addPart(new THREE.CylinderGeometry(0.015, 0.011, 0.1, 8), walnutMat, lx, 0.05, lz);
            leg.rotation.z = lx < 0 ? -0.08 : 0.08;
          }
        }
        // Sculpted Lathe amphora lamp + brass neck + tapered open-ended pleated shade + glowing bulb inside
        const lampBaseGeo = memoGeo('ns_lamp_base', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.01, 0),
              new THREE.Vector2(0.064, 0.01),
              new THREE.Vector2(0.074, 0.07),
              new THREE.Vector2(0.032, 0.14),
              new THREE.Vector2(0.018, 0.175),
            ],
            18
          )
        );
        addPart(lampBaseGeo, ceramicWhiteMat, 0, 0.49, -0.02);
        addPart(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), brassAccentMat, 0, 0.68, -0.02);
        addPart(new THREE.SphereGeometry(0.026, 12, 10), warmGlowMat, 0, 0.725, -0.02);
        addPart(
          new THREE.CylinderGeometry(0.074, 0.125, 0.155, 22, 1, true),
          lampShadeMat,
          0,
          0.735,
          -0.02
        );
        break;
      }

      case 'wardrobe': {
        addShadow(1.46, 0.66);
        // Tailored 2.02m Shaker wardrobe: plinth, oak outer frame, stepped cornice, twin recessed panelled doors
        addPart(new THREE.BoxGeometry(1.34, 0.08, 0.54), windowFrameMat, 0, 0.04, -0.01);
        addPart(createBevelBoxGeo(1.38, 1.9, 0.56, 0.012, 0.006), stairOakMat, 0, 1.03, -0.01, f.collidable);
        addPart(createBevelBoxGeo(1.4, 0.045, 0.59, 0.01, 0.005), walnutMat, 0, 2.0, -0.005);

        for (const doorSign of [-1, 1]) {
          const dx = doorSign * 0.342;
          // Recessed linen-taupe inner panel + Shaker perimeter frame rails + brushed brass handle
          addPart(createBevelBoxGeo(0.65, 1.84, 0.016, 0.004, 0.003), wardrobePanelMat, dx, 1.03, 0.278);
          addPart(new THREE.BoxGeometry(0.06, 1.86, 0.022), stairOakMat, dx - 0.3, 1.03, 0.285);
          addPart(new THREE.BoxGeometry(0.06, 1.86, 0.022), stairOakMat, dx + 0.3, 1.03, 0.285);
          addPart(new THREE.BoxGeometry(0.66, 0.07, 0.022), stairOakMat, dx, 1.925, 0.285);
          addPart(new THREE.BoxGeometry(0.66, 0.07, 0.022), stairOakMat, dx, 0.135, 0.285);
          addPart(
            new THREE.CylinderGeometry(0.008, 0.008, 0.36, 10),
            brassAccentMat,
            doorSign * 0.075,
            1.04,
            0.305
          );
        }
        break;
      }

      case 'bathtub': {
        const len = f.lengthM ?? 1.55;
        addShadow(len + 0.1, 0.82);
        // True hollow recessed stadium bathtub + floor + glossy water + freestanding/deck chrome mixer + oak caddy
        const { rim, floor } = createHollowStadiumGeo(len, 0.54, 0.74, 0.085, 0.065);
        addPart(rim, ceramicWhiteMat, 0, 0, 0, f.collidable);
        addPart(floor, ceramicWhiteMat, 0, 0, 0, f.collidable);

        // Gentle sloped internal headrest ledge on right end
        const slope = addPart(createStadiumGeo(0.24, 0.05, 0.5, 0.015), ceramicWhiteMat, len / 2 - 0.22, 0.25, 0);
        slope.rotation.z = 0.62;

        // Chrome drain + translucent glossy bath water at y = 0.34
        addPart(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 16), chromeMat, -len / 2 + 0.24, 0.068, 0);
        addPart(
          createStadiumGeo(Math.max(0.6, len - 0.19), 0.012, 0.54, 0.003),
          waterBathMat,
          0,
          0.34,
          0
        );

        // Curved chrome mixer spout + cylindrical hand-shower wand
        const tapX = -len / 2 + 0.055;
        const spoutCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tapX, 0.535, 0),
          new THREE.Vector3(tapX, 0.69, 0),
          new THREE.Vector3(tapX + 0.13, 0.7, 0),
        ]);
        addPart(new THREE.TubeGeometry(spoutCurve, 12, 0.014, 10, false), chromeMat, 0, 0, 0);
        addPart(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 10), chromeMat, tapX, 0.62, 0.11);

        // Oak bath caddy with rolled spa towels & amber soap bottle
        addPart(createBevelBoxGeo(0.22, 0.022, 0.71, 0.01, 0.004), stairOakMat, 0.14, 0.545, 0);
        const t1 = addPart(new THREE.CylinderGeometry(0.044, 0.044, 0.22, 14), towelMat, 0.14, 0.6, -0.13);
        t1.rotation.z = Math.PI / 2;
        const t2 = addPart(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 14), towelMat, 0.14, 0.596, -0.02);
        t2.rotation.z = Math.PI / 2;
        addPart(new THREE.CylinderGeometry(0.028, 0.028, 0.11, 14), amberGlassMat, 0.14, 0.61, 0.16);
        addPart(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 8), chromeMat, 0.14, 0.675, 0.16);

        // Combined Overhead Rain Shower & Frameless Glass Splash Screen (Bath + Shower Combo)
        addPart(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 10), chromeMat, tapX, 1.4, 0);
        const showerArmCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tapX, 2.14, 0),
          new THREE.Vector3(tapX, 2.18, 0),
          new THREE.Vector3(tapX + 0.14, 2.18, 0),
        ]);
        addPart(new THREE.TubeGeometry(showerArmCurve, 10, 0.011, 8, false), chromeMat, 0, 0, 0);
        addPart(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), chromeMat, tapX + 0.14, 2.16, 0);
        // Tempered glass shower screen panel mounted along outer bath rim
        addPart(new THREE.BoxGeometry(0.014, 1.35, 0.78), windowGlassMat, 0, 1.25, 0.38);
        break;
      }

      case 'vanity': {
        addShadow(0.76, 0.52);
        // Fluted walnut cabinet + quartz top + sculpted Lathe oval ceramic vessel basin + pill backlit mirror
        addPart(createBevelBoxGeo(0.68, 0.76, 0.44, 0.018, 0.008), walnutMat, 0, 0.38, 0);
        for (let i = -3; i <= 3; i++) {
          addPart(createBevelBoxGeo(0.03, 0.68, 0.014, 0.004, 0.003), doorTimberMat, i * 0.088, 0.38, 0.222);
        }
        addPart(new THREE.BoxGeometry(0.18, 0.014, 0.018), brassAccentMat, 0, 0.62, 0.232);
        addPart(createBevelBoxGeo(0.7, 0.036, 0.46, 0.016, 0.006), quartzCounterMat, 0, 0.778, 0);

        // Lathe ceramic vessel basin + chrome waste + arched mixer + soap bottle
        const basinGeo = memoGeo('vanity_basin', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.01, 0),
              new THREE.Vector2(0.11, 0.008),
              new THREE.Vector2(0.195, 0.055),
              new THREE.Vector2(0.205, 0.115),
              new THREE.Vector2(0.185, 0.118),
              new THREE.Vector2(0.17, 0.058),
              new THREE.Vector2(0.0, 0.022),
            ],
            24
          )
        );
        const basin = addPart(basinGeo, ceramicWhiteMat, 0, 0.796, 0.02);
        basin.scale.set(1.22, 1, 0.88);
        addPart(new THREE.CylinderGeometry(0.024, 0.024, 0.006, 12), chromeMat, 0, 0.822, 0.02);

        const vanityTapGeo = memoGeo('vanity_tap', () => {
          const tapCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.796, -0.165),
            new THREE.Vector3(0, 0.99, -0.165),
            new THREE.Vector3(0, 1.0, -0.06),
          ]);
          return new THREE.TubeGeometry(tapCurve, 12, 0.011, 10, false);
        });
        addPart(vanityTapGeo, chromeMat, 0, 0, 0);
        addPart(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 12), amberGlassMat, 0.26, 0.845, -0.08);

        // Pill-shaped backlit architectural mirror (rotate meshes, never shared cached geometry)
        const haloMesh = addPart(createStadiumGeo(0.61, 0.012, 0.87, 0.003), ledStripMat, 0, 1.48, -0.216);
        haloMesh.rotation.x = Math.PI / 2;

        const mirMesh = addPart(createStadiumGeo(0.58, 0.022, 0.84, 0.005), mirrorMat, 0, 1.48, -0.2);
        mirMesh.rotation.x = Math.PI / 2;
        break;
      }

      case 'wc': {
        addShadow(0.46, 0.68);
        addPart(createBevelBoxGeo(0.38, 0.78, 0.2, 0.035, 0.012), ceramicWhiteMat, 0, 0.39, -0.24);
        addPart(new THREE.CylinderGeometry(0.02, 0.02, 0.015, 12), chromeMat, 0, 0.785, -0.24);
        const wcBowlGeo = memoGeo('wc_bowl', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.01, 0),
              new THREE.Vector2(0.125, 0.01),
              new THREE.Vector2(0.135, 0.16),
              new THREE.Vector2(0.185, 0.34),
              new THREE.Vector2(0.185, 0.4),
            ],
            20
          )
        );
        addPart(wcBowlGeo, ceramicWhiteMat, 0, 0.0, 0.06);
        addPart(createStadiumGeo(0.35, 0.024, 0.42, 0.008), ceramicWhiteMat, 0, 0.41, 0.05);
        addPart(createStadiumGeo(0.33, 0.02, 0.4, 0.007), ceramicWhiteMat, 0, 0.432, 0.05);
        break;
      }

      case 'plant': {
        addShadow(0.44, 0.44);
        // Ribbed stoneware planter (LatheGeometry with subtle exterior rings)
        const potGeo = memoGeo('plant_pot', () =>
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.01, 0),
              new THREE.Vector2(0.128, 0.01),
              new THREE.Vector2(0.155, 0.1),
              new THREE.Vector2(0.15, 0.115),
              new THREE.Vector2(0.172, 0.21),
              new THREE.Vector2(0.166, 0.225),
              new THREE.Vector2(0.184, 0.32),
              new THREE.Vector2(0.175, 0.34),
              new THREE.Vector2(0.155, 0.32),
            ],
            22
          )
        );
        addPart(potGeo, ceramicSageMat, 0, 0, 0);
        addPart(new THREE.CylinderGeometry(0.158, 0.158, 0.022, 16), soilMat, 0, 0.305, 0);

        // 8 arcing botanical stems with sculpted curved leaves
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + (i % 2) * 0.2;
          const reach = 0.11 + (i % 3) * 0.035;
          const height = 0.56 + (i % 3) * 0.09;
          const stemGeo = memoGeo(`plant_stem:${i}`, () => {
            const stemCurve = new THREE.CatmullRomCurve3([
              new THREE.Vector3(0, 0.3, 0),
              new THREE.Vector3(Math.cos(ang) * reach * 0.45, height * 0.8, Math.sin(ang) * reach * 0.45),
              new THREE.Vector3(Math.cos(ang) * reach, height, Math.sin(ang) * reach),
            ]);
            return new THREE.TubeGeometry(stemCurve, 10, 0.007, 6, false);
          });
          addPart(stemGeo, foliageMat, 0, 0, 0);

          const leaf = new THREE.Mesh(sharedLeafGeo, foliageMat);
          leaf.position.set(Math.cos(ang) * reach, height, Math.sin(ang) * reach);
          leaf.rotation.set(0.15, Math.atan2(Math.cos(ang), Math.sin(ang)), 0);
          const sc = 0.85 + (i % 3) * 0.18;
          leaf.scale.set(sc, sc, sc);
          leaf.castShadow = true;
          leaf.receiveShadow = true;
          g.add(leaf);
        }
        break;
      }
    }

    return g;
  };

  const kitchenProcGroupsByUnit = new Map<'g13' | 'g12' | 'g11', THREE.Group[]>();
  const hideKitchenProcProp = (unitKey: string, kind: 'range_cooker' | 'kettle' | 'chopping_board') => {
    const groups = kitchenProcGroupsByUnit.get(unitKey as 'g13' | 'g12' | 'g11');
    if (!groups) return;
    for (const grp of groups) {
      grp.traverse((child) => {
        if (child.userData.procPropKind === kind) {
          child.visible = false;
        }
      });
    }
  };

  for (const originalFurniture of [...LOWER_GF_FURNITURE,...secondBedsideFurniture(secondBedsideRelease?'all':null)]) {
    // Test-only seating clearance. Preserve the same donor and move away from
    // G12 bedroom opening / G11 sofa; no other furniture is repositioned.
    const reviewPosition = g12DiningPassagePosition(originalFurniture.id,g12DiningPassageReview,g12KitchenDiningReview)??(sharedUnitInteractions
      ? originalFurniture.id==='g12_ctable' ? [2.511,-.7,-.490] as const
        : originalFurniture.id==='g11_ctable' ? [7.590,-.7,-1.902] as const : null
      : null);
    const furn=reviewPosition?{...originalFurniture,position:reviewPosition}:originalFurniture;
    if (useG13Shower(furn.id,g13ShowerReview)) {
      // A separate proposed shower furnishing. Default source bath/donor remains intact.
      const shower=makeG13Shower();
      for(const resource of shower.resources)track(resource);
      root.add(shower.group);
      collidableMeshes.push(...shower.colliders);
      continue;
    }
    const newBedside=isSecondBedsideId(furn.id);
    const furnGroup = buildFurnitureGroup(newBedside?{...furn,collidable:false}:furn);
    if(newBedside)furnGroup.visible=false;
    root.add(furnGroup);
    if ((g13GroundingReview || useG13CoffeeStyle(furn.id, g13CoffeeStyleReview)) && furn.id === 'g13_ctable') {
      const rug = root.getObjectByName('Furn_g13_rug');
      if (rug) groundG13VisibleBase(furnGroup, rug);
    }

    const unitKey = furn.roomId.split('_')[0] as 'g13' | 'g12' | 'g11';
    if (furn.kind === 'kitchen_counter') {
      const list = kitchenProcGroupsByUnit.get(unitKey) ?? [];
      list.push(furnGroup);
      kitchenProcGroupsByUnit.set(unitKey, list);
    }

    // Procedural bedroom woven area rugs placed cleanly under every double bed
    if (furn.kind === 'double_bed') {
      const bedRug = new THREE.Mesh(
        track(createBevelBoxGeo(2.05, 0.014, 1.55, 0.03, 0.005)),
        rugMat
      );
      const fwdX = Math.sin(furn.rotY);
      const fwdZ = Math.cos(furn.rotY);
      bedRug.name = `BedRug_${furn.id}`;
      bedRug.position.set(
        furn.position[0] + fwdX * 0.28,
        furn.position[1] + 0.007,
        furn.position[2] + fwdZ * 0.28
      );
      bedRug.rotation.y = furn.rotY;
      bedRug.receiveShadow = true;
      root.add(bedRug);
    }

    const coreRule = LOWER_GF_CORE_REPLACEMENTS[furn.kind];
    if (coreRule && !useG13ModernSofa(furn.id, g13ModernSofaReview) && !useG13CoffeeStyle(furn.id, g13CoffeeStyleReview) && !furnGroup.userData.provisionalG13BedStyle && !useG13Wardrobe(furn.id,g13WardrobeReview)) {
      // Keep one common decor/interaction callback for the donor and the scoped
      // G.13 cabinet so nested TV/soundbar registration follows the same path.
      const finishCorePlacement = (slotGroup: THREE.Group, fittedSize: THREE.Vector3) => {
        const secondBedside=isSecondBedsideId(furn.id)&&verifySecondBedsideDonor(slotGroup,furn.id,fittedSize);
        if(newBedside&&!secondBedside){for(let i=collidableMeshes.length-1;i>=0;i--){let node:THREE.Object3D|null=collidableMeshes[i];while(node&&node!==slotGroup)node=node.parent;if(node===slotGroup)collidableMeshes.splice(i,1);}slotGroup.removeFromParent();onAsyncAssetLoaded?.();return;}
        if(secondBedside)onSecondBedsideReady?.(furn.id);
        const originalCache=gothicOwner(furn.id,'g12')?originalG12PillowCache:gothicOwner(furn.id,'g11')?originalG11PillowCache:undefined;
        if(originalCache&&(gothicOwner(furn.id,'g12')||gothicOwner(furn.id,'g11'))){const owner=furn.id;originalCache.subscribe(owner,parts=>{
          const apply=(maps:import('./lgfOriginalDuvetPillows').OriginalPillowMaps)=>{if(isDisposed?.())return;const installed=installOriginalDuvetPillows(slotGroup,owner,parts,maps);if(!installed)return;installed.resources.forEach(track);if(clipPlane)attachClipPlaneToRoot(installed.group,clipPlane);onOriginalDuvetPillowsReady?.(owner);onTextureLoad?.();
            if(g11CottonQuiltReview&&owner==='g11_bed'){
              const aniso=isMobile?1:maxAnisotropy;let normal:THREE.Texture|null=null,rough:THREE.Texture|null=null,failed=false;
              const admit=()=>{if(failed||isDisposed?.()||!normal||!rough)return;const cotton=installG11CottonQuilt(slotGroup,installed,normal,rough);if(!cotton)return;track(cotton);onG11CottonQuiltReady?.();onTextureLoad?.();};
              const fail=()=>{failed=true;};
              const onRough=(t:THREE.Texture)=>{if(failed||isDisposed?.())return;const clone=cloneG11CottonRoughness(t,aniso);if(!clone){fail();return;}rough=track(clone);admit();};
              // Reuse decoded authorized G13 quilt roughness when that independent
              // review is on; otherwise load the same existing CC0 source once.
              if('quiltRoughness' in maps&&maps.quiltRoughness instanceof THREE.Texture)onRough(maps.quiltRoughness);
              else track(texLoader.load(G11_QUILT_ROUGH,onRough,undefined,fail));
              track(texLoader.load(G11_QUILT_NORMAL,t=>{if(failed||isDisposed?.())return;normal=configureG11CottonNormal(t,aniso);if(!normal){fail();return;}admit();},undefined,fail));
            } else if(g12CottonQuiltReview&&(owner==='g12_bed1'||owner==='g12_bed2')){
              const id=owner,aniso=isMobile?1:maxAnisotropy;let normal:THREE.Texture|null=null,rough:THREE.Texture|null=null,failed=false;
              const admit=()=>{if(failed||isDisposed?.()||!normal||!rough)return;const cotton=installG12CottonQuilt(slotGroup,installed,normal,rough,id);if(!cotton)return;track(cotton);onG12CottonQuiltReady?.(id);onTextureLoad?.();};
              const fail=()=>{failed=true;};
              const onRough=(t:THREE.Texture)=>{if(failed||isDisposed?.())return;const clone=cloneG12CottonRoughness(t,aniso,id);if(!clone){fail();return;}rough=track(clone);admit();};
              if('quiltRoughness' in maps&&maps.quiltRoughness instanceof THREE.Texture)onRough(maps.quiltRoughness);
              else track(texLoader.load(G11_QUILT_ROUGH,onRough,undefined,fail));
              track(texLoader.load(g12QuiltNormalUrl(id),t=>{if(failed||isDisposed?.())return;normal=configureG12CottonNormal(t,aniso,id);if(!normal){fail();return;}admit();},undefined,fail));
            }
          };
          // Reuse exact same decoded atlas maps from accepted G13 bedding when
          // active. With independent G13 rollback only the 3 pillow maps load.
          if(g13PaddedBeddingRelease)paddedMapCache.subscribe(apply);else originalPillowMapCache.subscribe(apply);
        });}

          if (g13BlueSofa && furn.id === 'g13_sofa') blueG13DonorSofa(slotGroup, mat=>track(mat));
          const sofaNormalUpgrade = g11SofaNormalReview && furn.id === 'g11_sofa' ? upgradeG11SofaNormal :
            g12SofaNormalReview && furn.id === 'g12_sofa' ? upgradeG12SofaNormal : null;
          if (sofaNormalUpgrade) {
            void sofaNormalUpgrade(slotGroup, {
              load: url => texLoader.loadAsync(url),
              isDisposed: () => !!isDisposed?.(),
              track: resource => { track(resource); },
              ownsStockMaterialHooks:ownedRuntimePointStockHooks,
            }).then(installed => { if (installed && !isDisposed?.()) onTextureLoad?.(); });
          }
          if(sharedUnitInteractions&&furn.kind==='wardrobe') {
            const leaves=authoredWardrobeLeaves(slotGroup,furn.id);
            if(leaves){wardrobeLeaves.push(...leaves);interactiveMeshes.push(...leaves.map(x=>x.pivot));onUnitWardrobeReady?.(furn.id);}
          }
          if (g13GroundingReview && furn.id === 'g13_ctable') {
            const rug = root.getObjectByName('Furn_g13_rug');
            if (rug) groundG13VisibleBase(slotGroup, rug);
          } else if (g13GroundingReview && furn.id === 'g13_plant') {
            const floor = root.getObjectByName('FloorSlab_LevelMinus0700');
            if (floor) groundG13VisibleBase(slotGroup, floor, 'potted_plant_01_pot');
          }
          if (coreRule.decorProps && secondBedsideDecorPropsAllowed(furn.id)) {
            coreRule.decorProps.forEach((dp, dpIdx) => {
              const mountedY = dp.groundOnParentTop
                ? Number((fittedSize.y + (dp.topSurfaceOffsetY ?? 0)).toFixed(4))
                : dp.localOffset[1];
              mountFurnishingSlot({
                slotId: `${furn.id}_prop_${dpIdx}`,
                assetKey: dp.assetKey,
                parent: slotGroup,
                position: [dp.localOffset[0], mountedY, dp.localOffset[2]],
                rotY: dp.localRotY ?? 0,
                targetDimsOverride: dp.targetDimsOverride,
                clipPlane,
                maxAnisotropy: isMobile ? 2 : 4,
                isSoftwareGl,
                roomLabel: furn.roomId,
                loadPriority: g13FurnishingPriority(g13InitialPriorityActive, `${furn.id}_prop_${dpIdx}`, furn.roomId),
                isDisposed,
                onLoaded: (propSlot, propSpec, propSize) => {
                  if (dp.assetKey === 'tv_display') {
                    const screenMat = propSlot.userData.tvScreenMat as
                      | THREE.MeshPhysicalMaterial
                      | undefined;
                    const ledMat = propSlot.userData.tvLedMat as
                      | THREE.MeshStandardMaterial
                      | undefined;
                    if (screenMat) {
                      const bounceLight = track(new THREE.PointLight(0xffcc88, 0, 3.2, 2));
                      bounceLight.castShadow = false;
                      bounceLight.position.set(0, 0.36, 0.28);
                      propSlot.add(bounceLight);
                      const tvHandle: InteractiveTvHandle = {
                        id: `${furn.id}_prop_${dpIdx}`,
                        unitId: unitKey,
                        label: `${unitKey.toUpperCase()} Lounge TV`,
                        screenMat,
                        ledMat: ledMat ?? null,
                        bounceLight,
                        channel: 'off',
                      };
                      applyTvChannelState(tvHandle, 'off');
                      tvHandles.push(tvHandle);
                      onUnitTvReady?.(unitKey);
                    }
                    interactiveMeshes.push(propSlot);
                  } else if (dp.assetKey === 'bedside_lamp') {
                    const lampHandle = registerLampInteractiveGroup({
                      id: `${furn.id}_prop_${dpIdx}`,
                      unitId: unitKey,
                      label: `${unitKey.toUpperCase()} ${propSpec.itemName}`,
                      group: propSlot,
                      bulbLocalPos: [0, Math.max(0.14, propSize.y * 0.72), 0],
                      initialOn: false,
                      lightIntensityOn: 3.4,
                    });
                    track(lampHandle.bulbMesh.geometry);
                    track(lampHandle.bulbMat);
                    lampHandle.shadeMaterials.forEach((s) => track(s.mat));
                    lampHandles.push(lampHandle);
                    interactiveMeshes.push(propSlot);
                  }
                  onAsyncAssetLoaded?.();
                },
              });
            });
          }
          onAsyncAssetLoaded?.();
      };
      const mountDonor = () => mountFurnishingSlot({
        slotId: furn.id,
        assetKey: coreRule.assetKey,
        parent: root,
        position: furn.position,
        rotY: furn.rotY,
        scale: furn.scale,
        collidable: furn.collidable,
        collidableTargets: collidableMeshes,
        clipPlane,
        maxAnisotropy: isMobile ? 2 : 4,
        isSoftwareGl,
        roomLabel: furn.roomId,
        loadPriority: g13FurnishingPriority(g13InitialPriorityActive, furn.id, furn.roomId),
        proceduralFallback: furnGroup,
        hideFallbackOnLoad: coreRule.hideProceduralGroup !== false,
        isDisposed,
        onLoaded: (slotGroup, _spec, fittedSize) => finishCorePlacement(slotGroup, fittedSize),
      });
      if (useG13MediaStyle(furn.id, g13MediaStyleReview)) {
        // The original procedural fallback stays visible during map loading.
        // On failure, take the exact pre-existing donor path exactly once.
        const choice = createG13MediaChoice({
          isDisposed: () => !!isDisposed?.(),
          prepare: makeG13MediaStyle,
          donor: mountDonor,
          attach: prototype => {
            const oldVisible = furnGroup.visible;
            const collisionStart = collidableMeshes.length;
            try {
              prototype.group.position.set(...furn.position);
              prototype.group.rotation.y = furn.rotY;
              if (furn.scale) prototype.group.scale.set(...furn.scale);
              if (clipPlane) attachClipPlaneToRoot(prototype.group, clipPlane);
              root.add(prototype.group);
              if (furn.collidable) collidableMeshes.push(...prototype.colliders);
              if (coreRule.hideProceduralGroup !== false) furnGroup.visible = false;
              prototype.resources.forEach(resource => track(resource));
              return true;
            } catch {
              root.remove(prototype.group);
              collidableMeshes.splice(collisionStart);
              furnGroup.visible = oldVisible;
              prototype.resources.forEach(resource => disposables.delete(resource));
              return false; // rollback before decor callback, then use donor
            }
          },
          finish: prototype => finishCorePlacement(prototype.group, prototype.size),
        });
        subscribeG13Oak(choice);
      } else {
        mountDonor();
      }
    }
  }

  // Exact existing living-room rug cohorts; preserve their original diffuse
  // and border, original owner scale and all collision/contact geometry.
  if(completeRugBindings(woolRugScope,woolRugBindings)){
    const maps:Partial<Record<RugRole,THREE.Texture>>={};let failed=false,committed=false;
    for(const role of Object.keys(RUG_MAPS) as RugRole[]){
      track(texLoader.load(RUG_MAPS[role],texture=>{
        if(failed||committed||isDisposed?.()||maps[role])return;
        maps[role]=texture;
        if(!maps.normal||!maps.roughness)return;
        if(!completeRugBindings(woolRugScope,woolRugBindings)){failed=true;return;}
        const candidates=woolRugBindings.map(binding=>makeRugReviewMaterial(binding,{normal:maps.normal!,roughness:maps.roughness!},isMobile?1:maxAnisotropy));
        if(candidates.some(c=>!c)){
          for(const c of candidates)if(c){c.material.dispose();c.normal.dispose();c.roughness.dispose();}
          failed=true;return;
        }
        for(const c of candidates){if(!c)continue;track(c.material);track(c.normal);track(c.roughness);c.binding.mesh.material=c.material;}
        committed=true;onTextureLoad?.();
      },undefined,()=>{if(!committed)failed=true;}));
    }
  }

  // ─── 6. CEILING PLATE + RECESSED DOWNLIGHTS + SCULPTED DINING PENDANTS (HIDE IN DOLLHOUSE VIEW) ───
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'Ceiling_LowerGF';
  const ceilShape = new THREE.Shape();
  footprintPts.forEach(([x, z], idx) => {
    if (idx === 0) ceilShape.moveTo(x, -z);
    else ceilShape.lineTo(x, -z);
  });
  ceilShape.closePath();
  const ceilGeo = track(
    new THREE.ExtrudeGeometry(ceilShape, { depth: 0.12, bevelEnabled: false })
  );
  ceilGeo.rotateX(-Math.PI / 2);
  const ceilSlab = new THREE.Mesh(ceilGeo, ceilingMat);
  ceilSlab.position.y = 2.45;
  ceilingGroup.add(ceilSlab);

  for (const [lx, , lz] of LOWER_GF_POINT_LIGHTS) {
    const bezel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.085, 0.085, 0.015, 16)),
      windowFrameMat
    );
    bezel.position.set(lx, 2.445, lz);
    ceilingGroup.add(bezel);

    const diffuser = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.062, 0.018, 16)),
      ceilingGlowMat
    );
    diffuser.position.set(lx, 2.442, lz);
    ceilingGroup.add(diffuser);
  }

  // Three suspended ribbed opal-glass & brass dome dining pendants (centered over dining tables)
  const pendantShadePts = [
    new THREE.Vector2(0.02, 0.16),
    new THREE.Vector2(0.08, 0.145),
    new THREE.Vector2(0.18, 0.095),
    new THREE.Vector2(0.22, 0.025),
    new THREE.Vector2(0.205, 0.02),
    new THREE.Vector2(0.165, 0.085),
    new THREE.Vector2(0.02, 0.14),
  ];
  const pendantShadeGeo = track(new THREE.LatheGeometry(pendantShadePts, 24));
  const diningPendantDefs: ReadonlyArray<{ id: string; x: number; z: number }> = [
    { id: 'g13_dining_pendant', x: -6.35, z: -0.45 }, // G.13 Dining
    { id: 'g12_dining_pendant', x: g12DiningPendantX(g12DiningPassageReview,g12KitchenDiningReview), z: g12DiningPendantZ(g12DiningPassageReview,g12KitchenDiningReview) },   // G.12 Dining
    { id: 'g11_dining_pendant', x: 5.85, z: -0.35 },  // G.11 Dining
  ];
  const procPendantById = new Map<string, THREE.Group>();
  for (const { id: pid, x: px, z: pz } of diningPendantDefs) {
    const pGroup = new THREE.Group();
    pGroup.name = `ProcPendant_${pid}`;

    const canopy = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.06, 0.025, 16)),
      brassAccentMat
    );
    canopy.position.set(px, 2.435, pz);
    pGroup.add(canopy);

    const cord = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.006, 0.006, 0.84, 8)),
      windowFrameMat
    );
    cord.position.set(px, 2.02, pz);
    pGroup.add(cord);

    const shade = new THREE.Mesh(pendantShadeGeo, brassAccentMat);
    shade.position.set(px, 1.47, pz);
    shade.castShadow = true;
    pGroup.add(shade);

    const bulb = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.055, 14, 12)),
      ceilingGlowMat
    );
    bulb.position.set(px, 1.54, pz);
    pGroup.add(bulb);

    ceilingGroup.add(pGroup);
    procPendantById.set(pid, pGroup);
  }
  root.add(ceilingGroup);

  // Mount Part A & Part B extra Lower GF fixtures, appliances, pendants, art, and study sets
  for (const extra of LOWER_GF_EXTRA_PLACEMENTS) {
    if(extra.id==='g12_floor_lamp') {
      const {group,handle}=makeG12WallSconce(track);
      root.add(group);
      if(clipPlane)attachClipPlaneToRoot(group,clipPlane);
      lampHandles.push(handle);interactiveMeshes.push(group);
      continue; // Wall-mounted replacement retains the same control ID; no floor obstacle.
    }
    const isPendant = extra.assetKey === 'dining_pendant';
    const parentTarget = isPendant ? ceilingGroup : root;
    const fallbackGroup = isPendant
      ? procPendantById.get(extra.id)
      : procWallArtByPlacementId.get(extra.id);

    mountFurnishingSlot({
      slotId: extra.id,
      assetKey: extra.assetKey,
      parent: parentTarget,
      position: extra.id==='g12_dining_pendant'&&g12DiningPassageReview?[g12DiningPendantX(true,g12KitchenDiningReview),extra.position[1],g12DiningPendantZ(true,g12KitchenDiningReview)]:(g12KitchenDiningPlantPosition(extra.id,g12DiningPassageReview,g12KitchenDiningReview,g12PlantNookReview)??extra.position),
      rotY: extra.rotY,
      scale: extra.scale,
      targetDimsOverride: extra.targetDimsOverride,
      collidable: extra.collidable,
      collidableTargets: collidableMeshes,
      clipPlane,
      maxAnisotropy: isMobile ? 2 : 4,
      isSoftwareGl,
      roomLabel: extra.roomLabel,
      loadPriority: g13FurnishingPriority(g13InitialPriorityActive, extra.id, extra.roomLabel),
      proceduralFallback: fallbackGroup,
      hideFallbackOnLoad: Boolean(fallbackGroup),
      isDisposed,
      showWirePlaceholderIfNoFallback:
        MASTER_ASSET_CATALOG[extra.assetKey].renderMode === 'placeholder',
      onLoaded: (slotGroup, spec, size) => {
        const fridgeUnit = /^(g13|g12|g11)_fridge_freezer$/.exec(extra.id)?.[1] as LowerGfInteractionUnit|undefined;
        if (fridgeUnit && ((fridgeUnit==='g13'&&g13FridgeReview) || (fridgeUnit!=='g13'&&sharedUnitInteractions))) {
          const handle=createG13FridgeHandle(slotGroup,track,clipPlane);
          if(handle){
            fridgeHandles[fridgeUnit]=handle;
            if(sharedUnitInteractions){
              slotGroup.userData.sharedFridgeUnit=fridgeUnit;
              handle.doors.fridge.userData.sharedFridgeUnit=fridgeUnit;
              handle.doors.fridge.userData.sharedFridgeCompartment='fridge';
              handle.doors.freezer.userData.sharedFridgeUnit=fridgeUnit;
              handle.doors.freezer.userData.sharedFridgeCompartment='freezer';
              interactiveMeshes.push(slotGroup);
            }
            if(fridgeUnit==='g13')fridgeHandle.current=handle;
            // Preserve the fitted donor envelope for walk broadphase even while
            // its exact original visual meshes are hidden during opening.
            for(const original of handle.original)original.userData.g13FridgeCollisionProxy=true;
            collidableMeshes.push(...handle.movingMeshes);
            if(fridgeUnit==='g13')onG13FridgeReady?.();
            onUnitFridgeReady?.(fridgeUnit);
          }
        }
        if (g13GroundingReview && ((extra.id === 'g13_washing_machine' && slotGroup.getObjectByName('Washing_Machine_4')) ||
            (extra.id === 'g13_dishwasher' && slotGroup.getObjectByName('dishwasher-integrated_0')))) {
          // Existing G13 worktop underside: 0.864m - 0.004m bevel = 0.860m.
          // X/Z untouched: the cabinet slots are already centred and clear.
          fitG13UndercounterHeight(slotGroup, size.y, spec.targetDimsM[1], 0.860);
        }
        if (extra.assetKey === 'kitchen_range_cooker') {
          hideKitchenProcProp(extra.space, 'range_cooker');
        } else if (extra.assetKey === 'kitchen_kettle') {
          hideKitchenProcProp(extra.space, 'kettle');
        } else if (extra.assetKey === 'kitchen_cutting_board') {
          hideKitchenProcProp(extra.space, 'chopping_board');
        } else if (extra.assetKey === 'floor_lamp' || extra.assetKey === 'dining_pendant') {
          const uId = (
            extra.space === 'g13' || extra.space === 'g12' || extra.space === 'g11'
              ? extra.space
              : 'g12'
          ) as 'g13' | 'g12' | 'g11';
          const bulbY =
            extra.assetKey === 'dining_pendant'
              ? -Math.min(0.32, size.y * 0.48)
              : Math.max(0.8, size.y * 0.84);
          const lampHandle = registerLampInteractiveGroup({
            id: extra.id,
            unitId: uId,
            label: `${uId.toUpperCase()} ${spec.itemName}`,
            group: slotGroup,
            bulbLocalPos: [0, bulbY, 0],
            initialOn: isPendant ? (getMainLightsOn?.() ?? true) : false,
            lightIntensityOn: extra.assetKey === 'dining_pendant' ? 4.6 : 4.0,
          });
          track(lampHandle.bulbMesh.geometry);
          track(lampHandle.bulbMat);
          lampHandle.shadeMaterials.forEach((s) => track(s.mat));
          lampHandles.push(lampHandle);
          interactiveMeshes.push(slotGroup);
        }
        onAsyncAssetLoaded?.();
      },
    });
  }

  // ─── 7. ROCHDALE CANAL EXTERIOR, COBBLESTONE TOWPATH, WROUGHT-IRON BALUSTRADE & URBAN CONTEXT ───
  const canalTowpathAngle = -Math.atan2(northFacadeZ(10) - northFacadeZ(-12), 22.0);
  const canalBackdropTex =
    resolveWindowBackdropSide('ext_north_canal') === 'canal'
      ? getCanalBackdropTexture()
      : streetTex;
  const canalBackdropMat = track(
    new THREE.MeshBasicMaterial({
      map: canalBackdropTex,
      toneMapped: false,
      side: THREE.DoubleSide,
    })
  );
  backdropMaterials.push(canalBackdropMat);

  const canalBackdrop = new THREE.Mesh(
    track(new THREE.PlaneGeometry(76, 13)),
    canalBackdropMat
  );
  canalBackdrop.name = 'Canal_Backdrop_Fixed';
  canalBackdrop.position.set(0, 3.2, -26.5);
  canalBackdrop.rotation.y = canalTowpathAngle;
  root.add(canalBackdrop);

  const streetSideTex =
    resolveWindowBackdropSide('ext_west_wall') === 'street'
      ? streetTex
      : getCanalBackdropTexture();
  const streetBackdropMat = track(
    new THREE.MeshBasicMaterial({
      map: streetSideTex,
      toneMapped: false,
      side: THREE.DoubleSide,
    })
  );
  backdropMaterials.push(streetBackdropMat);

  // West street facade (Whitworth St West / Albion St) - positioned strictly outside ext_west_wall
  const streetBackdropWest = new THREE.Mesh(
    track(new THREE.PlaneGeometry(22.5, 12.0)),
    streetBackdropMat
  );
  streetBackdropWest.name = 'Street_Backdrop_Fixed';
  streetBackdropWest.position.set(-19.5, 3.0, 5.25);
  streetBackdropWest.rotation.y = Math.PI / 2;
  root.add(streetBackdropWest);

  // Rochdale Canal water along north windows
  const canalWaterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x162934,
      normalMap: canalNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.09,
      metalness: 0.16,
      envMapIntensity: 1.25,
    })
  );
  const canalWater = new THREE.Mesh(track(new THREE.PlaneGeometry(62, 24)), canalWaterMat);
  canalWater.name = 'CanalWater';
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(0, -0.94, -14.2);
  canalWater.receiveShadow = true;
  root.add(canalWater);

  // Yorkstone granite cobble towpath + brick canal retaining wall + InstancedMesh wrought-iron balustrade
  const towpathDx = 22.0;
  const towpathAngle = -Math.atan2(northFacadeZ(10) - northFacadeZ(-12), towpathDx);
  const towpathGroup = new THREE.Group();
  towpathGroup.position.set(-1, -0.82, northFacadeZ(-1) - 0.95);
  towpathGroup.rotation.y = towpathAngle;

  const towpathDeck = new THREE.Mesh(track(new THREE.BoxGeometry(27, 0.14, 1.9)), cobbleMat);
  towpathDeck.receiveShadow = true;
  towpathGroup.add(towpathDeck);

  const retainingBrickWall = new THREE.Mesh(track(new THREE.BoxGeometry(27, 0.46, 0.24)), brickMat);
  retainingBrickWall.position.set(0, -0.22, -0.96);
  retainingBrickWall.receiveShadow = true;
  towpathGroup.add(retainingBrickWall);

  const copingStone = new THREE.Mesh(
    track(createBevelBoxGeo(27, 0.1, 0.28, 0.015, 0.008)),
    stoneSillMat
  );
  copingStone.position.set(0, 0.06, -0.96);
  copingStone.castShadow = true;
  copingStone.receiveShadow = true;
  towpathGroup.add(copingStone);

  // InstancedMesh wrought-iron canal railing (posts + top/mid rails along coping)
  const railPostCount = 25;
  const railPostGeo = track(new THREE.CylinderGeometry(0.016, 0.018, 0.94, 8));
  const railPostInst = new THREE.InstancedMesh(railPostGeo, windowFrameMat, railPostCount);
  railPostInst.castShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < railPostCount; i++) {
    const px = -12 + i * 1.0;
    dummy.position.set(px, 0.56, -0.96);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    railPostInst.setMatrixAt(i, dummy.matrix);
  }
  railPostInst.instanceMatrix.needsUpdate = true;
  railPostInst.computeBoundingSphere();
  towpathGroup.add(railPostInst);

  for (const railY of [0.58, 1.02]) {
    const bar = new THREE.Mesh(
      track(new THREE.BoxGeometry(24.2, 0.024, 0.032)),
      windowFrameMat
    );
    bar.position.set(0, railY, -0.96);
    bar.castShadow = true;
    towpathGroup.add(bar);
  }

  const bollardFallbackById = new Map<string, THREE.Group>();
  [-8.5, -2.8, 2.8, 8.5].forEach((bx, idx) => {
    const bollardGroup = new THREE.Group();
    const post = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.06, 0.68, 12)),
      windowFrameMat
    );
    post.position.set(bx, 0.41, -0.72);
    post.castShadow = true;
    bollardGroup.add(post);

    const lens = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.052, 0.052, 0.08, 12)),
      streetLampMat
    );
    lens.position.set(bx, 0.68, -0.72);
    bollardGroup.add(lens);
    towpathGroup.add(bollardGroup);
    bollardFallbackById.set(`ext_bollard_${idx + 1}`, bollardGroup);

    const pool = new THREE.Mesh(track(new THREE.PlaneGeometry(1.45, 1.45)), bollardPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(bx, 0.075, -0.72);
    towpathGroup.add(pool);
  });

  // Tall heritage Manchester cast-iron street lamp posts + warm night illumination pools
  const buildStreetLampPost = (
    px: number,
    py: number,
    pz: number,
    armRotY: number,
    parent: THREE.Object3D,
    withPointLight: boolean
  ): THREE.Group => {
    const lamp = new THREE.Group();
    lamp.position.set(px, py, pz);
    lamp.rotation.y = armRotY;

    const structureGroup = new THREE.Group();
    const plinth = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.14, 0.46, 12)),
      windowFrameMat
    );
    plinth.position.y = 0.23;
    plinth.castShadow = true;
    structureGroup.add(plinth);

    const shaft = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.042, 0.072, 2.75, 12)),
      windowFrameMat
    );
    shaft.position.y = 1.82;
    shaft.castShadow = true;
    structureGroup.add(shaft);

    const collar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.075, 0.055, 0.09, 12)),
      windowFrameMat
    );
    collar.position.y = 3.16;
    structureGroup.add(collar);

    const arm = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.055, 0.055, 0.56)),
      windowFrameMat
    );
    arm.position.set(0, 3.22, 0.24);
    arm.castShadow = true;
    structureGroup.add(arm);

    const hood = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.22, 0.14, 6)),
      windowFrameMat
    );
    hood.position.set(0, 3.24, 0.48);
    structureGroup.add(hood);

    const globe = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.095, 0.26, 8)),
      streetLampMat
    );
    globe.position.set(0, 3.06, 0.48);
    structureGroup.add(globe);
    lamp.add(structureGroup);

    const pool = new THREE.Mesh(track(new THREE.PlaneGeometry(4.8, 4.8)), streetPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.02, 0.48);
    lamp.add(pool);

    if (withPointLight) {
      const extLight = new THREE.PointLight(0xffa648, 0.0, 15.5, 1.4);
      extLight.position.set(0, 2.98, 0.48);
      extLight.castShadow = false;
      lamp.add(extLight);
      exteriorLights.push(extLight);
    }

    parent.add(lamp);
    return structureGroup;
  };

  // Three towpath lamp posts overlooking Rochdale Canal & north ground-floor apartments
  const towpathLampFallbackById = new Map<string, THREE.Group>();
  towpathLampFallbackById.set('ext_lamp_towpath_w', buildStreetLampPost(-10.0, 0.07, -0.68, 0.0, towpathGroup, false));
  towpathLampFallbackById.set('ext_lamp_towpath_c', buildStreetLampPost(0.0, 0.07, -0.68, 0.0, towpathGroup, true));
  towpathLampFallbackById.set('ext_lamp_towpath_e', buildStreetLampPost(10.0, 0.07, -0.68, 0.0, towpathGroup, false));

  root.add(towpathGroup);

  // Far canal bank brick quay & distant Manchester warehouse silhouettes + InstancedMesh trees
  const farQuay = new THREE.Mesh(track(new THREE.BoxGeometry(62, 0.45, 8.0)), cobbleMat);
  farQuay.position.set(0, -0.82, -21.5);
  farQuay.receiveShadow = true;
  root.add(farQuay);

  const farQuayWall = new THREE.Mesh(track(new THREE.BoxGeometry(62, 0.55, 0.35)), brickMat);
  farQuayWall.position.set(0, -0.82, -17.6);
  root.add(farQuayWall);

  const warehouseSpecs: Array<[number, number, number, number, number]> = [
    [-19, -22.5, 9.5, 6.4, 5.2],
    [-8, -23.0, 10.5, 7.2, 5.0],
    [4, -22.8, 9.0, 5.8, 4.8],
    [16, -22.2, 10.0, 6.8, 5.2],
  ];
  for (const [wx, wz, ww, wh, wd] of warehouseSpecs) {
    const whMesh = new THREE.Mesh(track(new THREE.BoxGeometry(ww, wh, wd)), brickMat);
    whMesh.position.set(wx, -0.6 + wh / 2, wz);
    whMesh.receiveShadow = true;
    root.add(whMesh);

    const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(ww + 0.25, 0.22, wd + 0.25)), stoneSillMat);
    cornice.position.set(wx, -0.6 + wh + 0.11, wz);
    root.add(cornice);
  }

  // Instanced multi-part canal-bank trees (trunks + 2 layered canopy crowns per tree, 22 trees total)
  const treeXs = [-23, -17.5, -13, -7.5, -3.5, 1.5, 6.8, 11.5, 16.5, 21.5, 25];
  const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.17, 2.2, 8));
  const crownLowGeo = track(new THREE.IcosahedronGeometry(1.15, 1));
  const crownTopGeo = track(new THREE.IcosahedronGeometry(0.86, 1));
  const treeCount = treeXs.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, walnutMat, treeCount);
  const crownLowInst = new THREE.InstancedMesh(crownLowGeo, treeCanopyMat, treeCount);
  const crownTopInst = new THREE.InstancedMesh(crownTopGeo, treeCanopyMat, treeCount);
  const tintCol = new THREE.Color();

  treeXs.forEach((tx, idx) => {
    const tz = -18.5 - (idx % 3) * 0.9;
    const sc = 0.88 + ((idx * 17) % 5) * 0.06;
    dummy.position.set(tx, -0.6 + 1.1 * sc, tz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, -0.6 + 2.45 * sc, tz);
    dummy.scale.set(sc, sc * 0.92, sc);
    dummy.updateMatrix();
    crownLowInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx + 0.18 * sc, -0.6 + 3.25 * sc, tz - 0.12 * sc);
    dummy.scale.set(sc * 0.95, sc * 0.95, sc * 0.95);
    dummy.updateMatrix();
    crownTopInst.setMatrixAt(idx, dummy.matrix);

    tintCol.setHSL(0.35 + ((idx % 4) - 1.5) * 0.015, 0.28, 0.24 + (idx % 3) * 0.03);
    crownLowInst.setColorAt(idx, tintCol);
    crownTopInst.setColorAt(idx, tintCol.clone().offsetHSL(0, 0, 0.04));
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownLowInst.instanceMatrix.needsUpdate = true;
  crownTopInst.instanceMatrix.needsUpdate = true;
  if (crownLowInst.instanceColor) crownLowInst.instanceColor.needsUpdate = true;
  if (crownTopInst.instanceColor) crownTopInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownLowInst.computeBoundingSphere();
  crownTopInst.computeBoundingSphere();

  const procCanalTreesGroup = new THREE.Group();
  procCanalTreesGroup.name = 'ProcCanalTrees';
  procCanalTreesGroup.add(trunkInst, crownLowInst, crownTopInst);
  root.add(procCanalTreesGroup);

  const treeTotal = LOWER_GF_EXTERIOR_PLACEMENTS.filter((e) => e.assetKey.startsWith('canal_tree_')).length;
  let treeLoadedCount = 0;

  for (const ext of LOWER_GF_EXTERIOR_PLACEMENTS) {
    const parentTarget = ext.parent === 'towpath' ? towpathGroup : root;
    const fallbackGroup =
      towpathLampFallbackById.get(ext.id) ?? bollardFallbackById.get(ext.id) ?? null;

    mountFurnishingSlot({
      slotId: ext.id,
      assetKey: ext.assetKey,
      parent: parentTarget,
      position: ext.position,
      rotY: ext.rotY,
      scale: ext.scale ? [ext.scale, ext.scale, ext.scale] : undefined,
      clipPlane,
      maxAnisotropy: isMobile ? 2 : 4,
      isSoftwareGl,
      roomLabel: 'Rochdale Canal Towpath',
      proceduralFallback: fallbackGroup,
      hideFallbackOnLoad: Boolean(fallbackGroup),
      isDisposed,
      onLoaded: () => {
        if (ext.assetKey.startsWith('canal_tree_')) {
          treeLoadedCount += 1;
          if (treeLoadedCount >= treeTotal) {
            procCanalTreesGroup.visible = false;
          }
        }
        onAsyncAssetLoaded?.();
      },
    });
  }

  // East exterior curved entrance terrace + glass & brushed-steel perimeter balustrade
  const terraceShape = new THREE.Shape();
  terraceShape.moveTo(10.35, -3.15);
  terraceShape.lineTo(14.55, -3.15);
  terraceShape.lineTo(15.35, -4.95);
  terraceShape.quadraticCurveTo(13.2, -3.85, 10.35, -3.9);
  terraceShape.closePath();
  const terraceGeo = track(new THREE.ExtrudeGeometry(terraceShape, { depth: 0.14, bevelEnabled: false }));
  terraceGeo.rotateX(-Math.PI / 2);
  const terraceMesh = new THREE.Mesh(terraceGeo, cobbleMat);
  terraceMesh.position.y = -0.14;
  terraceMesh.name = 'East_Entrance_Terrace';
  terraceMesh.receiveShadow = true;
  root.add(terraceMesh);

  for (const [px, pz] of [
    [10.55, 3.15],
    [12.5, 3.15],
    [14.55, 3.15],
    [15.32, 4.9],
  ] as const) {
    const post = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.018, 0.018, 0.96, 10)),
      brushedSteelMat
    );
    post.position.set(px, 0.48, pz);
    post.castShadow = true;
    root.add(post);
  }
  const terraceGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.0, 0.86, 0.018)),
    windowGlassMat
  );
  terraceGlass.position.set(12.55, 0.48, 3.15);
  root.add(terraceGlass);

  const terraceRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.06, 0.032, 0.042)),
    brushedSteelMat
  );
  terraceRail.position.set(12.55, 0.96, 3.15);
  terraceRail.castShadow = true;
  root.add(terraceRail);

  const wingLen = Math.hypot(15.32 - 14.55, 4.9 - 3.15);
  const wingAng = -Math.atan2(4.9 - 3.15, 15.32 - 14.55);
  const wingGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(wingLen, 0.86, 0.018)),
    windowGlassMat
  );
  wingGlass.position.set((14.55 + 15.32) / 2, 0.48, (3.15 + 4.9) / 2);
  wingGlass.rotation.y = wingAng;
  root.add(wingGlass);

  const wingRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(wingLen + 0.04, 0.032, 0.042)),
    brushedSteelMat
  );
  wingRail.position.set((14.55 + 15.32) / 2, 0.96, (3.15 + 4.9) / 2);
  wingRail.rotation.y = wingAng;
  wingRail.castShadow = true;
  root.add(wingRail);

  // Exterior surrounding urban tarmac/granite plinth
  const groundMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.94, metalness: 0.0 })
  );
  const groundPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(76, 56)), groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.set(0, -1.0, 2);
  groundPlane.receiveShadow = true;
  root.add(groundPlane);

  // ─── 8. INTERIOR WARM POINT LIGHTS & EXTERIOR STREET LAMPS (SYNCED TO TIME OF DAY) ───
  const clusteredPointLights: ReadonlyArray<readonly [number, number, number]> = [
    [-6.2, 2.22, -0.1],
    [1.8, 2.22, 0.1],
    [7.5, 2.22, -0.6],
  ];
  // South/east exterior street lamps on Whitworth St West pavement & East Terrace
  buildStreetLampPost(-7.2, -1.0, 7.2, Math.PI, root, false);
  buildStreetLampPost(2.0, -1.0, 7.2, Math.PI, root, false);
  buildStreetLampPost(14.35, -0.14, 3.65, -Math.PI * 0.68, root, true);

  for (const [lx, ly, lz] of clusteredPointLights) {
    const pl = new THREE.PointLight(0xffb060, 6.5, 11.5, 1.35);
    pl.position.set(lx, ly, lz);
    pl.castShadow = false;
    root.add(pl);
    pointLights.push(pl);
  }

  const setWallTypeOverlay = (enabled: boolean) => {
    if (g11ScreenMaterial) for (const mesh of g11ScreenMeshes) mesh.material = enabled ? wallMaterialsByType.type3 : g11ScreenMaterial;
    g13PlasterWallOverlay=enabled;
    restoreG11SozaiWall(enabled);
    for(const unit of scannedTvWallAllowed){
      const material=scannedTvWallMaterial[unit],bindings=scannedTvWallBindings[unit];
      if(material&&completeScannedTvWallBindings(unit,bindings))
        for(const binding of bindings)setScannedTvWallFace(binding,enabled?null:material);
    }
    // Architectural wall-type display remains the existing procedural overlay.
    if(g13PlasterMaterial)for(const binding of g13PlasterBindings)setG13PlasterFace(binding,enabled?null:g13PlasterMaterial);
    (Object.keys(wallMaterialsByType) as WallTypeId[]).forEach((wt) => {
      const mat = wallMaterialsByType[wt];
      if (enabled) {
        mat.color.setHex(WALL_TYPE_SPECS[wt].legendHex);
        mat.map = null;
        mat.roughnessMap = null;
        mat.normalMap = null;
      } else {
        mat.color.setHex(defaultWallColors[wt]);
        mat.map = plasterTexSet.albedo;
        mat.roughnessMap = plasterTexSet.roughness;
        mat.normalMap = plasterNormalTex;
      }
      mat.needsUpdate = true;
    });
  };

  return {
    root,
    ceilingMesh: ceilingGroup,
    doors,
    collidableMeshes,
    interactiveMeshes,
    tvHandles,
    wardrobeLeaves,
    lampHandles,
    curtainHandles,
    fridgeHandle,
    fridgeHandles,
    streetTex,
    pointLights,
    exteriorLights,
    backdropMaterials,
    ceilingLightMaterials,
    emissiveMaterials,
    streetLampMaterials,
    streetPoolMaterials,
    windowRectLights,
    canalNormalTex,
    setWallTypeOverlay,
    dispose: () => {
      disposeMirrorReflectors(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
