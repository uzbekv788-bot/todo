/* Словарь навыков и синонимов для детерминированного сопоставления и проверки AI-ответов. */

export const SYNONYMS: string[][] = [
  ['javascript', 'js', 'ecmascript', 'es6'],
  ['typescript', 'ts'],
  ['react', 'react.js', 'reactjs'],
  ['vue', 'vue.js', 'vuejs'],
  ['angular', 'angularjs'],
  ['next.js', 'nextjs'],
  ['node.js', 'nodejs', 'node'],
  ['postgresql', 'postgres', 'постгрес'],
  ['kubernetes', 'k8s', 'кубернетес'],
  ['docker', 'докер'],
  ['ci/cd', 'cicd', 'ci', 'cd', 'continuous integration'],
  ['golang', 'go'],
  ['c#', 'csharp', '.net', 'dotnet'],
  ['c++', 'cpp'],
  ['python', 'питон'],
  ['machine learning', 'ml', 'машинное обучение'],
  ['ux', 'user experience', 'ux/ui', 'ui/ux'],
  ['a11y', 'accessibility', 'доступность', 'доступности'],
  ['english', 'английский', 'английского', 'английском'],
  ['team lead', 'тимлид', 'руководство командой', 'управление командой'],
  ['testing', 'тестирование', 'тесты', 'автотесты', 'unit-тесты', 'unit tests'],
  ['sql', 'mysql', 'postgresql'],
  ['rest', 'rest api', 'restful'],
  ['graphql', 'gql'],
  ['aws', 'amazon web services'],
  ['gcp', 'google cloud'],
  ['css', 'scss', 'sass', 'css3'],
  ['html', 'html5'],
  ['git', 'github', 'gitlab'],
  ['figma', 'фигма'],
  ['agile', 'scrum', 'kanban'],
  ['webpack', 'vite', 'сборщик'],
];

export const TECH_TERMS: string[] = [
  'javascript', 'typescript', 'react', 'vue', 'angular', 'svelte', 'next.js', 'nuxt', 'node.js', 'express', 'nestjs',
  'redux', 'mobx', 'zustand', 'rxjs', 'graphql', 'rest', 'websocket', 'webpack', 'vite', 'babel', 'jest', 'vitest',
  'cypress', 'playwright', 'storybook', 'tailwind', 'css', 'scss', 'html', 'pwa', 'ssr', 'seo',
  'python', 'django', 'flask', 'fastapi', 'java', 'spring', 'kotlin', 'swift', 'golang', 'go', 'rust', 'php', 'laravel',
  'ruby', 'rails', 'c#', '.net', 'c++', 'scala', 'elixir',
  'postgresql', 'mysql', 'mongodb', 'redis', 'clickhouse', 'elasticsearch', 'kafka', 'rabbitmq', 'sql', 'nosql',
  'docker', 'kubernetes', 'terraform', 'ansible', 'aws', 'gcp', 'azure', 'linux', 'nginx', 'ci/cd', 'git', 'jenkins',
  'grafana', 'prometheus', 'microservices', 'микросервисы',
  'figma', 'sketch', 'photoshop', 'illustrator', 'after effects', 'ux', 'ui',
  'machine learning', 'pytorch', 'tensorflow', 'pandas', 'numpy', 'llm', 'nlp', 'computer vision',
  'excel', 'power bi', 'tableau', '1с', 'sap', 'jira', 'confluence', 'notion',
  'agile', 'scrum', 'kanban', 'a11y', 'english', 'seo', 'smm', 'crm', 'b2b', 'b2c',
];

export const SOFT_HINTS = [
  'коммуникаб', 'команд', 'ответствен', 'самостоят', 'инициатив', 'лидер', 'обучаем', 'внимател', 'стрессоуст',
  'communication', 'teamwork', 'ownership', 'leadership', 'proactive', 'mentor', 'наставни',
];

const synIndex = new Map<string, string[]>();
for (const group of SYNONYMS) for (const w of group) synIndex.set(w, Array.from(new Set([...(synIndex.get(w) ?? []), ...group])));

export function synonymsOf(term: string): string[] {
  const t = term.toLowerCase().trim();
  return synIndex.get(t) ?? [t];
}
