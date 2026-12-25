import * as T from 'three';
import {
  computeTerrainSlopeAngles,
  getMeadowTerrainHeight as height,
  getEasternBrookCenterX as stream,
  isInMeadowWater,
  OUTER_LANDMARKS,
} from './worldLayout';
import type { ProceduralTextureSet } from './textures';
import {
  applyFoxPoseToRig,
  computeFoxPose,
  createCinematicFoxModel,
  createFoxAgent,
  type FoxAgentState,
  type FoxPose,
  type FoxRig,
  stepFoxAgent,
} from './foxRig';
import { createMergedLodProxy, mergeRigHierarchyByMaterial } from './geometryUtils';

export function applyScans(tex:ProceduralTextureSet,aniso:number){
  const loader=new T.TextureLoader();
  const maps:T.Texture[]=[];
  function map(name:string,repeat:number,normal=false){
    const t=loader.load('/valley/'+name+(normal?'nor_gl':'diff')+'.jpg');
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);t.anisotropy=aniso;
    if(!normal)t.colorSpace=T.SRGBColorSpace;
    maps.push(t);return t;
  }
  return {textures:{...tex,grassColor:map('grass_path_2',85),woodColor:map('rough_wood',1),woodNormal:map('rough_wood',1,true),stoneColor:map('mossy_rock',1),stoneNormal:map('mossy_rock',1,true)} satisfies ProceduralTextureSet,groundNormal:map('grass_path_2',85,true),dispose:()=>maps.forEach(t=>t.dispose())};
}

