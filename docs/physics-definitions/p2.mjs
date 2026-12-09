const tutor = 'https://thealevelphysicstutor.com/past-papers/oxford-aqa/as-level/unit-2-ph02/';
const papers = {
  jan20: ['2020 年 1 月', tutor + 'january-2020/mark-scheme/'],
  jan21: ['2021 年 1 月', tutor + 'january-2021/mark-scheme/'],
  jun22: ['2022 年 6 月', tutor + 'june-2022/mark-scheme/'],
  jan23: ['2023 年 1 月', tutor + 'january-2023/mark-scheme/'],
  jun23: ['2023 年 6 月', tutor + 'june-2023/mark-scheme/'],
  jan24: ['2024 年 1 月', tutor + 'january-2024/question-paper/'],
  jun24: ['2024 年 6 月', 'https://dynamicpapers.com/paper/2026/11/2024-unit2-2024-06-PH02-qp/'],
  jan25: ['2025 年 1 月', tutor + 'january-2025/mark-scheme/'],
  jun25: ['2025 年 6 月', 'https://dynamicpapers.com/paper/2026/11/2025-unit2-2025-06-PH02-ms/'],
  jun26: ['2026 年 6 月', 'https://dynamicpapers.com/paper/2026/11/2026-unit2-2026-06-PH02-ms/'],
};

function reference(paper, question) {
  const [session, url] = papers[paper];
  return {label: `${session} ${question}`, url};
}

