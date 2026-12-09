const tutor = 'https://thealevelphysicstutor.com/past-papers/oxford-aqa/as-level/unit-3-ph03/';
const archive = 'https://dynamicpapers.com/paper/2026/11/';
const papers = {
  jan19: ['2019 年 1 月', tutor + 'january-2019/question-paper/'],
  jan20: ['2020 年 1 月', archive + '2020-unit3-2020-01-PH03-qp/'],
  jan21: ['2021 年 1 月', tutor + 'january-2021/question-paper/'],
  jan22: ['2022 年 1 月', tutor + 'january-2022/question-paper/'],
  jun22: ['2022 年 6 月', tutor + 'june-2022/mark-scheme/'],
  jun23: ['2023 年 6 月', archive + '2023-unit3-2023-06-PH03-qp/'],
  jan24: ['2024 年 1 月', tutor + 'january-2024/question-paper/'],
  jun24: ['2024 年 6 月', tutor + 'june-2024/mark-scheme/'],
  jun24Paper: ['2024 年 6 月', archive + '2024-unit3-2024-06-PH03-qp/'],
  jan25: ['2025 年 1 月', archive + '2025-unit3-2025-01-PH03-ms/'],
  jun25: ['2025 年 6 月', tutor + 'june-2025/mark-scheme/'],
  jun26: ['2026 年 6 月', archive + '2026-unit3-2026-06-PH03-ms/'],
};

function reference(paper, question) {
  const [session, url] = papers[paper];
  return {label: `${session} ${question}`, url};
}