export function livingValley(root:T.Group, hero:T.Vector3, textures:ProceduralTextureSet,software:boolean){
  const group=new T.Group();root.add(group);
  let seed=2767;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  plantForest(group,rnd,software);
  const time={value:0},player={value:hero};
  const positions:number[]=[],colors:number[]=[];
  for(let i=0;i<20;i++){
    const a=rnd()*6.283,r=Math.sqrt(rnd())*.44,x=r*Math.cos(a),z=r*Math.sin(a),h=.17+rnd()*.28;
    const w=.012+rnd()*.015,dx=Math.cos(a)*w,dz=Math.sin(a)*w;
    positions.push(x-dz,0,z+dx,x+dz,0,z-dx,x*1.44+.04,h,z*1.44);
    colors.push(.12,.15,.07,.17,.2,.1,1,.97,.56);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const grassMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  grassMat.onBeforeCompile=s=>{
    s.uniforms.tWind=time;s.uniforms.walker=player;
    s.vertexShader='uniform float tWind;uniform vec3 walker;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec2 center=instanceMatrix[3].xz;
    vec2 away=center-walker.xz;
    float pressure=1.-smoothstep(.05,.75,length(away));
    float breeze=sin(tWind*1.65+center.x*.6+center.y*.8)+.45*sin(center.y*3.+tWind*3.);
    transformed.xz+=transpose(mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*(vec2(.15,.06)*breeze+away*2.*pressure)*position.y;
    transformed.y*=1.-.68*pressure;`);
  };
  const limit=software?5500:52000;
  const field=new T.InstancedMesh(geo,grassMat,limit);field.receiveShadow=true;
  const dummy=new T.Object3D(),tint=new T.Color();
  const stone=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({map:textures.stoneColor,normalMap:textures.stoneNormal,roughness:.92}),640);
  stone.receiveShadow=true;stone.castShadow=!software;
  let count=0,rockCount=0;
  for(let i=0;i<limit*2&&count<limit;i++){
    const extent=i%3===0?18:68,x=(rnd()*2-1)*extent,z=(rnd()*2-1)*extent;
    if(Math.abs(x)<1.5||Math.hypot(x-7.6,(z-4.6)*1.3)<3.85||(z>-27&&z<41&&Math.abs(stream(z)-x)<2.15))continue;
    const edge=Math.hypot(x,z),meadow=Math.sin(x*.64)*Math.cos(z*.82)+Math.sin(x*.31+z*.56);
    if(x<0&&x>-10&&z>-5&&z<8.5)continue;
    const near=edge<15;
    const h=(near?.24:1)*(.82+meadow*.25+rnd()*.58);
    dummy.position.set(x,height(x,z)-.016,z);dummy.rotation.set(0,rnd()*6.28,0);dummy.scale.set(1,h,1);dummy.updateMatrix();
    field.setMatrixAt(count,dummy.matrix);field.setColorAt(count++,tint.setHSL(.18+meadow*.023+rnd()*.044,.34,.31+rnd()*.19));
    if(!near&&rockCount<640&&meadow>1&&rnd()<.23&&!OUTER_LANDMARKS.some(p=>Math.hypot(x-p.x,z-p.z)<p.padRadius)){
      const size=.16+rnd()**3*1.28;dummy.scale.set(size,.35*size+rnd()*.36,.66*size);dummy.rotation.z=rnd()*.43;dummy.updateMatrix();stone.setMatrixAt(rockCount++,dummy.matrix);
    }
  }
  stone.count=rockCount;group.add(stone,field);
  const wing=new T.BufferGeometry();wing.setAttribute('position',new T.Float32BufferAttribute([0,0,.12,.26,.08,.09,.54,.02,-.16,0,0,.12,.54,.02,-.16,0,0,-.105,0,0,.24,.085,0,-.22,0,0,-.18],3));
  const feathers=new T.MeshBasicMaterial({color:0x171d21,side:T.DoubleSide});
  const FLOCK_COUNT = 18;
  const flockInst = new T.InstancedMesh(wing, feathers, FLOCK_COUNT * 2);
  flockInst.frustumCulled = false;
  group.add(flockInst);
  const birdDummy = new T.Object3D();
  const wingDummy = new T.Object3D();
  birdDummy.add(wingDummy);
  type LivingFox = { rig: FoxRig; farProxy: T.Group; agent: FoxAgentState; pose: FoxPose };
  const foxTerritories: ReadonlyArray<[number, number, number, number]> = [
    [-7.5, 11.5, 6.5, 11],
    [18.5, -14.0, 9.0, 29],
    [-23.5, 13.0, 11.5, 47],
    [22.0, 23.0, 10.5, 63],
  ];
  const foxes: LivingFox[] = foxTerritories.map(([fx, fz, radius, fSeed]) => {
    const rig = createCinematicFoxModel(false);
    mergeRigHierarchyByMaterial(rig, rig.group, [], {
      bakeSolidColors: true,
      excludeMaterials: new Set<T.Material>(rig.furMaterials),
    });
    const farProxy = createMergedLodProxy(rig.bodyPivot);
    rig.group.add(farProxy);
    const agent = createFoxAgent(fx, fz, radius, fSeed);
    rig.group.position.set(agent.x, height(agent.x, agent.z), agent.z);
    rig.group.rotation.y = agent.yaw;
    group.add(rig.group);
    return { rig, farProxy, agent, pose: computeFoxPose(agent, 0, hero.x, hero.z) };
  });

  const isFoxBlocked = (x: number, z: number): boolean => {
    if (Math.abs(x) > 56 || Math.abs(z) > 54) return true;
    if (isInMeadowWater(x, z)) return true;
    // Keep foxes politely clear of the central farmhouse porch & garden beds
    if (x > -6.5 && x < 4.5 && z > -9.5 && z < 4.5) return true;
    // Avoid Mila's & Pukhlya's cottage footprints
    if (Math.hypot(x + 9.8, z - 0.5) < 3.6 || Math.hypot(x - 13.8, z + 6.5) < 4.2) return true;
    return false;
  };

  let prevHeroX = hero.x;
  let prevHeroZ = hero.z;
  let prevWinter: boolean | null = null;
  const slopeScratch = { forwardSlopePitch: 0, lateralRoll: 0 };

  let t = 0;
  return {
    dispose() {
      // Scene traversal disposes meshes & materials cleanly
    },
    update(dt: number, quality: string, winter: boolean) {
      t += dt;
      time.value = t;
      field.count = Math.floor(count * (quality === 'low' ? 0.22 : quality === 'medium' ? 0.55 : 1));
      grassMat.color.setHex(winter ? 0x958774 : 0xffffff);

      const safeDt = Math.max(0.001, Math.min(dt, 0.1));
      const heroSpeed = Math.hypot(hero.x - prevHeroX, hero.z - prevHeroZ) / safeDt;
      prevHeroX = hero.x;
      prevHeroZ = hero.z;

      if (prevWinter !== winter) {
        prevWinter = winter;
        for (let fi = 0; fi < foxes.length; fi++) {
          const mats = foxes[fi].rig.furMaterials;
          if (mats[0]) mats[0].color.setHex(winter ? 0xf7eae0 : 0xffffff);
          if (mats[1]) mats[1].color.setHex(winter ? 0xd26a32 : 0xc2541f);
        }
      }

      for (let i = 0; i < FLOCK_COUNT; i++) {
        const a = t * 0.17 + i * 0.042 + (i > 9 ? 3 : 0);
        const r = 19 + Math.sin(i * 31) * 3;
        birdDummy.position.set(Math.cos(a) * r, 7 + Math.sin(i * 2.2) + Math.sin(a * 4) * 1.4, Math.sin(a) * r - 8);
        birdDummy.rotation.set(0, -a, 0.23);
        birdDummy.updateMatrix();
        const flap = Math.sin(t * 8 + i) * (0.38 + 0.34 * Math.sin(t + i));
        wingDummy.scale.set(1, 1, 1);
        wingDummy.rotation.set(0, 0, flap);
        wingDummy.updateMatrix();
        wingDummy.matrixWorld.multiplyMatrices(birdDummy.matrix, wingDummy.matrix);
        flockInst.setMatrixAt(i * 2, wingDummy.matrixWorld);
        wingDummy.scale.set(-1, 1, 1);
        wingDummy.rotation.set(0, 0, -flap);
        wingDummy.updateMatrix();
        wingDummy.matrixWorld.multiplyMatrices(birdDummy.matrix, wingDummy.matrix);
        flockInst.setMatrixAt(i * 2 + 1, wingDummy.matrixWorld);
      }
      flockInst.instanceMatrix.needsUpdate = true;

      for (let fi = 0; fi < foxes.length; fi++) {
        const f = foxes[fi];
        stepFoxAgent(f.agent, dt, t, hero.x, hero.z, heroSpeed, isFoxBlocked);
        const groundY = height(f.agent.x, f.agent.z);
        f.rig.group.position.set(f.agent.x, groundY, f.agent.z);
        f.rig.group.rotation.y = f.agent.yaw;
        const dx = f.agent.x - hero.x;
        const dz = f.agent.z - hero.z;
        const useFar = dx * dx + dz * dz > 16 * 16;
        f.rig.bodyPivot.visible = !useFar;
        f.farProxy.visible = useFar;
        if (!useFar) {
          computeFoxPose(f.agent, t, hero.x, hero.z, f.pose);
          const sl = computeTerrainSlopeAngles(f.agent.x, f.agent.z, f.agent.yaw, 0.35, slopeScratch);
          applyFoxPoseToRig(f.rig, f.pose, sl.forwardSlopePitch, sl.lateralRoll, dt);
        }
      }
    },
  };
}

export function movingWater(material:T.MeshPhysicalMaterial,clock:{value:number}){
  material.roughness=.19;material.clearcoat=.74;material.iridescence=0;
  const previous=material.onBeforeCompile;
  material.customProgramCacheKey=()=>previous.toString()+"waves";
  material.onBeforeCompile=(s,renderer)=>{
    previous.call(material,s,renderer);
    s.uniforms.waterTime=clock;
    s.vertexShader='varying vec3 wavePoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      wavePoint=(modelMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader='varying vec3 wavePoint;uniform float waterTime;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 p=wavePoint.xz;
      float w=sin(dot(p,vec2(6.,12.))+waterTime*1.7+sin(p.x*5.));
      float ripple=cos(dot(p,vec2(19.,-8.))-waterTime*2.2+w);
      normal=normalize(normal+mat3(viewMatrix)*vec3(.06*w,0.,.038*ripple));
      diffuseColor.rgb*=.94+.06*w+.045*ripple;`);
  };
}

function plantForest(group:T.Group,rnd:()=>number,software:boolean){
  const atlas=new T.TextureLoader().load('/valley/forest.webp');atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:atlas,alphaTest:.46,side:T.DoubleSide,color:0xcdc4a3});
  const treeMat=mat.clone();treeMat.color.setHex(0x899a90);
  for(let k=0;k<6;k++){
    const tree=k<3,bush=k===4,variant=k%3;
    const geo=new T.PlaneGeometry(1,1);geo.translate(0,.49,0);
    const uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(variant+.01+uv.getX(i)*.98)/3,tree?.39+uv.getY(i)*.61:.048+uv.getY(i)*.315);
    const n=tree?390:bush?800:software?2600:7100;
    const mesh=new T.InstancedMesh(geo,tree?treeMat:mat,n*2),dummy=new T.Object3D();let count=0;
    for(let i=0;i<n;i++){
      const angle=rnd()*Math.PI*2;
      const r=tree?18+Math.sqrt(rnd())*78:(i%3===0?3+rnd()*14:8+rnd()*62);
      const x=Math.cos(angle)*r,z=Math.sin(angle)*r;
      if(Math.abs(x)<1.6||Math.hypot(x-7.6,(z-4.6)*1.3)<3.65|| (Math.abs(x-stream(z))<2.1&&z>-32&&z<42))continue;
      if(r<16&&((x<0&&x>-10&&z>-5&&z<8.5)||(Math.abs(x)<5&&z<0)||(bush&&r<10)))continue;
      if((tree||bush)&&OUTER_LANDMARKS.some(p=>Math.hypot(x-p.x,z-p.z)<p.padRadius))continue;
      const size=tree?6+rnd()*12:bush?.5+rnd()*1.05:(.24+rnd()*.5)*(r<14?.8:1);
      dummy.position.set(x,height(x,z)-size*.016,z);dummy.scale.set(size*(tree?.59:1.28),size,1);
      const yaw=rnd()*Math.PI;
      for(let j=0;j<2;j++){
        dummy.rotation.y=yaw+j*Math.PI*.5;dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix);
      }
    }
    mesh.count=count;mesh.castShadow=tree&&!software;group.add(mesh);
  }
}

// Keep custom water, grass shaders and animated uniforms on their original materials.
export function simplifyLighting(scene:T.Scene){
  const copies=new Map<T.MeshStandardMaterial,T.MeshLambertMaterial>();
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const m=o.material;
    if(!(m instanceof T.MeshStandardMaterial)||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||m.transparent)return;
    let simple=copies.get(m);
    if(!simple){
      simple=new T.MeshLambertMaterial({map:m.map,side:m.side,vertexColors:m.vertexColors,alphaTest:m.alphaTest,emissiveIntensity:m.emissiveIntensity});
      simple.color=m.color;simple.emissive=m.emissive;copies.set(m,simple);
    }
    o.material=simple;
  });
}
