const papers = {
  'jan18': ['2018 年 1 月', 'https://thealevelphysicstutor.com/past-papers/oxford-aqa/as-level/unit-1-ph01/january-2018/question-paper/'],
  'jun18': ['2018 年 6 月', 'https://www.oxfordaqa.com/oaqaresources/science/assessment/International-AS-level-Physics-example-responses-PH01-Unit1.pdf'],
  'jan20': ['2020 年 1 月', 'https://aqaphy.alevelclouds.com/20_01_MS_U1.pdf'],
  'jan21': ['2021 年 1 月', 'https://www.akbaracademy.co.uk/past-papers-physics/oxford-international-aqa/ias-level/ph01/2021/unit-1/mark-scheme/as-physics-jan-2021-ms.pdf'],
  'jan22': ['2022 年 1 月', 'https://thealevelphysicstutor.com/past-papers/oxford-aqa/as-level/unit-1-ph01/january-2022/mark-scheme/'],
  'jun22': ['2022 年 6 月', 'https://thealevelphysicstutor.com/past-papers/oxford-aqa/as-level/unit-1-ph01/june-2022/mark-scheme/'],
  'jan23': ['2023 年 1 月', 'https://thealevelphysicstutor.com/past-papers/oxford-aqa/as-level/unit-1-ph01/january-2023/mark-scheme/'],
  'jun23': ['2023 年 6 月', 'https://examarchives.net/wp-content/uploads/2025/06/OxfordAQA-PH01-Final-MS-Jun23-v1.0.pdf'],
  'jun23-qp': ['2023 年 6 月', 'https://dynamicpapers.com/paper/2026/11/2023-unit1-2023-06-PH01-qp/'],
  'jun24': ['2024 年 6 月', 'https://thealevelphysicstutor.com/downloads/past-paper-questions/past-paper-questions-classification/oxford-aqa/as-level/unit-1-ph01/june-2024-mark-scheme.pdf'],
  'jun25': ['2025 年 6 月', 'https://thealevelphysicstutor.com/downloads/past-paper-questions/past-paper-questions-classification/oxford-aqa/as-level/unit-1-ph01/june-2025-mark-scheme.pdf'],
};

function reference(paper, question, page) {
  const [session, url] = papers[paper];
  return {label: `${session} ${question}`, url: page ? `${url}#page=${page}` : url};
}

