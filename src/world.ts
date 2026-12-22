import Phaser from 'phaser'
import {floor,person} from './art'
import {W,H,move,spawn,pt,rooms,zone,type Point} from './map'

export const keys=new Set<string>()
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('keydown',e=>keys.add(e.code))
export function motion(pos:Point,dt:number){
  const dir=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
  const x=dir('ArrowRight','KeyD')-dir('ArrowLeft','KeyA'), y=dir('ArrowDown','KeyS')-dir('ArrowUp','KeyW')
  const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?435:275
  const d=speed*dt/Math.max(1,Math.hypot(x,y))
  move(pos,x*d,y*d)
}
export class World extends Phaser.Scene {
  pos={...spawn}
  actors: Phaser.GameObjects.Image[]=[]
  shadows: Phaser.GameObjects.Ellipse[]=[]
  preload(){
    const load=(key:string,body:string)=>this.load.image(key,'data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(body))))
    load('floor',floor())
    for(let i=0;i<6;i++) load('person'+i,person(i))
  }
  create(){
    this.add.image(0,0,'floor').setOrigin(0).setDisplaySize(W,H)
    const cam=this.cameras.main
    cam.setBounds(0,0,W,H)
    const resize=()=>cam.setZoom(Math.max(innerWidth/1510,innerHeight/980,innerWidth/W,innerHeight/H))
    resize()
    this.scale.on('resize',resize)
    for(let i=0;i<6;i++){
      this.shadows.push(this.add.ellipse(0,0,78,24,0x502621,.29))
      this.actors.push(this.add.image(0,0,'person'+i).setOrigin(.5,.96))
    }
  }
  actor(i:number,at:Point,t:number){
    const a=this.actors[i], walking=Math.abs(at.x-a.x)+Math.abs(at.y-a.y)>0.1
    if(at.x!==a.x) a.setFlipX(at.x<a.x)
    this.shadows[i].setPosition(at.x,at.y)
    a.setPosition(at.x,at.y).setScale(.76,.76+(walking?.04*Math.sin(t/50):.01*Math.sin(t/330+i))).setAngle(walking?Math.sin(t/85)*5:0).setDepth(at.y)
  }
  update(t:number,ms:number){
    motion(this.pos,Math.min(ms,60)/1000)
    this.cameras.main.centerOn(this.pos.x,this.pos.y-50)
    ;[this.pos,pt(1320,310),pt(1090,288),pt(1910,375),pt(1395,1160),pt(2190,1185)].forEach((p,i)=>this.actor(i,p,t))
    document.getElementById('ui')!.textContent=rooms[zone(this.pos)]
  }
}
