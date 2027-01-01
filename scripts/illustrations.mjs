// Keep the printed reference numbers and silhouettes, but serve line drawings
// instead of the original concept boards. Never re-encode guest photographs.
import sharp from 'sharp';

export async function drawSheet(source, destination) {
  const input = sharp(source).removeAlpha().toColourspace('srgb');
  const {data: rgb, info: { width, height }} = await input.clone().raw().toBuffer({resolveWithObject:true});
  const tone = await input.clone().greyscale().blur(.65).raw().toBuffer();
  const paper = [253, 249, 242];
  const ink = [66, 43, 30];
  const edge = (i,r) => {
    const dx = tone[i+r] - tone[i-r], dy = tone[i+r*width] - tone[i-r*width];
    return Math.sqrt(dx*dx+dy*dy);
  };
  for(let i=0; i<tone.length; i++) {
    const x = i % width, j = i*3;
    const line = x<3 || x>=width-3 || i<3*width || i>=(height-3)*width
      ? 0 : Math.min(1,Math.max(0,Math.max(edge(i,1),edge(i,2)*.61)-11)/83);
    const lo = Math.min(rgb[j],rgb[j+1],rgb[j+2]);
    const hi = Math.max(rgb[j],rgb[j+1],rgb[j+2]);
    // Hatching on the shadow side. Colour only in the stronger gemstone hues.
    const hatch = (x + Math.floor(i/width)) % 5 === 0 ? Math.max(0,155-tone[i])/285 : 0;
    const wash = Math.min(.78,Math.max(0,hi-lo-30)/145);
    for(let channel=0; channel<3;channel++) {
      const base = paper[channel]*(1-wash) + rgb[j+channel]*wash;
      rgb[j+channel] = Math.round(base+(ink[channel]-base)*Math.max(line,hatch));
    }
  }
  await sharp(rgb,{raw:{width,height,channels:3}}).webp({quality:92}).toFile(destination);
}
