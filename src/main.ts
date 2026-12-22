import Phaser from 'phaser'
import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import {World} from './world'

const game=new Phaser.Game({type:Phaser.CANVAS,parent:'game',scale:{mode:Phaser.Scale.RESIZE},scene:World,backgroundColor:'#291e28',audio:{noAudio:true},banner:false})
if(import.meta.env.DEV) Object.assign(window,{game})
