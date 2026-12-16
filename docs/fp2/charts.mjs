// All positions are calculated in the same coordinate system as the worked examples.
const green = '#136855', orange = '#b7521e';
export function chart(id) {
  if (!['complex','polar','area','hyp','ihyp','arc','trans'].includes(id)) return '';
  let caption, xName='x', yName='y', shapes='';
  const point = (x,y) => [220+44*x,126-44*y].map(v=>v.toFixed(2)).join(',');
  const line = (a,b,stroke=green) => shapes+='<polyline points="'+point(...a)+' '+point(...b)+'" stroke="'+stroke+'" stroke-width="2" fill="none"/>';
  const dot = (x,y) => shapes+='<circle cx="'+(220+44*x)+'" cy="'+(126-44*y)+'" r="4.2" fill="'+orange+'"/>';
  const curve = (f,start,end,color=green,fill='none') => {
    const pts=Array.from({length:161},(_,i)=>point(...f(start+(end-start)*i/160)));
    shapes+='<polyline fill="'+fill+'" stroke="'+color+'" stroke-width="2.4" points="'+pts.join(' ')+'"/>';
  };
  const text = (x,y,s) => shapes+='<text x="'+(220+44*x)+'" y="'+(126-44*y)+'">'+s+'</text>';
  const pi=Math.PI;
  if(id==='complex'){
    caption='z³ = 8i 的三个根，模为 2，相邻辐角相差 120°';
    xName='Re'; yName='Im';
    const f=t=>[2*Math.cos(t),2*Math.sin(t)];
    curve(f,0,2*pi,'#97bbae');
    for(let k=0;k<3;k++){const p=f(pi/6+2*k*pi/3);line([0,0],p);dot(...p)}
    text(1.92,1,'π/6');text(-2.8,1,'5π/6');text(.2,-2.25,'−π/2');
  }else if(id==='polar'||id==='area'){
    caption=id==='area'?'从 0 到 π 恰好扫完整圆，阴影为 0 到 π/4 的积分区域':'r = 2 sin θ 的圆心在 (0, 1)，极点在圆上';
    const f=t=>[Math.sin(2*t),1-Math.cos(2*t)];
    if(id==='area')curve(f,0,pi/4,orange,'#f9e2ce');
    curve(f,0,pi);line([0,0],[1,1],orange);dot(0,1);text(-1.05,1.08,'(0, 1)');text(1.12,1,'θ = π/4');text(-.4,-.4,'O');
  }else if(id==='hyp'){
    caption='绿色为 cosh x，橙色为 sinh x。前者是偶函数，后者是奇函数';
    curve(x=>[x,Math.cosh(x)],-1.55,1.55);curve(x=>[x,Math.sinh(x)],-1.6,1.6,orange);dot(0,1);text(.1,.6,'1');
  }else if(id==='ihyp'){
    caption='绿色为 arsinh x，橙色为 arcosh x，后者从 (1, 0) 开始';
    curve(x=>[x,Math.asinh(x)],-4.3,4.3);curve(t=>[Math.cosh(t),t],0,2.12,orange);dot(1,0);text(1.08,-.44,'(1, 0)');
  }else if(id==='arc'){
    caption='x = t²，y = 2t。橙色折线将弧段放大理解为小直角三角形';
    curve(t=>[t*t,2*t],0,1.31);
    line([.36,1.2],[1.21,1.2],orange);line([1.21,1.2],[1.21,2.2],orange);
    text(.54,.74,'Δx');text(1.4,1.55,'Δy');dot(.36,1.2);dot(1.21,2.2);
  }else{
    caption='在 xy 平面中，交换两个坐标等价于关于直线 y = x 反射';
    line([-2.5,-2.5],[2.5,2.5]);line([1,2],[2,1],orange);dot(1,2);dot(2,1);
    text(.05,2.27,'(1, 2)');text(2.25,.82,'(2, 1)');text(-3,-1.55,'y = x');
  }
  return '<figure class="p3-plot"><svg viewBox="0 0 440 252" role="img" aria-label="'+caption+'" fill="#26493c" font-size="15"><path d="M15 126H425 M220 8V244" stroke="#9cb1aa"/><text x="408" y="118">'+xName+'</text><text x="228" y="18">'+yName+'</text>'+shapes+'</svg><figcaption>'+caption+'</figcaption></figure>';
}
