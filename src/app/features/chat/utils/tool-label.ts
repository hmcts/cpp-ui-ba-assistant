type ToolInput = Record<string, unknown>;

const str = (value: unknown): string => (value == null ? '' : String(value));

export const toolLabel = (name: string, input: unknown): string => {
  const a: ToolInput = input && typeof input === 'object' ? (input as ToolInput) : {};
  switch (name) {
    case 'read_source_file': {
      const range = a['start_line'] ? `:${str(a['start_line'])}-${str(a['end_line'])}` : '';
      return `read ${str(a['repo'])}/${str(a['path'])}${range}`;
    }
    case 'list_source_dir':
      return `list ${str(a['repo'])}/${str(a['path'])}`;
    case 'search_source':
      return `search "${str(a['query'])}" in ${str(a['repo'])}`;
    case 'search_git_history': {
      const by =
        a['code_grep'] != null
          ? `code "${str(a['code_grep'])}"`
          : a['message_grep'] != null
            ? `msg "${str(a['message_grep'])}"`
            : a['path']
              ? `path ${str(a['path'])}`
              : '';
      return `git history ${str(a['repo'])}${by ? ` — ${by}` : ''}`;
    }
    case 'git_file_history':
      return `git history ${str(a['repo'])}/${str(a['path'])}`;
    case 'git_commit_details':
      return `git show ${str(a['repo'])}@${str(a['sha']).slice(0, 9)}`;
    default:
      return name;
  }
};
