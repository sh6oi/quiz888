export type OptionKey = 'a' | 'b' | 'c' | 'd';

export interface MriQuestion {
  id: number;
  groupName: 'Group A' | 'Group B' | 'Group C' | 'Group D' | string;
  topic: string;
  difficulty: 'Simple' | 'Medium';
  question: string;
  options: Record<OptionKey, string>;
  correctAnswer: OptionKey;
}

export const GROUP_A_QUESTIONS: MriQuestion[] = [
  {
    id: 1,
    groupName: 'Group A',
    topic: 'Radiation Basics',
    difficulty: 'Simple',
    question:
      'Radiation is a form of ________ that can have significant biological effects on living tissues.',
    options: {
      a: 'matter',
      b: 'energy',
      c: 'tissue',
      d: 'chemical',
    },
    correctAnswer: 'b',
  },
  {
    id: 2,
    groupName: 'Group A',
    topic: 'Biological Effects',
    difficulty: 'Simple',
    question:
      'Understanding the factors that determine the biological effects of radiation is essential for assessing:',
    options: {
      a: 'cell division rates',
      b: 'bone formation',
      c: 'the potential risks of radiation exposure',
      d: 'eye formation',
    },
    correctAnswer: 'c',
  },
  {
    id: 3,
    groupName: 'Group A',
    topic: 'Tissue Sensitivity',
    difficulty: 'Simple',
    question:
      'Different types of tissues in the body have ________ to radiation.',
    options: {
      a: 'identical sensitivities',
      b: 'no sensitivity',
      c: 'varying sensitivities',
      d: 'permanent immunity',
    },
    correctAnswer: 'c',
  },
  {
    id: 4,
    groupName: 'Group A',
    topic: 'Tissue Sensitivity',
    difficulty: 'Simple',
    question:
      'Which of the following tissues are more sensitive to radiation because they have rapidly dividing cells?',
    options: {
      a: 'Muscle and nerve tissues',
      b: 'Bone marrow and reproductive organs',
      c: 'Bone and muscle tissues',
      d: 'Nerve tissues only',
    },
    correctAnswer: 'b',
  },
  {
    id: 5,
    groupName: 'Group A',
    topic: 'Tissue Sensitivity',
    difficulty: 'Medium',
    question:
      'More differentiated tissues, such as muscle or nerve tissues, tend to be less sensitive to radiation due to their:',
    options: {
      a: 'rapid cell division rates',
      b: 'slower cell division rates',
      c: 'large irradiated area',
      d: 'high oxygen levels',
    },
    correctAnswer: 'b',
  },
  {
    id: 6,
    groupName: 'Group A',
    topic: 'Irradiated Area',
    difficulty: 'Simple',
    question:
      'Which two aspects of the irradiated area affect the biological outcomes?',
    options: {
      a: 'Color and temperature',
      b: 'Weight and density',
      c: 'Size and location',
      d: 'Age and type',
    },
    correctAnswer: 'c',
  },
  {
    id: 7,
    groupName: 'Group A',
    topic: 'Localized Exposure',
    difficulty: 'Simple',
    question:
      'Localized radiation exposure, such as during cancer treatments (radiation therapy), may only damage:',
    options: {
      a: 'the entire body',
      b: 'specific organs or tissues',
      c: 'the skeletal system only',
      d: 'non-living material',
    },
    correctAnswer: 'b',
  },
  {
    id: 8,
    groupName: 'Group A',
    topic: 'Whole-Body Exposure',
    difficulty: 'Simple',
    question:
      'Whole-body radiation exposure can have ________ effects.',
    options: {
      a: 'localized',
      b: 'no biological',
      c: 'systemic',
      d: 'ocular only',
    },
    correctAnswer: 'c',
  },
  {
    id: 9,
    groupName: 'Group A',
    topic: 'Exposed Area',
    difficulty: 'Simple',
    question:
      'The more extensive the area exposed to radiation, the more ________ the potential damage.',
    options: {
      a: 'severe',
      b: 'mild',
      c: 'localized',
      d: 'delayed',
    },
    correctAnswer: 'a',
  },
  {
    id: 10,
    groupName: 'Group A',
    topic: 'Localized Exposure',
    difficulty: 'Medium',
    question:
      'Which of the following is an example of localized radiation exposure mentioned in the lecture?',
    options: {
      a: 'Radio waves',
      b: 'Whole-body exposure',
      c: 'Cancer treatments (radiation therapy)',
      d: 'Prenatal development',
    },
    correctAnswer: 'c',
  },
];

