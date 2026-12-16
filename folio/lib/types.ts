export type SectionType =
  | 'summary'
  | 'experience'
  | 'education'
  | 'courses'
  | 'certificates'
  | 'skills'
  | 'languages'
  | 'projects'
  | 'references'
  | 'custom';

export type TemplateId = 'classic' | 'minimal' | 'corporate' | 'creative' | 'tech';

export interface Social {
  id: string;
  label: string;
  url: string;
}

export interface Basics {
  photo?: string;
  fullName: string;
  title: string;
  city: string;
  email: string;
  phone: string;
  website: string;
  socials: Social[];
  summary: string;
}

export interface Experience {
  id: string;
  position: string;
  company: string;
  city: string;
  start: string;
  end: string;
  current: boolean;
  description: string;
  achievements: string[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  start: string;
  end: string;
  description: string;
}

export interface Course {
  id: string;
  name: string;
  provider: string;
  year: string;
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  year: string;
  url: string;
}

export interface Skill {
  id: string;
  name: string;
  level: number;
  group: string;
}

export interface Language {
  id: string;
  name: string;
  level: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  description: string;
  url: string;
  image?: string;
  tags: string[];
}

export interface Reference {
  id: string;
  name: string;
  position: string;
  company: string;
  contact: string;
}

export interface CustomItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface ResumeData {
  basics: Basics;
  experience: Experience[];
  education: Education[];
  courses: Course[];
  certificates: Certificate[];
  skills: Skill[];
  languages: Language[];
  projects: ProjectItem[];
  references: Reference[];
  custom: Record<string, CustomItem[]>;
}

export interface SectionConfig {
  id: string;
  type: SectionType;
  title: string;
  visible: boolean;
}

export interface Design {
  template: TemplateId;
  accent: string;
  background: string;
  text: string;
  headingFont: string;
  bodyFont: string;
  fontSize: number; // pt
  lineHeight: number;
  pageMargin: number; // mm
  sectionGap: number; // px
  showPhoto: boolean;
}

export interface ResumeDoc {
  data: ResumeData;
  sections: SectionConfig[];
  design: Design;
  locale: string;
}

export type SiteTemplate = 'atelier' | 'grid' | 'mono';
export type SiteSectionId = 'about' | 'experience' | 'education' | 'skills' | 'projects' | 'contacts';

export interface SiteSettings {
  template: SiteTemplate;
  accent: string;
  font: string;
  animation: 'none' | 'soft' | 'bold';
  sections: { id: SiteSectionId; visible: boolean }[];
  publishedSlug?: string;
  publishedAt?: number;
  editKey?: string;
}

export interface Requirement {
  id: string;
  text: string;
  keywords: string[];
  kind: 'must' | 'nice' | 'soft';
}

export interface MatchResult {
  title: string;
  company: string;
  score: number;
  matched: (Requirement & { evidence: string })[];
  missing: Requirement[];
  keywordsFound: string[];
  recommendations: string[];
  analyzedAt: number;
  provider?: string;
}

export interface Version {
  id: string;
  label: string;
  createdAt: number;
  doc: ResumeDoc;
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  doc: ResumeDoc;
  site: SiteSettings;
  versions: Version[];
  parentId?: string;
  vacancyLabel?: string;
  vacancy?: { text: string; analysis?: MatchResult };
}

export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  parentId?: string;
  vacancyLabel?: string;
  template: TemplateId;
  title: string;
  fullName: string;
  published?: string;
  score?: number;
}

export type AiMode = 'auto' | 'gemini' | 'groq';