export const physicsP1 = {
  id: 'ph01',
  label: 'P1 · PH01',
  title: '力学、材料与原子',
  course: 'OxfordAQA International AS Physics (9630)',
  groups: [
    {
      title: '历年直接考过的定义、条件和定律',
      entries: [
        {
          term: '标量与矢量', english: 'Scalar and vector',
          answer: 'A scalar has magnitude only. A vector has both magnitude and direction.',
          note: '标量例子：质量、速率。矢量例子：位移、速度、力。',
          references: [reference('jan23', 'Q1.1–1.2')],
        },
        {
          term: '质心', english: 'Centre of mass',
          answer: 'The point at which the mass of an object may be considered to be concentrated.',
          references: [reference('jun22', 'Q5.1')],
        },
        {
          term: '力偶', english: 'Couple',
          answer: 'Two forces on the same object that have equal magnitudes and opposite directions, with a perpendicular separation between their lines of action.',
          note: '既要写等大反向，也要说明两条作用线不重合。',
          references: [reference('jan21', 'Q4.1', 7), reference('jun25', 'Q2', 5)],
        },
        {
          term: '平衡的两个条件', english: 'Equilibrium',
          answer: 'The resultant force is zero, and the resultant moment about any point is zero.',
          references: [reference('jun24', 'Q6.1', 10)],
        },
        {
          term: '力矩原理', english: 'Principle of moments',
          answer: 'For a body in equilibrium, the total clockwise moment about a point equals the total anticlockwise moment about that same point.',
          references: [reference('jan22', 'Q6.3')],
        },
        {
          term: '冲量', english: 'Impulse',
          answer: 'The impulse on an object is equal to the change in its momentum.',
          note: '恒力作用时 J = FΔt，单位 N·s。',
          references: [reference('jan20', 'Q9.1')],
        },
        {
          term: '动量守恒', english: 'Conservation of momentum',
          answer: 'The total momentum of a system stays constant when the resultant external force on the system is zero.',
          note: '写清楚研究对象是系统，条件是合外力为零。',
          references: [reference('jan23', 'Q7.4')],
        },
        {
          term: '恒力做功', english: 'Work done by a constant force',
          answer: 'Multiply the force by the component of the displacement in the direction of the force.',
          note: 'W = Fs cos θ，其中 θ 是力和位移之间的夹角。',
          references: [reference('jun18', 'Q9.1', 30)],
        },
        {
          term: '断裂应力', english: 'Breaking stress',
          answer: 'The stress at which the material fractures.',
          references: [reference('jan18', 'Q8.4')],
        },
        {
          term: '塑性形变', english: 'Plastic deformation',
          answer: 'Deformation that remains after the load is removed.',
          references: [reference('jan18', 'Q8.4'), reference('jun25', 'Q1.1', 4)],
        },
        {
          term: '脆性', english: 'Brittle behaviour',
          answer: 'A brittle material breaks after very little or no plastic deformation.',
          references: [reference('jun25', 'Q1.2', 4)],
        },
        {
          term: '再现性', english: 'Reproducibility',
          answer: 'A similar result is obtained when another person repeats the measurement or when a different method is used.',
          references: [reference('jan22', 'Q4.3')],
        },
        {
          term: '静能', english: 'Rest energy',
          answer: 'The energy associated with a particle’s mass when the particle is at rest.',
          references: [reference('jan21', 'Q2.1', 5), reference('jan23', 'Q2.1')],
        },
        {
          term: '本底辐射', english: 'Background radiation',
          answer: 'Radiation detected from sources other than the source being investigated.',
          references: [reference('jun22', 'Q1.1')],
        },
        {
          term: '修正计数率', english: 'Corrected count rate',
          answer: 'The corrected count rate is the count rate measured with the source present minus the background count rate.',
          note: '测本底时移开实验源，再用相同的单位相减。',
          references: [reference('jan23', 'Q3.1'), reference('jun25', 'Q7.4', 12)],
        },
        {
          term: '亚稳态', english: 'Metastable state',
          answer: 'The nucleus is in an excited state and does not emit the gamma photon immediately.',
          note: '这题说的是原子核处于激发态。',
          references: [reference('jun24', 'Q5.2', 8)],
        },
        {
          term: '湮灭', english: 'Annihilation',
          answer: 'A particle and its corresponding antiparticle cease to exist when they interact. Their total energy is carried away by the products.',
          note: '2018 年这道题的产物是两个 γ 光子。能量和动量守恒。',
          references: [reference('jun18', 'Q3.2', 10)],
        },
      ],
    },
    {
      title: '历年在计算、读图或解释中考过的物理量',
      entries: [
        {
          term: '平均速率与平均速度', english: 'Average speed and average velocity',
          answer: 'Average speed is total distance divided by elapsed time. Average velocity is displacement divided by elapsed time.',
          note: '速率用总路程，速度用净位移并说明方向。',
          references: [reference('jun23', 'Q6.2–6.3', 9)],
        },
        {
          term: '加速度', english: 'Acceleration',
          answer: 'The rate at which velocity changes with time.',
          note: '瞬时加速度是速度–时间图上切线的斜率。',
          references: [reference('jun25', 'Q6.3', 9)],
        },
        {
          term: '动量与弹性碰撞', english: 'Momentum and elastic collisions',
          answer: 'Momentum is mass multiplied by velocity. In an elastic collision, the total kinetic energy is the same before and after the collision.',
          note: 'p = mv，动量是矢量。判断碰撞是否弹性时，比较碰撞前后的总动能。',
          references: [reference('jun24', 'Q2.1', 5), reference('jun25', 'Q5', 8)],
        },
        {
          term: '力矩', english: 'Moment of a force',
          answer: 'The force multiplied by the perpendicular distance from the pivot to the force’s line of action.',
          note: 'M = Fd，d 指垂直距离。单位 N·m。',
          references: [reference('jun23-qp', 'Q9.3')],
        },
        {
          term: '功率与效率', english: 'Power and efficiency',
          answer: 'Power is energy transferred per unit time. Efficiency is useful output energy divided by total input energy.',
          note: 'P = ΔE/Δt。效率也可以用有用输出功率除以总输入功率。',
          references: [reference('jun23', 'Q4.1', 6), reference('jan23', 'Q9.2')],
        },
        {
          term: '密度', english: 'Density',
          answer: 'Mass per unit volume.',
          note: 'ρ = m/V，单位 kg·m⁻³。',
          references: [reference('jun22', 'Q5.2'), reference('jun25', 'Q8.1', 13)],
        },
        {
          term: '弹簧劲度', english: 'Spring stiffness',
          answer: 'In the proportional region, stiffness is the force required per unit extension.',
          note: 'k = F/ΔL，单位 N·m⁻¹ = kg·s⁻²。',
          references: [reference('jan23', 'Q6.1'), reference('jun25', 'Q3.1、Q3.3', 6)],
        },
        {
          term: '拉应力、拉应变与杨氏模量', english: 'Tensile stress, tensile strain and Young modulus',
          answer: 'Tensile stress is force divided by original cross-sectional area. Tensile strain is extension divided by original length. Young modulus is the ratio of stress to strain in the linear elastic region.',
          note: '杨氏模量是应力–应变图线性段的斜率。应力和杨氏模量的单位是 Pa，应变无单位。',
          references: [reference('jun24', 'Q9.1、Q9.4–9.6'), reference('jun25', 'Q10.1', 17)],
        },
        {
          term: '比荷', english: 'Specific charge',
          answer: 'The charge of a particle divided by its mass.',
          note: 'Q/m 的单位是 C·kg⁻¹。α 粒子的电荷为 +2e。',
          references: [reference('jun23', 'Q2', 4), reference('jun25', 'Q7.1', 11)],
        },
        {
          term: '活度与半衰期', english: 'Activity and half-life',
          answer: 'Activity is the rate of nuclear decay. Half-life is the time for the activity or the number of undecayed nuclei to fall to half its initial value.',
          note: '1 Bq = 每秒一次衰变。用计数率读半衰期时，使用扣除本底后的计数率。',
          references: [reference('jan23', 'Q3.2'), reference('jun24', 'Q5.3', 8)],
        },
        {
          term: '精密度、系统误差与百分比不确定度', english: 'Precision, systematic error and percentage uncertainty',
          answer: 'Precision describes how closely repeated readings agree. A systematic error biases the readings consistently. Percentage uncertainty is absolute uncertainty divided by the measured value, multiplied by 100%.',
          note: '系统误差题写清来源和偏差方向。2024 年 Q10.1 用半极差估计绝对不确定度，再除以平均值。',
          references: [reference('jan22', 'Q4.2'), reference('jun24', 'Q3.1、Q10.1')],
        },
      ],
    },
  ],
};
