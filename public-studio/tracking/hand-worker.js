// One transferred bitmap at a time. Only landmarks go back to the editor.
import {FilesetResolver,HandLandmarker} from 'vision-bundle';
const base=self.location.origin+'/studio/ring-hand/v1';
let detector;
self.onmessage=async({data})=>{
 const frame=data.frame;
 try{
  if(!frame){
   const wasm=await FilesetResolver.forVisionTasks(base);
   detector=await HandLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:base+'/hand.task',delegate:'CPU'},
    numHands:1,runningMode:data.video?'VIDEO':'IMAGE',minHandDetectionConfidence:.48,minTrackingConfidence:.5});
   self.postMessage({ready:true});return
  }
  const res=data.video?detector.detectForVideo(frame,data.time):detector.detect(frame);
  self.postMessage({points:res.landmarks[0]||[]})
 }catch{self.postMessage({failed:true})}
 finally{frame?.close()}
};
