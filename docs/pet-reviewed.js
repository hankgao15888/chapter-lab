(function(root){
 'use strict';
 // Commit only reviewed, original explanations of exact public catalog questions.
 // No student submission or generated answer can write to this index.
 const rows=new Map([
  ['oxford-aqa-international-physics-2025-06-PH01-Q1',{
   approach:'区分卸载后的永久形变，以及材料在断裂前发生多少塑性形变。',
   solution:'01.1 先考虑卸去外力：如果卸载后仍有形变，这部分就是塑性形变。\n01.2 对脆性材料，达到断裂条件时材料会破坏，破坏前只有很少或没有塑性形变。脆性材料在断裂前仍可以发生弹性形变。',
   explanations:[
    {part:'01.1',english:'After unloading, the material retains some deformation: its original shape is not fully recovered.',reason:'撤去作用力后，如果还有残余形变，就说明材料发生了永久形变。'},
    {part:'01.2',english:'A brittle material fractures after undergoing little or no plastic deformation.',reason:'判断脆性看的是断裂前的塑性形变大小，不能把可能存在的弹性形变也算进去。'}
   ],knowledge:['弹性形变与塑性形变','脆性断裂']
  }],
  ['oxford-aqa-international-physics-2025-06-PH01-Q2',{
   approach:'同时检查合力和力的作用线。',
   solution:'两力大小相等、方向相反，因此彼此平行，合力为零。作用线还必须不同，中间有非零的垂直距离 d。取其中一条作用线上的点为参考点，另一力产生转矩，大小为 Fd，因此这两个力构成力偶。',
   explanations:[{part:'02',english:'The forces have equal magnitudes and opposite directions, with a non-zero perpendicular separation between their lines of action.',reason:'等大反向保证平动合力为零；作用线分开，才能保留非零转矩。'}],
   knowledge:['力偶的两个条件','力偶矩 M = Fd']
  }],
  ['oxford-aqa-international-physics-2025-06-PH01-Q4',{
   approach:'分别识别自由中子的 β⁻ 衰变，以及粒子与反粒子相遇的湮灭。',
   solution:'04.1 自由中子发生 β⁻ 衰变，产物是质子、电子和电子反中微子。电荷检验：初态为 0，末态为 (+1) + (−1) + 0 = 0。\n04.2 中子和反中子可以发生湮灭，能量会由生成的粒子带走。按本题评分点，指出会释放 γ 光子。',
   explanations:[
    {part:'04.1',english:'A proton, an electron and an electron antineutrino are produced.',reason:'β⁻ 衰变中，核子转变产生质子和电子，另有一个电子反中微子。'},
    {part:'04.2',english:'The neutron and antineutron annihilate, releasing gamma photons.',reason:'中子与反中子是粒子和反粒子。作答要写清发生湮灭，并写出释放 γ 光子这一评分点。'}
   ],knowledge:['自由中子的 β⁻ 衰变','粒子和反粒子湮灭']
  }],
  ['oxford-aqa-international-mathematics-2025-06-P1-Q2',{
   approach:'先配方读出顶点，再利用两个抛物线形状相同判断平移。',
   solution:'(a) 提取二次项和一次项的公因数：3x² + 24x + 54 = 3(x² + 8x) + 54。\n因为 x² + 8x = (x + 4)² − 16，所以原式 = 3(x + 4)² − 48 + 54 = 3(x + 4)² + 6。\n(b) 二次项系数为 3 > 0，故开口向上。令平方项为零，顶点为 (−4, 6)，对称轴是 x = −4。令 x = 0，得 y = 54，标出 (0, 54)。按对称轴还可标出 (−8, 54)。最小值 6 > 0，所以没有 x 轴截点。\n(c) D 的顶点为 (5, 6)，二次项系数仍是 3。两个顶点在同一高度，横坐标相差 5 − (−4) = 9，所以把 C 向右平移 9 个单位即可。',
   explanations:[{part:'2(c)',english:'Translate the curve by the vector (9, 0).',reason:'二次项系数相同，曲线形状相同。顶点从 (−4, 6) 移至 (5, 6)，只需要向右平移 9 个单位。'}],
   knowledge:['二次式配方','二次函数的顶点与轴截距','平移向量']
  }]
 ]);
 function get(question){return !question?.localPDF&&!question?.withdrawn?rows.get(question?.id):undefined;}
 const api={get,ids:()=>Array.from(rows.keys())};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabPetReviewed=api;
})(globalThis);
