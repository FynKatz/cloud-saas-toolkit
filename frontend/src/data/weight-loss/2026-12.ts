import type { WeightLossPeriod } from './types'

export const period202612: WeightLossPeriod = {
  id: '2026-12',
  label: '2026年12月',
  title: '减脂餐一页纸',
  subtitle: '南京市中医院体重管理门诊 · 营养指导',
  planNote:
    '“每日供给 1474 kcal”是全天建议吃进去的总目标；早中晚方案按食物生重安排，最终让全天的蛋白质、脂肪、碳水分别接近 73.7g、40.9g、202.7g，而不是把表里的食物克数直接相加。',
  goals: [
    { label: '减重目标', value: '减掉 3kg' },
    { label: '方案', value: '限能量平衡饮食方案' },
  ],
  dailySupply: [
    { label: '每日供给', value: '1474', unit: 'kcal' },
    { label: '蛋白质', value: '73.7', unit: 'g' },
    { label: '脂肪', value: '40.9', unit: 'g' },
    { label: '碳水化合物', value: '202.7', unit: 'g' },
  ],
  hospitalColumns: ['餐次', '主食', '蛋白质类', '蔬菜', '水果', '其他'],
  hospitalRows: [
    {
      meal: '早餐',
      staple: '50g',
      protein: '300g：鸡蛋 50g + 脱脂/低脂奶或酸奶 250g + 乳清蛋白 25g',
      vegetable: null,
      fruit: null,
      other: '多种营养素制剂 1 粒；鱼油胶囊 1g 1 粒',
    },
    {
      meal: '午餐',
      staple: '75g',
      protein: '75g',
      vegetable: '250g：叶菜 200g + 菇类 50g',
      fruit: null,
      other: null,
    },
    {
      meal: '午加餐',
      staple: null,
      protein: null,
      vegetable: null,
      fruit: '200g',
      other: null,
    },
    {
      meal: '晚餐',
      staple: '50g',
      protein: '75g',
      vegetable: '250g：叶菜 200g + 菇类 50g',
      fruit: null,
      other: null,
    },
    {
      meal: '全天',
      staple: null,
      protein: null,
      vegetable: null,
      fruit: null,
      other: '饮水 ≥2000ml',
    },
  ],
  exchangeColumns: [
    { heading: '碳水（一份90kcal）', note: '早 50g · 午 75g · 晚 50g' },
    { heading: '蛋白质（一份90kcal）', note: '早 300g · 午 75g · 晚 75g' },
    { heading: '蔬菜（一份90kcal）', note: '午 250g · 晚 250g' },
  ],
  exchangeRows: [
    {
      cells: [
        { mass: 25, text: '大米、面粉、杂粮类、杂豆类、粉丝等' },
        { mass: 50, text: '常见畜禽肉类' },
        {
          mass: 500,
          text: '叶菜类（大白菜、青菜、菠菜、韭菜等）、瓜茄类（黄瓜、番茄、冬瓜、苦瓜、茄子等）',
        },
      ],
    },
    {
      cells: [
        { mass: 35, text: '*馒头、花卷、烧饼、面条（湿）、面包等' },
        { mass: 75, text: '常见淡水鱼、海水鱼、虾、蟹贝类等（可食部质量）' },
        { mass: 400, text: '白萝卜、青椒、茭白' },
      ],
    },
    {
      cells: [
        { mass: 75, text: '*米饭' },
        { mass: 70, text: '动物内脏（肝、心等）' },
        { mass: 350, text: '丝瓜、甜椒、黄豆芽' },
      ],
    },
    {
      cells: [
        { mass: 20, text: '蛋糕、油条、油饼等' },
        { mass: 60, text: '鸡蛋、鸭蛋、鹌鹑蛋等' },
        { mass: 250, text: '豆荚类（豇豆、四季豆、扁豆等）' },
      ],
    },
    {
      cells: [
        { mass: 100, text: '红薯、山药、芋头、藕、茨菇、荸荠、土豆、糯玉米（棒）、贝贝南瓜' },
        {
          listLabel: '奶类',
          list: [
            { name: '全脂奶', mass: 150 },
            { name: '脱脂奶', mass: 265 },
            { name: '酸奶', mass: 100 },
            { name: '全脂奶粉', mass: 20 },
            { name: '脱脂奶粉', mass: 25 },
          ],
        },
        { mass: 200, text: '胡萝卜、洋葱、蒜苗' },
      ],
    },
    {
      cells: [
        { mass: 350, text: '南瓜（普通）' },
        {
          listLabel: '大豆类',
          list: [
            { name: '大豆类', mass: 20 },
            { name: '老豆腐', mass: 90 },
            { name: '嫩豆腐', mass: 150 },
            { name: '豆腐干', mass: 50 },
            { name: '豆浆', mass: 330 },
          ],
        },
        { mass: 70, text: '毛豆、鲜豌豆等' },
      ],
    },
    {
      cells: [
        { mass: 200, text: '玉米（甜，含棒）' },
        {},
        {},
      ],
    },
  ],
  fruitNote:
    '水果类：食用量根据血糖情况进行调整，且尽量选择含水分多的水果。摄入量控制在 1-1.5 份。',
  fruitRows: [
    { name: '苹果、梨、柚子、桃、橙子、李子、枇杷、猕猴桃、樱桃、菠萝、草莓', mass: 200 },
    { name: '哈密瓜、杨桃、西瓜、葡萄柚、杨梅', mass: 300 },
    { name: '香蕉、人参果、红毛丹', mass: 100 },
    { name: '桂圆、柿子、山竹、荔枝、火龙果', mass: 125 },
    { name: '榴莲、鲜枣、菠萝蜜', mass: 75 },
  ],
  notes: [
    '食物重量按生重、可食部计算。',
    '每天 12 种、每周 25 种：谷薯 3 种、蔬果 4 种、肉蛋水产 3 种、奶豆坚果 2 种。',
    '饮水 ≥2000ml；油 ≤20g/天，盐 ≤5g/天。',
    '烹调多用蒸、煮、烩、炖、拌、汆、焯；少油炸、油煎、糖炒；肉丝/肉片可水焯后少油炒。',
    '细嚼慢咽，每餐 25–30 分钟；顺序：蔬菜 → 蛋白 → 主食。',
    '少外出聚餐，调整作息。',
    '原则上只吃方案内食物。',
    '体重、饮食打卡；一周随访、一个月复诊，再调整方案。',
  ],
  massNote:
    '质量块仅用于把克数看得更直观，不代表热量份数。1 份热量交换仍以原表“1 份重量”为准。',
}