export const GROUP_B_QUESTIONS: MriQuestion[] = [
  {
    id: 11,
    groupName: 'Group B',
    topic: 'Dose Rate',
    difficulty: 'Simple',
    question: 'High doses delivered over a short period are referred to as:',
    options: {
      a: 'chronic exposure',
      b: 'acute exposure',
      c: 'localized exposure',
      d: 'non-ionizing exposure',
    },
    correctAnswer: 'b',
  },
  {
    id: 12,
    groupName: 'Group B',
    topic: 'Acute Exposure',
    difficulty: 'Medium',
    question:
      'Acute exposure tends to cause more immediate and severe damage because:',
    options: {
      a: 'the radiation is non-ionizing',
      b: "the body's repair mechanisms cannot keep pace with the damage",
      c: 'the tissues are more differentiated',
      d: 'the exposed area is small',
    },
    correctAnswer: 'b',
  },
  {
    id: 13,
    groupName: 'Group B',
    topic: 'Dose Rate',
    difficulty: 'Simple',
    question:
      'A similar dose delivered over a longer period is referred to as:',
    options: {
      a: 'acute exposure',
      b: 'prenatal exposure',
      c: 'chronic exposure',
      d: 'lethal exposure',
    },
    correctAnswer: 'c',
  },
  {
    id: 14,
    groupName: 'Group B',
    topic: 'Chronic Exposure',
    difficulty: 'Medium',
    question:
      'Chronic exposure reduces the severity of radiation effects because it allows the body to:',
    options: {
      a: 'stop cell division',
      b: 'ionize atoms',
      c: 'repair damaged tissues over time',
      d: 'increase the dose rate',
    },
    correctAnswer: 'c',
  },
  {
    id: 15,
    groupName: 'Group B',
    topic: 'Patient Factors',
    difficulty: 'Simple',
    question:
      "The effects of radiation can vary depending on the patient's:",
    options: {
      a: 'developmental stage',
      b: 'height only',
      c: 'blood type',
      d: 'diet',
    },
    correctAnswer: 'a',
  },
  {
    id: 16,
    groupName: 'Group B',
    topic: 'Prenatal Exposure',
    difficulty: 'Simple',
    question:
      'During prenatal development, radiation exposure can lead to:',
    options: {
      a: 'faster repair mechanisms',
      b: 'severe developmental abnormalities',
      c: 'slower cell division rates',
      d: 'systemic immunity',
    },
    correctAnswer: 'b',
  },
  {
    id: 17,
    groupName: 'Group B',
    topic: 'Ionizing Radiation',
    difficulty: 'Simple',
    question: 'Which of the following is an example of ionizing radiation?',
    options: {
      a: 'Microwaves',
      b: 'Radio waves',
      c: 'UV radiation',
      d: 'X-rays',
    },
    correctAnswer: 'd',
  },
  {
    id: 18,
    groupName: 'Group B',
    topic: 'Ionizing Radiation',
    difficulty: 'Simple',
    question:
      'Ionizing radiation (X-rays, gamma rays, alpha particles, beta particles) can cause direct damage to:',
    options: {
      a: 'DNA',
      b: 'radio waves',
      c: 'microwaves',
      d: 'non-living tissues',
    },
    correctAnswer: 'a',
  },
  {
    id: 19,
    groupName: 'Group B',
    topic: 'Non-Ionizing Radiation',
    difficulty: 'Simple',
    question:
      'Which of the following is an example of non-ionizing radiation?',
    options: {
      a: 'Gamma rays',
      b: 'Alpha particles',
      c: 'Beta particles',
      d: 'Microwaves',
    },
    correctAnswer: 'd',
  },
  {
    id: 20,
    groupName: 'Group B',
    topic: 'Non-Ionizing Radiation',
    difficulty: 'Medium',
    question:
      'Non-ionizing radiation (UV radiation, microwaves, radio waves) does not have enough energy to:',
    options: {
      a: 'travel through air',
      b: 'ionize atoms',
      c: 'reach living tissues',
      d: 'exist as energy',
    },
    correctAnswer: 'b',
  },
];

