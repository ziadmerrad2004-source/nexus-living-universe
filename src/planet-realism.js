import * as THREE from "three";

const SIZE = 512;
const smooth = (a,b,t) => { const x=Math.max(0,Math.min(1,(t-a)/(b-a))); return x*x*(3-2*x); };
function hash(x,y){
  const n=Math.sin(x*127.1+y*311.7+41.73)*43758.5453123;
  return n-Math.floor(n);
}
function valueNoise(x,y,period){
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
  const ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const x0=((ix%period)+period)%period,x1=((ix+1)%period+period)%period;
  const a=hash(x0,iy),b=hash(x1,iy),c=hash(x0,iy+1),d=hash(x1,iy+1);
  return (a+(b-a)*ux)+((c+(d-c)*ux)-(a+(b-a)*ux))*uy;
}
function fbm(u,v){
  let total=0,amp=.56,norm=0;
  for(let octave=0;octave<5;octave++){
    const scale=2**octave, period=8*scale;
    total+=valueNoise(u*period,v*period,period)*amp;
    norm+=amp;amp*=.52;
  }
  return total/norm;
}
function canvasTexture(canvas,color=true){
  const t=new THREE.CanvasTexture(canvas);
  if(color)t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;
  t.anisotropy=8;t.generateMipmaps=true;
  return t;
}
function buildSurfaceMaps(){
  const color=document.createElement("canvas"),height=document.createElement("canvas"),cloud=document.createElement("canvas"),lights=document.createElement("canvas");
  for(const c of [color,height,cloud,lights]){c.width=SIZE;c.height=SIZE/2;}
  const cc=color.getContext("2d"),hc=height.getContext("2d"),cl=cloud.getContext("2d"),lc=lights.getContext("2d");
  const image=cc.createImageData(SIZE,SIZE/2),elev=hc.createImageData(SIZE,SIZE/2),clouds=cl.createImageData(SIZE,SIZE/2),night=lc.createImageData(SIZE,SIZE/2);
  for(let y=0;y<SIZE/2;y++){
    const lat=Math.abs(y/(SIZE/2-1)*2-1);
    for(let x=0;x<SIZE;x++){
      const u=x/SIZE,v=y/(SIZE/2),i=(y*SIZE+x)*4;
      const broad=fbm(u,v),detail=fbm(u*2.1+.17,v*2.1+.31),ridge=fbm(u*5.4+.43,v*5.4+.12);
      const h=broad*.72+detail*.2+ridge*.08;
      const land=smooth(.505,.555,h);
      const ice=smooth(.83,.96,lat+(h-.5)*.16);
      const oceanDepth=Math.max(0,.51-h);
      const mountain=smooth(.61,.76,h);
      let r,g,b;
      const ocean=[Math.max(3,8+oceanDepth*28),Math.max(23,49+oceanDepth*56),Math.max(45,78+oceanDepth*76)];
      const low=[58+detail*27,91+detail*34, fifty(detail)];
      const green=[52+detail*24,105+detail*32,62+detail*18];
      const dry=[143+detail*32,119+detail*24,77+detail*18];
      const high=[105+ridge*35,111+ridge*30,105+ridge*26];
      let landColor=lat>.72?[188,194,190]:(h>.67?high:(lat>.48?dry:green));
      r=ocean[0]*(1-land)+landColor[0]*land;
      g=ocean[1]*(1-land)+landColor[1]*land;
      b=ocean[2]*(1-land)+landColor[2]*land;
      r=r*(1-ice)+224*ice;g=g*(1-ice)+232*ice;b=b*(1-ice)+235*ice;
      const shade=.78+detail*.38;
      image.data[i]=Math.max(0,Math.min(255,r*shade));
      image.data[i+1]=Math.max(0,Math.min(255,g*shade));
      image.data[i+2]=Math.max(0,Math.min(255,b*shade));image.data[i+3]=255;
      const heightValue=Math.max(0,Math.min(255,28+land*105+mountain*100+ice*18));
      elev.data[i]=elev.data[i+1]=elev.data[i+2]=heightValue;elev.data[i+3]=255;
      const cNoise=fbm(u*2.8+.61,v*2.8+.27)*.72+fbm(u*8.2,v*8.2)*.28;
      const ca=smooth(.59,.72,cNoise)*(1-smooth(.93,1,lat))*.72;
      clouds.data[i]=clouds.data[i+1]=clouds.data[i+2]=245;clouds.data[i+3]=Math.round(ca*210);
      const cityNoise=fbm(u*38+.2,v*38+.6),coast=Math.max(0,land*(1-smooth(.62,.72,h)));
      const glow=smooth(.69,.82,cityNoise)*coast*(1-ice)*.8;
      night.data[i]=255;night.data[i+1]=177;night.data[i+2]=93;night.data[i+3]=Math.round(glow*210);
    }
  }
  cc.putImageData(image,0,0);hc.putImageData(elev,0,0);cl.putImageData(clouds,0,0);lc.putImageData(night,0,0);
  return {map:canvasTexture(color),bumpMap:canvasTexture(height,false),cloudMap:canvasTexture(cloud,false),lightsMap:canvasTexture(lights)};
}
function fifty(v){return 48+v*28;}
export function enhancePlanet(planet,cloudLayer){
  const maps=buildSurfaceMaps();
  planet.material.dispose();
  planet.material=new THREE.MeshStandardMaterial({
    map:maps.map,bumpMap:maps.bumpMap,bumpScale:.085,roughness:.94,metalness:.015,
    emissive:0xffb86b,emissiveMap:maps.lightsMap,emissiveIntensity:.48
  });
  cloudLayer.material.dispose();
  cloudLayer.material=new THREE.MeshStandardMaterial({
    map:maps.cloudMap,transparent:true,opacity:.78,depthWrite:false,
    blending:THREE.NormalBlending,side:THREE.DoubleSide
  });
  cloudLayer.scale.setScalar(1.008);
  return maps;
}
