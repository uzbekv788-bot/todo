import type { Design, SectionType, TemplateId } from './types';

export type SkillsStyle = 'inline' | 'dots' | 'bars' | 'tags';

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  description: string;
  side: SectionType[]; // разделы во второй (боковой) колонке
  sidePosition: 'left' | 'right' | 'none';
  skillsStyle: SkillsStyle;
  defaults: Partial<Design>;
}

export const TEMPLATES: Record<TemplateId, TemplateMeta> = {
  classic: {
    id: 'classic',
    name: 'Классический',
    description: 'Одна колонка, центрированная шапка, засечки и тонкие линейки.',
    side: [],
    sidePosition: 'none',
    skillsStyle: 'inline',
    defaults: { headingFont: 'PT Serif', bodyFont: 'PT Serif', accent: '#2B2B2B', fontSize: 10, pageMargin: 18, lineHeight: 1.4, sectionGap: 14 },
  },
  minimal: {
    id: 'minimal',
    name: 'Минималистичный',
    description: 'Воздух, метки разделов в левом поле, никаких рамок.',
    side: [],
    sidePosition: 'none',
    skillsStyle: 'inline',
    defaults: { headingFont: 'Inter', bodyFont: 'Inter', accent: '#1F1F1F', fontSize: 9.5, pageMargin: 18, lineHeight: 1.45, sectionGap: 16 },
  },
  corporate: {
    id: 'corporate',
    name: 'Корпоративный',
    description: 'Цветная шапка с фото и правая колонка с навыками и контактами.',
    side: ['skills', 'languages', 'certificates', 'courses', 'references'],
    sidePosition: 'right',
    skillsStyle: 'dots',
    defaults: { headingFont: 'IBM Plex Sans', bodyFont: 'IBM Plex Sans', accent: '#2E4A8B', fontSize: 9.5, pageMargin: 14, lineHeight: 1.4, sectionGap: 14 },
  },
  creative: {
    id: 'creative',
    name: 'Креативный',
    description: 'Цветная колонка на всю высоту, крупное имя, таймлайн опыта.',
    side: ['skills', 'languages', 'courses', 'certificates'],
    sidePosition: 'left',
    skillsStyle: 'bars',
    defaults: { headingFont: 'Playfair Display', bodyFont: 'Inter', accent: '#C2412B', fontSize: 9.5, pageMargin: 14, lineHeight: 1.45, sectionGap: 14 },
  },
  tech: {
    id: 'tech',
    name: 'Технологичный',
    description: 'Моноширинные акценты, теги навыков, сетка как в README.',
    side: ['skills', 'languages', 'certificates', 'courses'],
    sidePosition: 'right',
    skillsStyle: 'tags',
    defaults: { headingFont: 'JetBrains Mono', bodyFont: 'IBM Plex Sans', accent: '#137C80', fontSize: 9.5, pageMargin: 14, lineHeight: 1.45, sectionGap: 14 },
  },
};

export const TEMPLATE_LIST = Object.values(TEMPLATES);

export function columnOf(t: TemplateId, type: SectionType): 'main' | 'side' {
  return TEMPLATES[t].side.includes(type) ? 'side' : 'main';
}
