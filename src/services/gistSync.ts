const GIST_FILENAME = 'startpage-backup.json';

interface GistApiResponse {
  id: string;
  files?: Record<string, { content?: string }>;
}

export async function pushToGist(
  token: string,
  gistId: string,
  rawStateJson: string,
): Promise<{ gistId: string }> {
  if (!token.trim()) {
    throw new Error('GitHub token is required.');
  }

  // Strip the token before uploading to Gist
  const parsed = JSON.parse(rawStateJson) as Record<string, unknown>;
  if (parsed.settings && typeof parsed.settings === 'object') {
    const settingsCopy = { ...(parsed.settings as Record<string, unknown>) };
    if (settingsCopy.gistSync && typeof settingsCopy.gistSync === 'object') {
      settingsCopy.gistSync = {
        ...(settingsCopy.gistSync as Record<string, unknown>),
        token: '',
      };
    }
    parsed.settings = settingsCopy;
  }

  const body = JSON.stringify({
    description: 'Hypr Startpage backup',
    public: false,
    files: {
      [GIST_FILENAME]: {
        content: JSON.stringify(parsed, null, 2),
      },
    },
  });

  const isUpdate = Boolean(gistId.trim());
  const url = isUpdate
    ? `https://api.github.com/gists/${encodeURIComponent(gistId.trim())}`
    : 'https://api.github.com/gists';

  const res = await fetch(url, {
    method: isUpdate ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body,
  });

  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status})`);
  }

  const data = (await res.json()) as GistApiResponse;
  return { gistId: data.id };
}

export async function pullFromGist(token: string, gistId: string): Promise<string> {
  if (!gistId.trim()) {
    throw new Error('Gist ID is required.');
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId.trim())}`, {
    headers,
  });

  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status})`);
  }

  const data = (await res.json()) as GistApiResponse;
  const content = data.files?.[GIST_FILENAME]?.content;
  if (!content) {
    throw new Error(`File "${GIST_FILENAME}" not found in Gist.`);
  }
  return content;
}