export const physicsP3 = {
  id: 'ph03',
  label: 'PH03',
  title: '场及其效应',
  course: 'OxfordAQA International A-level Physics (9630) · A2',
  groups: [
    {
      title: '历年直接考过的定义、条件和定律',
      entries: [
        {
          term: '简谐运动的条件', english: 'Conditions for simple harmonic motion (SHM)',
          answer: 'The acceleration is directly proportional to the displacement from equilibrium and is always directed towards equilibrium.',
          note: 'a = −ω²x。两点都要写：与离开平衡位置的位移成正比，方向指向平衡位置。',
          references: [reference('jan22', 'Q1.5'), reference('jun23', 'Q2.1')],
        },
        {
          term: '引力势', english: 'Gravitational potential',
          answer: 'The gravitational potential at a point is the work done per unit mass by an external agent in moving a small test mass from infinity to that point, without changing its kinetic energy.',
          note: '写清「每单位质量」和「从无穷远到该点」。V = −GM/r，单位 J·kg⁻¹。',
          references: [reference('jan21', 'Q1.1'), reference('jun25', 'Q4.1')],
        },
        {
          term: '绝对电势', english: 'Absolute electric potential',
          answer: 'The electric potential at a point is the work done per unit positive charge by an external agent in moving a small positive test charge from infinity to that point, without changing its kinetic energy.',
          note: '以无穷远的电势为零。单位 V = J·C⁻¹。正点电荷的电势为正，负点电荷的电势为负。',
          references: [reference('jan19', 'Q4.2–4.3'), reference('jun26', 'Q11')],
        },
        {
          term: '电容与法拉', english: 'Capacitance and the farad',
          answer: 'Capacitance is the magnitude of the charge on either plate divided by the potential difference between the plates.',
          note: 'C = Q/V，1 F = 1 C/V。37 mF 表示两极板间每有 1 V 电势差，每块板所带电荷的大小为 37 mC。',
          references: [reference('jun22', 'Q5.1')],
        },
        {
          term: '活度与贝可勒尔', english: 'Activity and the becquerel',
          answer: 'Activity is the number of nuclei decaying per unit time.',
          note: '1 Bq 表示平均每秒发生一次核衰变。评分标准要求写 nuclei。',
          references: [reference('jun22', 'Q3.1'), reference('jun23', 'Q5.1')],
        },
        {
          term: '衰变常数', english: 'Decay constant',
          answer: 'The decay constant is the probability per unit time that a particular undecayed nucleus will decay.',
          note: 'λ 的单位 s⁻¹。λ = A/N，N 指仍未衰变的核数。活度指整个样品的衰变速率。',
          references: [reference('jun26', 'Q1.2')],
        },
        {
          term: '特斯拉', english: 'Tesla',
          answer: 'One tesla is the flux density when one weber of magnetic flux passes through an area of one square metre perpendicular to the field.',
          note: '1 T = 1 Wb·m⁻² = 1 N·A⁻¹·m⁻¹。面积的法线必须与磁场平行。',
          references: [reference('jan25', 'Q6.1')],
        },
        {
          term: '法拉第电磁感应定律', english: 'Faraday’s law of electromagnetic induction',
          answer: 'The magnitude of the induced emf equals the rate of change of magnetic flux linkage.',
          note: '关键词是磁通链的「变化率」。线圈转动时，有效面积会变，即使磁场本身保持恒定也能产生感应电动势。',
          references: [reference('jan24', 'Q6.1、Q6.4'), reference('jun24', 'Q6.2'), reference('jun26', 'Q21')],
        },
      ],
    },
    {
      title: '历年考过的应用 · 圆周运动、简谐运动和引力',
      entries: [
        {
          term: '角速度、线速度与周期', english: 'Angular speed, tangential speed and period',
          answer: 'Angular speed is the angle turned through per unit time. The period is the time for one complete revolution.',
          note: '角度用弧度，ω = 2π/T，v = rω。ω 的单位 rad·s⁻¹。',
          references: [reference('jun26', 'Q2.3')],
        },
        {
          term: '向心加速度与向心力', english: 'Centripetal acceleration and force',
          answer: 'Centripetal acceleration points towards the centre of the circular path. The centripetal force is the inward resultant force that produces that acceleration.',
          note: 'a = v²/r = rω²，F = ma。先找提供向心力的真实力或其分量。',
          references: [reference('jun25', 'Q3.1–3.4'), reference('jun26', 'Q2.3–2.4')],
        },
        {
          term: '简谐运动的振幅、速度与加速度', english: 'Amplitude, speed and acceleration in SHM',
          answer: 'Amplitude is the maximum displacement from equilibrium. In SHM, speed is greatest at equilibrium, while the magnitude of acceleration is greatest at the extremes.',
          note: 'vₘₐₓ = ωA，|a|ₘₐₓ = ω²A，任意位置速率为 ω√(A² − x²)。判断速度方向时结合题图。',
          references: [reference('jun23', 'Q2.4–2.6'), reference('jun26', 'Q3.1–3.4')],
        },
        {
          term: '简谐运动的能量', english: 'Energy in simple harmonic motion',
          answer: 'In undamped SHM, kinetic and potential energy are exchanged while the total mechanical energy stays constant.',
          note: '经过平衡位置时动能最大，到达两端时动能为零。对弹簧振子，总能量 = ½kA²。',
          references: [reference('jan21', 'Q2.4'), reference('jun24', 'Q2.1–2.2')],
        },
        {
          term: '单摆与弹簧振子的周期', english: 'Periods of a simple pendulum and a mass–spring system',
          answer: 'The period is the time for one complete oscillation. For small pendulum oscillations it depends on the length and gravitational field strength. For a mass–spring system it depends on the oscillating mass and spring stiffness.',
          note: '小角度单摆 T = 2π√(L/g)，L 从悬点量到摆球质心。弹簧振子 T = 2π√(m/k)。从一端走到另一端只经过半个周期。',
          references: [reference('jan21', 'Q2.2'), reference('jun25', 'Q7.4')],
        },
        {
          term: '引力场强与势的梯度', english: 'Gravitational field strength and potential gradient',
          answer: 'Gravitational field strength is the gravitational force per unit mass on a small test mass. The field points in the direction in which gravitational potential decreases.',
          note: 'g 的单位 N·kg⁻¹，也可写 m·s⁻²。径向分量 gᵣ = −dV/dr；点质量产生的场强大小为 GM/r²。',
          references: [reference('jun24', 'Q3.3'), reference('jun25', 'Q4.3'), reference('jun26', 'Q8')],
        },
        {
          term: '引力势能与轨道总能量', english: 'Gravitational potential energy and total orbital energy',
          answer: 'Gravitational potential energy is the mass multiplied by the gravitational potential. Total orbital energy is the sum of kinetic and gravitational potential energy.',
          note: '以无穷远为零时，U = −GMm/r。圆轨道的总能量是 −GMm/(2r)。轨道半径变大时，总能量升高，动能降低。',
          references: [reference('jun23', 'Q3.3'), reference('jun26', 'Q4.2–4.3')],
        },
        {
          term: '轨道速度、周期与轨道半径', english: 'Orbital speed, period and orbital radius',
          answer: 'For a circular orbit, gravity provides the centripetal force. The orbital radius is measured from the centre of the body being orbited.',
          note: 'v² = GM/r，T² = 4π²r³/(GM)。题目给距表面高度 h 时，先用 r = R + h。',
          references: [reference('jun23', 'Q3.1–3.2'), reference('jun26', 'Q4.1')],
        },
        {
          term: '地球同步轨道与地球静止轨道', english: 'Geosynchronous and geostationary orbits',
          answer: 'A geosynchronous orbit has the same period as Earth’s rotation. A geostationary satellite also moves in a circular equatorial orbit in the same direction as Earth rotates, so it stays above the same point.',
          note: '周期相同只是同步条件。静止还要求圆形轨道、位于赤道平面、由西向东。',
          references: [reference('jun23', 'Q3.1–3.4')],
        },
      ],
    },
    {
      title: '历年考过的应用 · 电场和电容器',
      entries: [
        {
          term: '库仑定律', english: 'Coulomb’s law',
          answer: 'The electrostatic force between two point charges in vacuum is proportional to the product of the magnitudes of the charges and inversely proportional to the square of their separation.',
          note: 'F = |Q₁Q₂|/(4πε₀r²)。同号相斥、异号相吸。真题里的带电球间距按球心到球心量。',
          references: [reference('jun24Paper', 'Q22')],
        },
        {
          term: '电场强度', english: 'Electric field strength',
          answer: 'Electric field strength at a point is the force per unit positive test charge placed at that point.',
          note: 'E = F/q，单位 N·C⁻¹ 或 V·m⁻¹。电场方向是正试探电荷受力的方向，多个电场用矢量相加。',
          references: [reference('jun24', 'Q4.1–4.2'), reference('jun26', 'Q5.1–5.4')],
        },
        {
          term: '匀强电场与电势梯度', english: 'Uniform electric field and electric potential gradient',
          answer: 'A uniform electric field has the same magnitude and direction at every point. The electric field component along a line is the negative potential gradient along that line.',
          note: '忽略平行板边缘效应时，板间场强大小 E = |ΔV|/d。电场指向电势降低的方向。',
          references: [reference('jun25', 'Q5.1–5.2'), reference('jun26', 'Q5.2、Q10')],
        },
        {
          term: '等势面与电场线', english: 'Equipotential surfaces and electric field lines',
          answer: 'All points on an equipotential surface have the same electric potential, so moving a charge along it requires no work against the field. Field lines meet equipotential surfaces at right angles.',
          note: '电势是标量，多个点电荷产生的电势可带正负号直接相加。',
          references: [reference('jun23', 'Q12'), reference('jun26', 'Q11')],
        },
        {
          term: '电势能与带电粒子的加速', english: 'Electric potential energy and acceleration of charges',
          answer: 'The change in electric potential energy is charge multiplied by the change in electric potential. If only the electric force does work, the kinetic energy increases by the amount of potential energy lost.',
          note: 'ΔU = qΔV，ΔEₖ = −ΔU。正电荷向低电势运动时，动能增加。',
          references: [reference('jun23', 'Q7.2–7.3'), reference('jun25', 'Q5.2–5.4')],
        },
        {
          term: '电介质与相对介电常数', english: 'Dielectric and relative permittivity',
          answer: 'A dielectric is an insulating material that can be polarised. Relative permittivity is its permittivity divided by the permittivity of free space.',
          note: '电介质完全填满板间时 C = ε₀εᵣA/d。电容器断开电源且无漏电时，Q 固定，增大 C 会使 V 降低。',
          references: [reference('jun23', 'Q6.2'), reference('jun26', 'Q6.1–6.3')],
        },
        {
          term: '电容器储能', english: 'Energy stored by a capacitor',
          answer: 'The energy stored in a capacitor is the work done to charge it. On a graph of potential difference against charge, this energy is the area under the curve.',
          note: '固定电容时 U = ½QV = ½CV² = Q²/(2C)。电压从 V₁ 变到 V₂ 时，用两个状态的储能相减。',
          references: [reference('jun23', 'Q6.3'), reference('jun26', 'Q12')],
        },
      ],
    },
    {
      title: '历年考过的应用 · 指数变化',
      entries: [
        {
          term: 'RC 时间常数', english: 'RC time constant',
          answer: 'The time constant is the time for a discharging capacitor’s charge, voltage or current magnitude to fall to 1/e of its initial value.',
          note: 'τ = RC，单位 s。放电到约 36.8% 时经过一个时间常数。从零充电时，一个时间常数后电荷达到最终值的约 63.2%。',
          references: [reference('jun25', 'Q6.3'), reference('jun26', 'Q14–15')],
        },
        {
          term: '电容器充电与放电', english: 'Capacitor charging and discharging',
          answer: 'During discharge through a fixed resistor, the charge and voltage decay exponentially. When charging from a fixed voltage source, the charge approaches its final value while the current falls towards zero.',
          note: '放电 Q = Q₀ exp(−t/RC)；从零开始充电 Q = Q∞[1 − exp(−t/RC)]。充电、放电的电流方向相反。',
          references: [reference('jun24', 'Q5.5'), reference('jun26', 'Q13、Q15')],
        },
        {
          term: '电流–时间图与剩余电荷', english: 'Current–time graphs and remaining charge',
          answer: 'The area under a current–time graph gives the charge that flows during that time interval.',
          note: '放电题中，某一时刻到完全放电之间的电流大小–时间图面积，就是该时刻仍储存的电荷。',
          references: [reference('jun24', 'Q5.1')],
        },
        {
          term: '放射性衰变的随机性与半衰期', english: 'Random decay and half-life',
          answer: 'The time at which an individual nucleus decays is unpredictable. The half-life is the time for the activity or the number of undecayed nuclei to fall to half its starting value.',
          note: 'T½ = ln 2/λ。同种核素的单个核已存活多久，不改变它在下一个半衰期内衰变的概率。',
          references: [reference('jun23', 'Q5.2'), reference('jun26', 'Q1.3、Q16')],
        },
        {
          term: '放射性指数衰减与对数图', english: 'Exponential decay and logarithmic graphs',
          answer: 'For a fixed decay constant, the activity is proportional to the number of undecayed nuclei, so both decrease exponentially with time.',
          note: 'A = λN，A = A₀ exp(−λt)。画 ln A 对 t 的图，斜率为 −λ。样品质量可先用 N = A/λ，再按摩尔质量换算。',
          references: [reference('jun23', 'Q5.3'), reference('jun25', 'Q2.1–2.2'), reference('jun26', 'Q17')],
        },
      ],
    },
    {
      title: '历年考过的应用 · 磁场、电磁感应与交流',
      entries: [
        {
          term: '磁通密度与载流导线受力', english: 'Magnetic flux density and force on a current-carrying wire',
          answer: 'Magnetic flux density can be expressed as the force per unit current per unit length on a straight wire perpendicular to the field.',
          note: '垂直时 F = BIL。用弗莱明左手定则判断方向，电流用传统电流方向。',
          references: [reference('jun23', 'Q2.2–2.3'), reference('jan25', 'Q6.2–6.3'), reference('jun26', 'Q18')],
        },
        {
          term: '运动电荷的磁力与轨迹半径', english: 'Magnetic force on a moving charge and orbital radius',
          answer: 'The magnetic force is perpendicular to the velocity and the magnetic field. It changes the direction of motion without changing the particle’s speed.',
          note: '当速度垂直于匀强磁场时，F = B|q|v，轨迹为圆，r = mv/(B|q|) = p/(B|q|)。同速、同电荷量的离子，质量越大半径越大。',
          references: [reference('jun22', 'Q6.1–6.2'), reference('jun26', 'Q7.1–7.4')],
        },
        {
          term: '速度选择器', english: 'Velocity selector',
          answer: 'A charged particle passes undeflected through crossed fields when the electric and magnetic forces are equal in magnitude and opposite in direction.',
          note: '粒子速度、电场、磁场两两垂直时，|q|E = |q|vB，所以 v = E/B。',
          references: [reference('jun23', 'Q13'), reference('jun26', 'Q7.5–7.6')],
        },
        {
          term: '回旋加速器', english: 'Cyclotron',
          answer: 'The magnetic field bends the particle into semicircular paths inside the dees. The alternating electric field increases its kinetic energy as it crosses the gap.',
          note: '间隙中的电场增加速率；盒内的磁场改变速度方向，速率保持不变。',
          references: [reference('jan20', 'Q30')],
        },
        {
          term: '磁通量与磁通链', english: 'Magnetic flux and flux linkage',
          answer: 'Magnetic flux through a surface is the normal component of magnetic flux density multiplied by the area in a uniform field. Flux linkage is the flux per turn multiplied by the number of turns if every turn links the same flux.',
          note: 'Φ = BA cos θ，磁通链 = NΦ。θ 是磁场与面积法线的夹角，Φ 的单位是 Wb。',
          references: [reference('jun24', 'Q6.1'), reference('jun26', 'Q20–21')],
        },
        {
          term: '楞次定律', english: 'Lenz’s law',
          answer: 'In a closed circuit, the induced current produces a magnetic effect that opposes the change that caused the current.',
          note: '关键词是「反抗引起感应的变化」。该定律体现能量守恒。',
          references: [reference('jan20', 'Q31')],
        },
        {
          term: '切割磁通与动生电动势', english: 'Flux cutting and motional emf',
          answer: 'When a conductor moves across a magnetic field, the magnetic force on its charge carriers can produce a potential difference between its ends.',
          note: '导线、速度、磁场三者两两垂直时，感应电动势的大小为 BLv。',
          references: [reference('jun25', 'Q1.3'), reference('jun26', 'Q20')],
        },
        {
          term: '交流有效值、峰值与平均功率', english: 'RMS, peak values and average power',
          answer: 'The RMS current is the steady direct current that would deliver the same mean power to the same resistor as the alternating current.',
          note: '对正弦交流，Iᵣₘₛ = Iₚ/√2，Vᵣₘₛ = Vₚ/√2。固定电阻的平均功率是 Iᵣₘₛ²R，瞬时峰值功率是 Iₚ²R。',
          references: [reference('jun24', 'Q6.4'), reference('jun26', 'Q19')],
        },
        {
          term: '示波器时基与纵轴灵敏度', english: 'Oscilloscope time-base and y-gain',
          answer: 'The time-base gives the time represented by each horizontal division. The y-gain gives the voltage represented by each vertical division.',
          note: '时基 = 一周期时间 ÷ 水平格数。纵轴挡位 = 所选电压差 ÷ 对应的竖直格数。峰峰值要配峰到峰的格数。',
          references: [reference('jun24', 'Q6.4'), reference('jun26', 'Q6.4')],
        },
        {
          term: '变压器与效率', english: 'Transformers and efficiency',
          answer: 'An alternating current in the primary coil produces changing magnetic flux that links the secondary coil and induces an emf in it.',
          note: '每匝所链磁通相同时，Vₛ/Vₚ = Nₛ/Nₚ。效率 = 输出功率/输入功率；对题中电阻负载，可用有效值电压乘有效值电流求功率。',
          references: [reference('jan24', 'Q6.1–6.2'), reference('jan25', 'Q7.2–7.3'), reference('jun26', 'Q22')],
        },
        {
          term: '涡电流', english: 'Eddy currents',
          answer: 'Eddy currents are circulating currents induced in the bulk of a conductor by a changing magnetic flux.',
          note: '涡电流在铁芯中产生电阻热损耗。用彼此绝缘的薄片叠成铁芯，可限制环流并减少损耗。',
          references: [reference('jan19', 'Q3.5'), reference('jan25', 'Q7.4')],
        },
      ],
    },
  ],
};