export const physicsP2 = {
  id: 'ph02',
  label: 'PH02',
  title: '电学、波与粒子',
  course: 'OxfordAQA International AS Physics (9630)',
  groups: [
    {
      title: '历年直接考过的定义和定律',
      entries: [
        {
          term: '电阻', english: 'Electrical resistance',
          answer: 'The resistance of a component is the potential difference across it divided by the current through it.',
          note: 'R = V/I，单位 Ω。写公式时说明 V 和 I 分别指什么。',
          references: [reference('jan20', 'Q8.1'), reference('jan24', 'Q5.1')],
        },
        {
          term: '电阻率', english: 'Resistivity',
          answer: 'For a uniform conductor, resistivity is its resistance multiplied by its cross-sectional area and divided by its length.',
          note: 'ρ = RA/L，单位 Ω·m。电阻率是材料的性质。',
          references: [reference('jan21', 'Q1.1'), reference('jan25', 'Q4.1–4.2')],
        },
        {
          term: '欧姆定律', english: 'Ohm’s law',
          answer: 'The current through a conductor is directly proportional to the potential difference across it, provided its temperature remains constant.',
          note: '写明「成正比」和「温度不变」。伏安图在符合定律的范围内是一条过原点的直线。',
          references: [reference('jun23', 'Q8.1'), reference('jun26', 'Q5.1')],
        },
        {
          term: '电动势', english: 'Electromotive force (emf)',
          answer: 'The energy transferred by a source to the circuit per unit charge passing through the source.',
          note: 'ε = E/Q。真题里的 1.5 V 表示电池每通过 1 C 电荷便提供 1.5 J 能量。开路时没有内阻压降，端电压等于电动势。',
          references: [reference('jun26', 'Q8.1–8.2')],
        },
        {
          term: '超导体与临界温度', english: 'Superconductor and critical temperature',
          answer: 'A superconductor is a material whose electrical resistivity is zero below its critical temperature. The critical temperature is the threshold for this transition.',
          note: '关键词是「电阻率为零」和「低于临界温度」。',
          references: [reference('jun22', 'Q1.1'), reference('jan23', 'Q2.1'), reference('jun26', 'Q3.2')],
        },
        {
          term: '相干波', english: 'Coherent waves',
          answer: 'Coherent waves have the same frequency and maintain a constant phase difference.',
          note: '两项各有得分点。相位差可以恒定而不为零。',
          references: [reference('jan25', 'Q8.1')],
        },
        {
          term: '单色光', english: 'Monochromatic light',
          answer: 'Light consisting of a single frequency.',
          note: '在同一种介质中，也可以写「只有一个波长」。这个定义不要求相位差恒定。',
          references: [reference('jun22', 'Q4.1')],
        },
        {
          term: '阻尼', english: 'Damping',
          answer: 'A reduction in the amplitude of oscillation due to energy being dissipated from the oscillating system.',
          note: '写「振幅减小」或「系统耗散能量」。',
          references: [reference('jun23', 'Q9.2'), reference('jan25', 'Q6.3')],
        },
        {
          term: '临界角', english: 'Critical angle',
          answer: 'The angle of incidence in the higher-index medium for which the angle of refraction is 90 degrees.',
          note: '入射角从法线量起。超过临界角才发生全反射。',
          references: [reference('jan20', 'Q2.1'), reference('jun23', 'Q11.1')],
        },
        {
          term: '线密度', english: 'Mass per unit length (linear density)',
          answer: 'The mass of the string per unit length.',
          note: 'μ = m/L，单位 kg·m⁻¹。弦的一次谐波公式里的 μ 指线密度。',
          references: [reference('jun23', 'Q6.1'), reference('jun25', 'Q8.1')],
        },
        {
          term: '阈频', english: 'Threshold frequency',
          answer: 'The minimum frequency of incident light needed to eject photoelectrons from the metal surface.',
          note: '写出 minimum frequency 和 photoelectron emission。f₀ = φ/h。',
          references: [reference('jan20', 'Q7.1'), reference('jun25', 'Q1.1')],
        },
      ],
    },
    {
      title: '历年考过的应用 · 电学',
      entries: [
        {
          term: '电流与电荷', english: 'Current and charge',
          answer: 'Current is the rate at which charge passes a point in a circuit.',
          note: 'I = ΔQ/Δt。恒定电流下 Q = It；电流变化时，电流–时间图下的面积给出通过的电荷。',
          references: [reference('jan23', 'Q6.1'), reference('jan25', 'Q2')],
        },
        {
          term: '电势差与伏特', english: 'Potential difference and the volt',
          answer: 'The potential difference between two points is the work done per unit charge transferred between them.',
          note: 'V = W/Q，1 V = 1 J/C。用 SI 基本单位写作 kg·m²·s⁻³·A⁻¹。',
          references: [reference('jan20', 'Q6.1'), reference('jun26', 'Q1')],
        },
        {
          term: '内阻、端电压与损失电压', english: 'Internal resistance, terminal pd and lost volts',
          answer: 'The internal resistance of a cell causes a voltage drop inside the cell when it supplies current. Terminal pd is the potential difference across the cell’s terminals.',
          note: '电池供电时，损失电压 = Ir，端电压 V = ε − Ir。作 V 对 I 的图时，截距为 ε，斜率为 −r。',
          references: [reference('jun23', 'Q2'), reference('jan25', 'Q5.2'), reference('jun25', 'Q6.1–6.2')],
        },
        {
          term: '串联、并联与等效电阻', english: 'Series, parallel and equivalent resistance',
          answer: 'Series components carry the same current. Parallel branches have the same potential difference across them.',
          note: '串联电阻直接相加；并联电阻的倒数相加。等效电阻在相同端电压下产生与原网络相同的总电流。',
          references: [reference('jan23', 'Q8.1'), reference('jan25', 'Q9.4')],
        },
        {
          term: '分压器', english: 'Potential divider',
          answer: 'A circuit that uses series resistances to provide an output potential difference that is a fraction of the input.',
          note: '输出跨接 R₂ 且负载影响可忽略时，Vout = Vin × R₂/(R₁ + R₂)。先认清电压表量的是哪段。',
          references: [reference('jun23', 'Q8.3'), reference('jan25', 'Q5.1')],
        },
        {
          term: '热敏电阻与光敏电阻', english: 'NTC thermistor and light-dependent resistor (LDR)',
          answer: 'An NTC thermistor’s resistance decreases as its temperature rises. An LDR’s resistance decreases as the incident light level increases.',
          note: '放进分压器后，要根据输出端接在哪一侧判断电压升降。',
          references: [reference('jun23', 'Q8.2'), reference('jun26', 'Q3.1、Q11.2')],
        },
        {
          term: '电功率与电能', english: 'Electrical power and energy',
          answer: 'Electrical power is the rate at which electrical energy is transferred.',
          note: 'P = IV。电阻元件也可用 I²R 或 V²/R；功率恒定时，转移的能量 E = Pt。',
          references: [reference('jan20', 'Q8.3'), reference('jan25', 'Q9.3')],
        },
      ],
    },
    {
      title: '历年考过的应用 · 振动、波与光',
      entries: [
        {
          term: '振幅、周期与频率', english: 'Amplitude, period and frequency',
          answer: 'Amplitude is the maximum displacement from equilibrium. Period is the time for one complete oscillation. Frequency is the number of complete oscillations per second.',
          note: 'f = 1/T。振幅从平衡位置量，峰到峰的距离是两倍振幅。',
          references: [reference('jun25', 'Q4.1'), reference('jun26', 'Q7.2–7.3')],
        },
        {
          term: '固有频率、受迫振动与共振', english: 'Natural frequency, forced oscillation and resonance',
          answer: 'Natural frequency is the frequency of free oscillations. A periodic external force drives forced oscillations. At resonance, the driving frequency matches the natural frequency in the lightly damped case, producing a large amplitude.',
          note: '真题通常写「驱动频率等于固有频率，振幅达到最大」。增加阻尼会使共振峰降低。',
          references: [reference('jan20', 'Q9.2'), reference('jan25', 'Q6.2–6.3')],
        },
        {
          term: '行波、波长与波速', english: 'Progressive wave, wavelength and wave speed',
          answer: 'A progressive wave transfers energy as it travels. Wavelength is the shortest distance between points in phase, and wave speed is the speed at which the disturbance propagates.',
          note: 'v = fλ = λ/T。水面上的漂浮物上下振动，波速指波形的传播速度。',
          references: [reference('jan25', 'Q3.1'), reference('jun26', 'Q2.1–2.2')],
        },
        {
          term: '横波、纵波与偏振', english: 'Transverse waves, longitudinal waves and polarisation',
          answer: 'Transverse oscillations are perpendicular to the direction of propagation. Longitudinal oscillations are parallel to it. Plane polarisation restricts transverse oscillations to a single direction.',
          note: '纵波的振动方向沿传播方向，不能偏振。能观察到偏振是横波的证据。',
          references: [reference('jan25', 'Q3.2'), reference('jun25', 'Q5.1')],
        },
        {
          term: '驻波、波节、波腹与谐波', english: 'Stationary waves, nodes, antinodes and harmonics',
          answer: 'A stationary wave is formed by superposition of waves of the same frequency travelling in opposite directions. For equal amplitudes the nodes have zero amplitude, and the antinodes have maximum amplitude.',
          note: '理想驻波相邻波节间距为 λ/2。两端固定的弦上，第 n 次谐波有 n 个波腹。',
          references: [reference('jun23', 'Q6.3–6.4、Q9.3'), reference('jun26', 'Q19')],
        },
        {
          term: '叠加原理与干涉', english: 'Superposition and interference',
          answer: 'When waves overlap, their instantaneous displacements add algebraically. In-phase waves give constructive interference. Waves in antiphase give destructive interference.',
          note: '发生相消干涉时，只有两波振幅相同才会完全抵消。',
          references: [reference('jun23', 'Q7.6'), reference('jan25', 'Q8.2、Q8.4')],
        },
        {
          term: '程差与相位差', english: 'Path difference and phase difference',
          answer: 'Path difference is the difference between the distances travelled by two waves to the same point. Phase difference measures how far apart the waves are within an oscillation cycle.',
          note: '同相波源的程差为 nλ 时产生极大，为 (n + ½)λ 时产生极小。传播引起的相位差为 2π × 程差/λ。',
          references: [reference('jun23', 'Q7.6'), reference('jan25', 'Q8.2–8.3')],
        },
        {
          term: '衍射、光栅与级次', english: 'Diffraction, grating spacing and order',
          answer: 'Diffraction is the spreading of a wave after it passes through an opening or around an obstacle. The order labels each grating maximum relative to the central maximum.',
          note: '单缝越窄，中央亮纹越宽。正入射光栅用 d sin θ = nλ，d 是相邻刻线间距，中央亮纹为 n = 0。',
          references: [reference('jan25', 'Q7.1–7.3'), reference('jun26', 'Q4')],
        },
        {
          term: '双缝条纹间距', english: 'Double-slit fringe spacing',
          answer: 'Fringe spacing is the distance between the centres of adjacent bright fringes or adjacent dark fringes.',
          note: '小角度下 w = λD/s，D 为双缝至屏幕的距离，s 为双缝间距。',
          references: [reference('jan20', 'Q10.1、Q10.3'), reference('jun23', 'Q7.3')],
        },
        {
          term: '折射与折射率', english: 'Refraction and refractive index',
          answer: 'Refraction occurs when a wave changes speed at a boundary. The refractive index of a medium is the speed of light in vacuum divided by its speed in the medium.',
          note: 'n = c/v，无单位。用 n₁ sin θ₁ = n₂ sin θ₂ 时，角度均从法线量起。',
          references: [reference('jan20', 'Q2.2'), reference('jan25', 'Q11.1–11.2')],
        },
        {
          term: '全反射', english: 'Total internal reflection',
          answer: 'When light travels towards a lower-index medium and hits the boundary at an angle greater than the critical angle, it is reflected entirely back into the higher-index medium.',
          note: '同时写出「从较高折射率到较低折射率」和「入射角大于临界角」。',
          references: [reference('jun22', 'Q3.2'), reference('jun23', 'Q11.2')],
        },
        {
          term: '材料色散、模式色散与脉冲展宽', english: 'Material dispersion, modal dispersion and pulse broadening',
          answer: 'Material dispersion occurs because different wavelengths travel at different speeds. Modal dispersion occurs because different paths through a fibre have different travel times. Both can spread a pulse out in time.',
          note: '材料色散看波长和速度，模式色散看路径长度。脉冲重叠可能使接收端无法区分相邻信号。',
          references: [reference('jun23', 'Q4.1–4.2'), reference('jan24', 'Q17'), reference('jun26', 'Q9.2–9.4')],
        },
      ],
    },
    {
      title: '历年考过的应用 · 光子与粒子',
      entries: [
        {
          term: '光子能量与电子伏特', english: 'Photon energy and electronvolt (eV)',
          answer: 'A photon carries energy hf. One electronvolt is the energy gained by an electron accelerated through a potential difference of one volt.',
          note: 'E = hf = hc/λ，1 eV ≈ 1.60 × 10⁻¹⁹ J。光的功率除以单个光子的能量，可求每秒光子数。',
          references: [reference('jun23', 'Q1'), reference('jun24', 'Q2'), reference('jan25', 'Q9.2')],
        },
        {
          term: '激发、电离与退激发', english: 'Excitation, ionisation and de-excitation',
          answer: 'Excitation raises an electron to a higher bound energy level. Ionisation removes an electron from the atom. When an electron drops to a lower level, a photon can be emitted.',
          note: '荧光灯题按「电子碰撞传递能量 → 激发或电离 → 退激发发出紫外光子」作答。',
          references: [reference('jan20', 'Q1.1'), reference('jan25', 'Q9.1')],
        },
        {
          term: '线光谱与离散能级', english: 'Line spectra and discrete energy levels',
          answer: 'An emission line spectrum has distinct frequencies because atomic transitions release photons with energies equal to specific differences between allowed energy levels.',
          note: 'ΔE = hf。特定谱线对应特定能级差，因此能级是离散的。',
          references: [reference('jun25', 'Q9.1–9.3')],
        },
        {
          term: '光电效应与光强', english: 'Photoelectric effect and light intensity',
          answer: 'The photoelectric effect is the emission of electrons from a surface when it absorbs photons with sufficient energy. At fixed frequency above threshold, higher intensity supplies more photons each second, which can increase the emission rate.',
          note: '每个光电子从一个光子获得能量。频率低于阈频时，增大光强仍无法使单个光子达到所需能量。',
          references: [reference('jan23', 'Q7.3–7.4'), reference('jun26', 'Q6.3')],
        },
        {
          term: '逸出功与遏止电压', english: 'Work function and stopping potential',
          answer: 'The work function is the minimum energy needed to remove an electron from a metal surface. The stopping potential is the minimum reverse potential difference that stops even the fastest photoelectrons from reaching the collector.',
          note: 'hf = φ + Eₖ,max，Eₖ,max = eVₛ。若能量用 eV，遏止电压的伏特数等于最大动能的电子伏特数。',
          references: [reference('jan20', 'Q7.2'), reference('jun24', 'Q2'), reference('jun25', 'Q1.2')],
        },
        {
          term: '德布罗意波长与波粒二象性', english: 'de Broglie wavelength and wave–particle duality',
          answer: 'A particle with momentum p has de Broglie wavelength h/p. Electron diffraction is evidence of wave behaviour, while the photoelectric effect provides evidence for the photon model of light.',
          note: '粒子的动量越大，德布罗意波长越短。用电子双缝真题作答时，区分过缝时的衍射与屏幕上的干涉。',
          references: [reference('jun23', 'Q7.2–7.5'), reference('jan25', 'Q1'), reference('jun26', 'Q6.2')],
        },
      ],
    },
  ],
};
