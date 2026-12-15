// Measure the actual encoded clips. The browser follows the native media clock
// and needs no second audio path, microphone, file fetch or AudioContext.
const fps=100,bands=64;
const levels='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
module.exports=function spectrum(pcm,rate){
  const n=Math.round(rate*.032),step=rate/fps;
  const window=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n));
  const samples=new Float64Array(n);
  // Goertzel power at each 31.25 Hz bin, pooled into perceptually spaced bands.
  const bins=[];
  for(let k=1;k*rate/n<8000;k++){
    const hz=k*rate/n;
    const band=Math.floor(bands*Math.log1p(hz/420)/Math.log1p(8000/420));
    bins.push({band,coef:2*Math.cos(2*Math.PI*k/n)});
  }
  const power=new Float64Array(bands);
  let data='',preview=0,best=0;
  for(let t=0;t<pcm.length+step;t+=step){
    for(let j=0;j<n;j++)samples[j]=(pcm[t-n/2+j]||0)*window[j];
    power.fill(0);
    for(const {band,coef} of bins){
      let a=0,b=0;
      for(let j=0;j<n;j++){
        const y=samples[j]+coef*a-b;
        b=a;a=y;
      }
      power[band]+=a*a+b*b-coef*a*b;
    }
    let strength=0;
    for(const p of power){
      const db=10*Math.log10(Math.max(1e-12,16*p/(n*n)));
      const value=Math.max(0,Math.min(63,Math.round((db+56)*63/50)));
      strength+=value;
      data+=levels[value];
    }
    if(t<rate*.30&&strength>best){preview=t/step;best=strength}
  }
  return {fps,bands,preview,data};
};
