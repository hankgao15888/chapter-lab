const green='#15644e', orange='#bd511c', blue='#52628d';
export function chart(id) {
  if (!['modulus','inverse','phase','iter','mid','simpson','tangent','vdist'].includes(id)) return '';
  const bounds={
    modulus:[-1.6,4.6,-1.4,3], inverse:[-.5,4.8,-.5,4.8], phase:[-0.7,7,-1.5,1.5],
    iter:[0,1.16,0,1.16], mid:[-.1,1.12,-.25,1.35], simpson:[-.1,1.12,-.25,1.35],
    tangent:[-1,3.5,-1.6,6.5], vdist:[-1,8,-.8,4.7]
  }[id];
  const [x0,x1,y0,y1]=bounds;
  const X=x=>18+404*(x-x0)/(x1-x0);
  const Y=y=>232-218*(y-y0)/(y1-y0);
  const point=(x,y)=>X(x).toFixed(2)+','+Y(y).toFixed(2);
  let caption, svg='';
  const path=(pts,c,fill='none',width=2)=>{svg+='<polyline stroke-width="'+width+'" fill="'+fill+'" stroke="'+c+'" points="'+pts.map(p=>point(...p)).join(' ')+'"/>';};
  function plot(f,left,right,c=green){
    path(Array.from({length:161},(_,j)=>{const x=left+(right-left)*j/160;return [x,f(x)];}),c);
  }
  const label=(x,y,s)=>{svg+='<text x="'+X(x)+'" y="'+Y(y)+'">'+s+'</text>';};
  const dot=(x,y)=>{svg+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="3.6" fill="'+orange+'"/>';};
  path([[x0,0],[x1,0]],'#99afa7','none',1);
  path([[0,y0],[0,y1]],'#99afa7','none',1);
  if(id==='modulus'){
    caption='y = 2 − |x² − 3x| 的折点与四个零点';
    plot(x=>2-Math.abs(x*x-3*x),-.85,3.85);
    for(const x of [0,3])dot(x,2);
    for(const x of [(3-Math.sqrt(17))/2,1,2,(3+Math.sqrt(17))/2])dot(x,0);
    label(.1,2.23,'(0, 2)');label(3.06,2.23,'(3, 2)');label(1,-.75,'(1.5, −0.25)');
  }else if(id==='inverse'){
    caption='绿色 y = x²（x ≥ 0）与橙色 y = √x 关于 y = x 对称';
    plot(x=>x,0,4.55,blue);plot(x=>x*x,0,2.1);plot(Math.sqrt,0,4.41,orange);
    dot(2,4);dot(4,2);label(1.1,4.1,'(2, 4)');label(3.8,1.55,'(4, 2)');
  }else if(id==='phase'){
    caption='绿色 cos(x − π/4) 的峰值比橙色 cos x 向右移 π/4';
    plot(Math.cos,0,2*Math.PI,orange);plot(x=>Math.cos(x-Math.PI/4),0,2*Math.PI);
    dot(Math.PI/4,1);label(.55,1.18,'π/4');label(6.25,-.24,'2π');
  }else if(id==='iter'){
    caption='示例 g(x) = 0.9 − 0.6x。由 x₁ 竖直到绿色直线，再水平到 y = x';
    const g=x=>.9-.6*x;
    plot(x=>x,0,1.1,blue);plot(g,0,1.1);
    let x=.12;const pts=[[x,0]];
    for(let i=0;i<7;i++){const y=g(x);pts.push([x,y],[y,y]);x=y;}
    path(pts,orange);label(.08,-.08,'x₁');label(.94,1.09,'y = x');dot(.5625,.5625);
  }else if(id==='mid'||id==='simpson'){
    const mid=id==='mid',f=x=>1-x*x*.85;
    caption=mid?'四段取四个中点，矩形高度取中点函数值':'四段取五个纵坐标。图中数值为各点的权重';
    for(let i=0;i<(mid?4:5);i++){
      const x=i/4,u=mid?x+1/8:x,v=f(u);
      if(mid)path([[x,0],[x,v],[x+.25,v],[x+.25,0]],'#87b29f','#e0f2e8',1.3);
      else {path([[x,0],[x,v]],blue);label(x-.015,-.14,[1,4,2,4,1][i]);}
      dot(u,v);
    }
    plot(f,0,1);
  }else if(id==='tangent'){
    caption='绿色抛物线 y = x²，橙色为切线，蓝色为法线';
    plot(x=>x*x,-1,2.45);plot(x=>2*x-1,-.25,3.45,orange);plot(x=>1.5-x/2,-1,3.4,blue);
    dot(1,1);label(.36,1.95,'(1, 1)');
  }else{
    caption='H 为垂足，PH 的长度就是点 P 到直线 AB 的最短距离';
    const h=[3,1.5],p=[2,3.5];
    path([[0,0],[7,3.5]],green);path([p,h],orange);
    path([[2.85,1.8],[3.15,1.95],[3.3,1.65]],blue,'none',1.3);
    dot(...p);dot(...h);label(1.9,3.8,'P');label(3,1,'H');label(.5,.65,'A');label(6.8,3.8,'B');
  }
  return '<figure class="p3-plot"><svg viewBox="0 0 440 264" role="img" aria-label="'+caption+'" font-size="15" fill="#1a493f">'+svg+'</svg><figcaption>'+caption+'</figcaption></figure>';
}
