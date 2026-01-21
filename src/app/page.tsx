import fs from 'fs';
import path from 'path';
import RulebookPage from '@/components/RulebookPage';

interface VersionContent {
  version: string;
  content: string;
}

async function getAllVersions(): Promise<VersionContent[]> {
  const versionsDir = path.join(process.cwd(), 'src/content/versions');
  const files = fs.readdirSync(versionsDir);

  const versions: VersionContent[] = files
    .filter(file => file.endsWith('.md'))
    .map(file => {
      const version = file.replace('.md', '');
      const content = fs.readFileSync(path.join(versionsDir, file), 'utf-8');
      return { version, content };
    })
    .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));

  return versions;
}

export default async function Home() {
  const versions = await getAllVersions();
  const defaultVersion = versions[0]?.version || '1.0.0';

  return <RulebookPage versions={versions} defaultVersion={defaultVersion} />;
}