export const GROUP_C_QUESTIONS: MriQuestion[] = [
  {
    id: 21,
    groupName: 'Group C',
    topic: 'Pregnancy Exposure',
    difficulty: 'Simple',
    question:
      'Exposure to ________ during pregnancy can have profound effects on the developing embryo and fetus.',
    options: {
      a: 'radio waves',
      b: 'microwaves',
      c: 'ionizing radiation',
      d: 'non-ionizing radiation',
    },
    correctAnswer: 'c',
  },
  {
    id: 22,
    groupName: 'Group C',
    topic: 'Embryo & Fetus',
    difficulty: 'Medium',
    question:
      'The severity and type of radiation effects on the embryo and fetus depend on the dose of radiation, the stage of pregnancy, and:',
    options: {
      a: 'the specific sensitivity of the developing tissues and organs',
      b: "the mother's height",
      c: 'non-ionizing energy',
      d: 'post-birth weight',
    },
    correctAnswer: 'a',
  },
  {
    id: 23,
    groupName: 'Group C',
    topic: 'Fetal Effects Classification',
    difficulty: 'Medium',
    question:
      'The effects of radiation on the embryo and fetus can be classified into lethal effects, teratogenic effects, and:',
    options: {
      a: 'acute effects',
      b: 'chronic effects',
      c: 'growth disturbances',
      d: 'systemic effects',
    },
    correctAnswer: 'c',
  },
  {
    id: 24,
    groupName: 'Group C',
    topic: 'Lethal Effects',
    difficulty: 'Simple',
    question:
      'Lethal effects refer to the ________ of the embryo or fetus as a result of radiation exposure.',
    options: {
      a: 'rapid growth',
      b: 'death',
      c: 'birth defects',
      d: 'bone formation',
    },
    correctAnswer: 'b',
  },
  {
    id: 25,
    groupName: 'Group C',
    topic: 'Lethal Effects',
    difficulty: 'Simple',
    question:
      'Lethal effects of radiation on the embryo or fetus depend on the:',
    options: {
      a: 'pregnancy stage',
      b: 'type of muscle tissue',
      c: 'radio wave frequency',
      d: 'post-birth age',
    },
    correctAnswer: 'a',
  },
  {
    id: 26,
    groupName: 'Group C',
    topic: 'Pre-Implantation Stage',
    difficulty: 'Simple',
    question: 'What is the time period of the pre-implantation stage?',
    options: {
      a: '0–2 weeks',
      b: '2–8 weeks',
      c: '3–8 weeks',
      d: '5–8 weeks',
    },
    correctAnswer: 'a',
  },
  {
    id: 27,
    groupName: 'Group C',
    topic: 'Pre-Implantation Stage',
    difficulty: 'Medium',
    question:
      'During the pre-implantation stage, exposure to high doses above ________ can lead to the embryo dying or surviving without malformations.',
    options: {
      a: '10 mGy',
      b: '50 mGy',
      c: '100 mGy',
      d: '500 mGy',
    },
    correctAnswer: 'c',
  },
  {
    id: 28,
    groupName: 'Group C',
    topic: 'Pre-Implantation Stage',
    difficulty: 'Medium',
    question:
      'In the pre-implantation stage (0–2 weeks), if the embryo survives exposure to high doses (above 100 mGy), it survives:',
    options: {
      a: 'with skeletal abnormalities',
      b: 'without malformations',
      c: 'with cataracts',
      d: 'with small brain size',
    },
    correctAnswer: 'b',
  },
  {
    id: 29,
    groupName: 'Group C',
    topic: 'Organogenesis Stage',
    difficulty: 'Simple',
    question: 'What is the time period of the organogenesis stage?',
    options: {
      a: '0–2 weeks',
      b: '2–8 weeks',
      c: '5–8 weeks',
      d: 'Second and third trimesters',
    },
    correctAnswer: 'b',
  },
  {
    id: 30,
    groupName: 'Group C',
    topic: 'Organogenesis Stage',
    difficulty: 'Medium',
    question:
      'The organogenesis stage (2–8 weeks) is the period when ________ are forming, making the embryo particularly vulnerable to lethal effects.',
    options: {
      a: 'only the eyes',
      b: 'major organs',
      c: 'adult muscle tissues',
      d: 'nerve repair mechanisms',
    },
    correctAnswer: 'b',
  },
];

