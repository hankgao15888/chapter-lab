// Normalised curves, drawn from the equations rather than scanned notebook images.
const {sin, cos, PI, exp} = Math;
const plots = {
  phase: ['t / T', '1', [['位移 x / A', x=>cos(2*PI*x)], ['速度 v / (ωA)', x=>-sin(2*PI*x)], ['加速度 a / (ω²A)', x=>-cos(2*PI*x)]]],
  energy: ['x / A', '1', [['动能 / 总能量',x=>1-(2*x-1)**2], ['势能 / 总能量',x=>(2*x-1)**2]], '−1'],
  gravity: ['r / R', '4', [['球外场强大小 g / g₀',x=>1/(1+3*x)**2], ['引力势 V / |V₀|',x=>-1/(1+3*x)]], '1'],
  store: ['V / V₀', '1', [['电荷量 Q / Q₀',x=>x]]],
  charge: ['t / RC','4',[['充电电压 / 电源电压',x=>1-exp(-4*x)],['放电电压 / 初始电压',x=>exp(-4*x)]]],
  half: ['t / T½','4',[['剩余母核比例',x=>2**(-4*x)],['已衰变比例',x=>1-2**(-4*x)]]],
  emf: ['t / T','1',[['磁通链 / 峰值',x=>cos(2*PI*x)],['感应电动势 / 峰值',x=>sin(2*PI*x)]]],
};
export function chart(id) {
  if (!plots[id]) return '';
  const [axis, end, series, start='0'] = plots[id];
  const colors = ['#116659','#ba5318','#564590'];
  const bipolar = ['phase','emf','gravity'].includes(id);
  const baseline = bipolar ? 74 : 134;
  const h = baseline - 14;
  const curves = series.map(([,f],j)=>{
    const points = Array.from({length:121},(_,i)=>`${38+2.5*i},${(baseline-h*f(i/120)).toFixed(2)}`).join(' ');
    return `<polyline fill="none" stroke="${colors[j]}" stroke-width="2.3" stroke-dasharray="${['none','6 2','2 2'][j]}" points="${points}"/>`;
  });
  const ticks = Array.from({length:5},(_,i)=>{
    const x = 38 + 75*i;
    const label = Number(start.replace('−','-')) + (Number(end)-Number(start.replace('−','-')))*i/4;
    return `<path d="M${x} 14V134" stroke="#e2e7de"/><text x="${x}" y="149" text-anchor="middle">${label}</text>`;
  });
  return `<figure class="p3-plot">
    <svg role="img" aria-label="${series.map(([s])=>s).join('、')} 随 ${axis} 变化" viewBox="0 0 360 170" fill="#48605d" font-size="11">
    ${ticks.join('')}<path stroke="#758b86" fill="none" d="M38 14H338 M38 134H338 M38 14V134 M38 ${baseline}H338"/>
    <text x="22" y="18">1</text><text x="22" y="${baseline+3}">0</text>
    ${bipolar?'<text x="15" y="137">−1</text>':''}
    <text x="188" y="165" text-anchor="middle">${axis}</text>${curves.join('')}</svg>
    <figcaption>${series.map(([label],i)=>`<span style="color:${colors[i]}">${['━','┅','┈'][i]} ${label}</span>`).join('')}</figcaption>
  </figure>`;
}
