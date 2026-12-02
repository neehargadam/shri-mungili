"use strict";
/* Photo touch-up for muggu photos. Runs entirely on the phone (canvas), nothing is uploaded.
   Steps: auto white balance -> levels/contrast -> vibrance -> crop around the muggu -> resize -> sharpen. */

const Enhance = (() => {

  async function loadBitmap(file){
    // createImageBitmap honours EXIF rotation on modern Android/iOS/desktop browsers
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) {
      const img = new Image(); img.src = URL.createObjectURL(file); await img.decode(); return img;
    }
  }
  const W = b => b.width || b.naturalWidth, H = b => b.height || b.naturalHeight;

  function canvasOf(src, w, h){
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, w, h); return c;
  }

  /* ---- 1. Measure: white balance gains, black/white points ---- */
  function measure(src){
    const s = 256 / Math.max(W(src), H(src));
    const c = canvasOf(src, Math.max(1, Math.round(W(src)*s)), Math.max(1, Math.round(H(src)*s)));
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    const hist = new Uint32Array(256); let rs=0, gs=0, bs=0, n=0, sat=0;
    for (let i=0;i<d.length;i+=4){
      const r=d[i], g=d[i+1], b=d[i+2], L=(r*0.299+g*0.587+b*0.114)|0;
      hist[L]++;
      const mx=Math.max(r,g,b), mn=Math.min(r,g,b);
      sat += mx ? (mx-mn)/mx : 0;
      if (L>40 && L<220 && (mx-mn) < 60){ rs+=r; gs+=g; bs+=b; n++; }   // near-neutral mid-tones only
    }
    const total = d.length/4;
    const pct = p => { let acc=0; for (let v=0; v<256; v++){ acc+=hist[v]; if (acc >= total*p) return v; } return 255; };
    let gr=1, gg=1, gb=1;
    if (n > total*0.05){
      const avg=(rs+gs+bs)/(3*n);
      const clamp = v => Math.min(1.15, Math.max(0.88, v));
      gr=clamp(avg/(rs/n)); gg=clamp(avg/(gs/n)); gb=clamp(avg/(bs/n));
      // only partially correct, to keep the natural feel of the floor
      gr=1+(gr-1)*0.6; gg=1+(gg-1)*0.6; gb=1+(gb-1)*0.6;
    }
    const black = Math.min(pct(0.01), 40), white = Math.max(pct(0.995), 170);
    return { gr, gg, gb, black, white, avgSat: sat/total };
  }

  /* ---- 2. Find the muggu: where the bright lines / colours are ---- */
  function findSubject(src){
    const s = 220 / Math.max(W(src), H(src));
    const w = Math.max(8, Math.round(W(src)*s)), h = Math.max(8, Math.round(H(src)*s));
    const d = canvasOf(src, w, h).getContext("2d").getImageData(0, 0, w, h).data;
    const L = new Float32Array(w*h), S = new Float32Array(w*h);
    for (let i=0,p=0;p<w*h;i+=4,p++){
      const r=d[i],g=d[i+1],b=d[i+2], mx=Math.max(r,g,b), mn=Math.min(r,g,b);
      L[p]=(r*0.299+g*0.587+b*0.114)/255; S[p]= mx>80 ? (mx-mn)/mx : 0;
    }
    // integral image for a fast local mean
    const I = new Float64Array((w+1)*(h+1)), B = new Float64Array((w+1)*(h+1));
    for (let y=0;y<h;y++){ let row=0, rb=0; for (let x=0;x<w;x++){ const v=L[y*w+x]; row+=v; rb+= v>0.55 ? 1 : 0;
      I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+row; B[(y+1)*(w+1)+x+1]=B[y*(w+1)+x+1]+rb; } }
    const R = Math.max(3, Math.round(Math.min(w,h)/18));
    const score = new Float32Array(w*h);
    for (let y=0;y<h;y++) for (let x=0;x<w;x++){
      const x0=Math.max(0,x-R), y0=Math.max(0,y-R), x1=Math.min(w,x+R+1), y1=Math.min(h,y+R+1);
      const area=(x1-x0)*(y1-y0);
      const mean=(I[y1*(w+1)+x1]-I[y0*(w+1)+x1]-I[y1*(w+1)+x0]+I[y0*(w+1)+x0])/area;
      const brightFrac=(B[y1*(w+1)+x1]-B[y0*(w+1)+x1]-B[y1*(w+1)+x0]+B[y0*(w+1)+x0])/area;
      const p=y*w+x;
      if (brightFrac > 0.4) { score[p]=0; continue; }   // big bright areas (walls, glare) are not muggu strokes
      // thin bright strokes stand out from their surroundings; coloured powder counts too
      const v = Math.max(0, L[p]-mean-0.16) + (S[p]>0.45 && L[p]>0.3 ? 0.15 : 0);
      score[p] = v*v;   // squared: strong strokes count, granite speckle barely does
    }
    const col = new Float64Array(w), row = new Float64Array(h); let tot=0;
    for (let y=0;y<h;y++) for (let x=0;x<w;x++){ const v=score[y*w+x]; col[x]+=v; row[y]+=v; tot+=v; }
    if (tot <= 0) return null;
    const span = (arr, lo, hi) => { let acc=0, a=0, b=arr.length-1;
      for (let i=0;i<arr.length;i++){ acc+=arr[i]; if (acc>=tot*lo){ a=i; break; } }
      acc=0; for (let i=arr.length-1;i>=0;i--){ acc+=arr[i]; if (acc>=tot*(1-hi)){ b=i; break; } }
      return [a,b]; };
    const [x0,x1]=span(col,0.04,0.96), [y0,y1]=span(row,0.04,0.96);
    // integral of the score map, used to slide the crop to where most strokes are
    const SI = new Float64Array((w+1)*(h+1));
    for (let y=0;y<h;y++){ let r=0; for (let x=0;x<w;x++){ r+=score[y*w+x]; SI[(y+1)*(w+1)+x+1]=SI[y*(w+1)+x+1]+r; } }
    let mx=0,my=0; for (let y=0;y<h;y++) for (let x=0;x<w;x++){ const v=score[y*w+x]; mx+=v*x; my+=v*y; }
    return { x:x0/w, y:y0/h, w:(x1-x0+1)/w, h:(y1-y0+1)/h, SI, sw:w, sh:h, cx:mx/tot/w, cy:my/tot/h };
  }

  /* ---- 3. Choose a crop rectangle with the requested aspect ratio ---- */
  function cropRect(iw, ih, subject, aspect){
    if (!aspect) return { x:0, y:0, w:iw, h:ih };
    let cx=iw/2, cy=ih/2, need = 0;
    if (subject){
      cx=subject.cx*iw; cy=subject.cy*ih;
      const pad=1.18; const sw=subject.w*iw*pad, sh=subject.h*ih*pad;
      need = Math.max(sw, sh*aspect);                // crop width that fits the muggu
    }
    const maxW = Math.min(iw, ih*aspect);
    const cw = subject ? Math.min(maxW, Math.max(need, maxW*0.55)) : maxW;
    const ch = cw/aspect;
    let x = Math.min(Math.max(0, cx-cw/2), iw-cw), y = Math.min(Math.max(0, cy-ch/2), ih-ch);
    if (subject && subject.SI){
      // slide the crop to the position that captures the most muggu strokes
      const { SI, sw, sh } = subject, fx = sw/iw, fy = sh/ih;
      const bw = Math.round(cw*fx), bh = Math.round(ch*fy);
      const sum = (a,b) => SI[(b+bh)*(sw+1)+a+bw]-SI[b*(sw+1)+a+bw]-SI[(b+bh)*(sw+1)+a]+SI[b*(sw+1)+a];
      let best=0;
      for (let b=0; b+bh<=sh; b++) for (let a=0; a+bw<=sw; a++) best=Math.max(best, sum(a,b));
      // among crops that capture ~all strokes, pick the one best centred on the muggu (leaves breathing room)
      const sx=cx*fx, sy=cy*fy; let bd=Infinity, bx=0, by=0;
      for (let b=0; b+bh<=sh; b++) for (let a=0; a+bw<=sw; a++){
        if (sum(a,b) < best*0.97) continue;
        const dd=Math.hypot(a+bw/2-sx, b+bh/2-sy); if (dd<bd){ bd=dd; bx=a; by=b; }
      }
      x = Math.min(bx/fx, iw-cw); y = Math.min(by/fy, ih-ch);
    }
    return { x, y, w:cw, h:ch };
  }

  /* ---- 4. Pixel adjustments + sharpen ---- */
  function adjust(c, m, strength){
    const x = c.getContext("2d", { willReadFrequently:true });
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    const lut = new Uint8ClampedArray(256);
    const bp = m.black*strength, wp = 255-(255-m.white)*strength, range=Math.max(1, wp-bp);
    for (let v=0; v<256; v++){
      let t = Math.min(1, Math.max(0, (v-bp)/range));
      const sc = t*t*(3-2*t);                          // gentle S-curve for pop
      t = t + (sc-t)*0.35*strength;
      lut[v] = Math.round(t*255);
    }
    const vib = m.avgSat > 0.25 ? 0.18*strength : 0.10*strength;
    const gr=1+(m.gr-1)*strength, gg=1+(m.gg-1)*strength, gb=1+(m.gb-1)*strength;
    for (let i=0;i<d.length;i+=4){
      let r=lut[Math.min(255, d[i]*gr|0)], g=lut[Math.min(255, d[i+1]*gg|0)], b=lut[Math.min(255, d[i+2]*gb|0)];
      const mx=Math.max(r,g,b), mn=Math.min(r,g,b), s = mx ? (mx-mn)/mx : 0;
      const k = 1 + vib*(1-s);                          // vibrance: boost dull colours more
      const avg=(r+g+b)/3;
      d[i]=avg+(r-avg)*k; d[i+1]=avg+(g-avg)*k; d[i+2]=avg+(b-avg)*k;
    }
    // unsharp mask (3x3) to crisp up the lines
    const amt = 0.55*strength;
    if (amt > 0){
      const w=c.width, h=c.height, src=new Uint8ClampedArray(d);
      for (let y=1;y<h-1;y++) for (let xx=1;xx<w-1;xx++){
        const i=(y*w+xx)*4;
        for (let ch=0; ch<3; ch++){
          const blur=(src[i-4+ch]+src[i+4+ch]+src[i-w*4+ch]+src[i+w*4+ch]+src[i+ch]*4)/8;
          d[i+ch]=src[i+ch]+(src[i+ch]-blur)*amt*2;
        }
      }
    }
    x.putImageData(img, 0, 0);
  }

  /* Public: returns { canvas, blob, b64Small, style } */
  /* The whole photo is always kept (no cropping).
     Instagram only accepts shapes between 4:5 (portrait) and 1.91:1 (landscape). A photo outside that range
     (most phone photos are 3:4) is placed on a 4:5 canvas and the small gaps are filled with a soft blurred
     copy of the same photo. */
  async function process(file, opts){
    const { strength = 1, bitmap } = opts || {};
    const src = bitmap || await loadBitmap(file);
    const iw=W(src), ih=H(src), r = iw/ih;
    const m = measure(src);
    const fr = Math.min(1.91, Math.max(0.8, r));             // final shape Instagram will accept
    const outW = 1080, outH = Math.round(outW/fr);
    let pw, ph;                                               // size of the photo inside the frame
    if (r < fr){ ph = outH; pw = Math.round(ph*r); } else { pw = outW; ph = Math.round(pw/r); }

    const photo = document.createElement("canvas"); photo.width=pw; photo.height=ph;
    const px = photo.getContext("2d", { willReadFrequently:true }); px.imageSmoothingQuality="high";
    px.drawImage(src, 0, 0, pw, ph);
    if (strength > 0) adjust(photo, m, strength);

    const c = document.createElement("canvas"); c.width=outW; c.height=outH;
    const x = c.getContext("2d"); x.imageSmoothingQuality="high";
    if (pw < outW || ph < outH){
      // soft background: shrink the photo to a few pixels (cover), then scale up in two steps = blur that works on every phone
      const tw = 24, th = Math.max(1, Math.round(24*outH/outW));
      const t = document.createElement("canvas"); t.width=tw; t.height=th;
      const s = Math.max(tw/pw, th/ph);
      t.getContext("2d").drawImage(photo, (tw-pw*s)/2, (th-ph*s)/2, pw*s, ph*s);
      const t2 = canvasOf(t, tw*6, th*6);
      x.drawImage(t2, 0, 0, outW, outH);
      x.fillStyle = "rgba(0,0,0,0.25)"; x.fillRect(0, 0, outW, outH);
    }
    x.drawImage(photo, Math.round((outW-pw)/2), Math.round((outH-ph)/2));
    return { canvas:c, style: m.avgSat > 0.22 ? "colorful" : "line", bitmap: src };
  }

  async function toFile(canvas, name){
    const blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", 0.92));
    return new File([blob], name, { type:"image/jpeg" });
  }
  function smallB64(canvas){
    const s = Math.min(1, 768/Math.max(canvas.width, canvas.height));
    const c = canvasOf(canvas, Math.round(canvas.width*s), Math.round(canvas.height*s));
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
  }
  return { loadBitmap, process, toFile, smallB64, _findSubject: findSubject };
})();