export const GROUP_D_QUESTIONS: MriQuestion[] = [
  {
    id: 31,
    groupName: 'Group D',
    topic: 'Teratogenic Effects',
    difficulty: 'Simple',
    question: 'Teratogenic effects refer to radiation-induced:',
    options: {
      a: 'death of the embryo',
      b: 'birth defects or malformations',
      c: 'low birth weight only',
      d: 'tissue repair',
    },
    correctAnswer: 'b',
  },
  {
    id: 32,
    groupName: 'Group D',
    topic: 'CNS Sensitivity',
    difficulty: 'Medium',
    question:
      'The Central Nervous System (CNS) is especially sensitive to radiation between ________ of gestation.',
    options: {
      a: '0 and 2 weeks',
      b: '2 and 4 weeks',
      c: '3 and 5 weeks',
      d: '5 and 8 weeks',
    },
    correctAnswer: 'd',
  },
  {
    id: 33,
    groupName: 'Group D',
    topic: 'CNS Effects',
    difficulty: 'Medium',
    question:
      'Radiation exposure to the CNS between 5 and 8 weeks of gestation can result in severe developmental delays and:',
    options: {
      a: 'cataracts',
      b: 'skeletal abnormalities',
      c: 'small brain size',
      d: 'rapid growth',
    },
    correctAnswer: 'c',
  },
  {
    id: 34,
    groupName: 'Group D',
    topic: 'Skeletal Abnormalities',
    difficulty: 'Medium',
    question:
      'Radiation exposure between ________ can cause skeletal abnormalities.',
    options: {
      a: '0 and 2 weeks',
      b: '3 and 8 weeks',
      c: '5 and 8 weeks',
      d: 'second and third trimesters',
    },
    correctAnswer: 'b',
  },
  {
    id: 35,
    groupName: 'Group D',
    topic: 'Skeletal Abnormalities',
    difficulty: 'Medium',
    question:
      'Skeletal abnormalities from radiation exposure between 3 and 8 weeks occur due to disruptions in:',
    options: {
      a: 'bone formation',
      b: 'eye formation',
      c: 'DNA repair',
      d: 'cell division in muscles',
    },
    correctAnswer: 'a',
  },
  {
    id: 36,
    groupName: 'Group D',
    topic: 'Eye Malformations',
    difficulty: 'Simple',
    question:
      'Radiation during the formation of the eyes can lead to ________ or other eye malformations.',
    options: {
      a: 'small brain size',
      b: 'skeletal abnormalities',
      c: 'cataracts',
      d: 'low birth weight',
    },
    correctAnswer: 'c',
  },
  {
    id: 37,
    groupName: 'Group D',
    topic: 'Growth Disturbances',
    difficulty: 'Simple',
    question:
      'Growth disturbances occur when radiation exposure interferes with the normal development of:',
    options: {
      a: 'bone marrow only',
      b: 'tissues and organs',
      c: 'non-ionizing atoms',
      d: 'radio waves',
    },
    correctAnswer: 'b',
  },
  {
    id: 38,
    groupName: 'Group D',
    topic: 'Growth Disturbances',
    difficulty: 'Simple',
    question: 'Growth disturbances lead to reduced growth rates and:',
    options: {
      a: 'cataracts',
      b: 'low birth weight',
      c: 'skeletal malformations',
      d: 'embryo death',
    },
    correctAnswer: 'b',
  },
  {
    id: 39,
    groupName: 'Group D',
    topic: 'Growth Disturbances',
    difficulty: 'Medium',
    question:
      'Growth disturbances can occur at the ________, when the fetus is growing rapidly.',
    options: {
      a: 'pre-implantation stage',
      b: 'organogenesis stage',
      c: 'first trimester only',
      d: 'second and third trimesters',
    },
    correctAnswer: 'd',
  },
  {
    id: 40,
    groupName: 'Group D',
    topic: 'Post-Birth Growth',
    difficulty: 'Simple',
    question:
      'Children exposed to radiation in utero may continue to exhibit ________ after birth.',
    options: {
      a: 'delayed growth',
      b: 'acute exposure',
      c: 'rapid cell division',
      d: 'localized damage',
    },
    correctAnswer: 'a',
  },
];

export const MRI_QUESTIONS: MriQuestion[] = [
  ...GROUP_A_QUESTIONS,
  ...GROUP_B_QUESTIONS,
  ...GROUP_C_QUESTIONS,
  ...GROUP_D_QUESTIONS,
];
